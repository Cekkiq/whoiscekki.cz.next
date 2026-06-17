import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { env } from "./env";
import { authConfig } from "./auth.config";
import crypto from "crypto";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import { getWebAuthnConfig } from "./webauthn-helper";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().optional(),
  loginType: z.enum(["password", "passkey-passwordless", "mfa-totp", "mfa-passkey", "oauth-bypass"]).optional(),
  mfaCode: z.string().optional(),
  passkeyAssertion: z.string().optional(),
});

async function recordLogin(userId: string) {
  try {
    await db.securityLog.create({
      data: {
        userId,
        type: "LOGIN_SUCCESS",
        ipAddress: "127.0.0.1",
        userAgent: "Chrome/Windows (PC)",
        location: "Prague, CZ"
      }
    });
    // Create an active session record
    await db.activeSession.create({
      data: {
        userId,
        token: crypto.randomBytes(32).toString("hex"),
        ipAddress: "127.0.0.1",
        userAgent: "Chrome/Windows (PC)",
        location: "Prague, CZ"
      }
    });
  } catch (err) {
    console.error("Failed to log active session:", err);
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Google({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code"
        }
      }
    }),
    GitHub({
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        console.log("[DEBUG authorize] callback invoked.");
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          console.log("[DEBUG authorize] schema parsing failed:", parsed.error.format());
          return null;
        }

        const { email, password, loginType, mfaCode, passkeyAssertion } = parsed.data;
        console.log(`[DEBUG authorize] Parsed parameters: email=${email}, loginType=${loginType || "password"}`);

        // Query database for the user with passkeys
        console.log(`[DEBUG authorize] Querying DB for user: ${email}`);
        const user = await db.user.findUnique({
          where: { email },
          include: { passkeys: true },
        });

        if (!user) {
          console.log(`[DEBUG authorize] User not found in database: ${email}`);
          return null;
        }
        
        if (!user.isActive) {
          console.log(`[DEBUG authorize] User account is inactive: ${email}`);
          return null;
        }

        console.log(`[DEBUG authorize] User account retrieved. isActive=true, emailVerified=${user.emailVerified}`);

        // Block login if emailVerified is null
        if (!user.emailVerified) {
          console.log(`[DEBUG authorize] Blocking login: Email not verified for ${email}`);
          throw new Error("EmailNotVerified");
        }

        const type = loginType || "password";

        // Custom OAuth login bypass (no password check required)
        if (type === "oauth-bypass") {
          const token = passkeyAssertion || password;
          if (!token) {
            console.log("[DEBUG authorize] Missing credentials for oauth-bypass");
            return null;
          }
          const [emailStr, userIdStr, hashStr] = token.split(".");
          const expectedHash = crypto.createHmac("sha256", env.AUTH_SECRET).update(`${emailStr}.${userIdStr}`).digest("hex");
          if (hashStr !== expectedHash) {
            console.log("[DEBUG authorize] Signature mismatch in oauth-bypass");
            return null;
          }
          if (emailStr !== email || userIdStr !== user.id) {
            console.log("[DEBUG authorize] Identifier mismatch in oauth-bypass");
            return null;
          }

          console.log(`[DEBUG authorize] OAuth bypass signature match for: ${email}`);
          await db.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          });
          await recordLogin(user.id);

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            fileStorageLimit: user.fileStorageLimit,
            fileStorageUsed: user.fileStorageUsed,
          };
        }

        // Step 1: Normal Password Login
        if (type === "password") {
          console.log(`[DEBUG authorize] Initiating normal password check for ${email}`);
          if (!password || !user.passwordHash) {
            console.log(`[DEBUG authorize] Missing password or passwordHash field for ${email}`);
            return null;
          }

          const passwordsMatch = await bcrypt.compare(password, user.passwordHash);
          console.log(`[DEBUG authorize] Password match result for ${email}: ${passwordsMatch}`);
          if (!passwordsMatch) {
            return null;
          }

          // Check if MFA is required (either TOTP enabled or STRICT passkeys)
          const hasTOTP = user.mfaEnabled;
          const hasPasskeys = user.passkeys.length > 0;
          const strictPasskeys = user.passkeyPolicy === "STRICT";

          console.log(`[DEBUG authorize] MFA status: hasTOTP=${hasTOTP}, hasPasskeys=${hasPasskeys}, strictPasskeys=${strictPasskeys}`);

          if (hasTOTP || (hasPasskeys && strictPasskeys)) {
            console.log(`[DEBUG authorize] MFA is required for: ${email}. Setting signed cookie mfa_pending_userId.`);
            const { cookies } = await import("next/headers");
            const cookieStore = await cookies();
            
            const userId = user.id;
            const hash = crypto.createHmac("sha256", env.AUTH_SECRET).update(userId).digest("hex");
            const signedCookie = `${userId}.${hash}`;

            cookieStore.set("mfa_pending_userId", signedCookie, {
              httpOnly: true,
              secure: process.env.NODE_ENV === "production",
              sameSite: "lax",
              maxAge: 300, // 5 minutes
            });

            throw new Error("MfaRequired");
          }

          // Success, no MFA needed. Update lastLoginAt
          console.log(`[DEBUG authorize] Credentials match and no MFA required. Updating lastLoginAt for ${email}`);
          await db.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          });
          await recordLogin(user.id);

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            fileStorageLimit: user.fileStorageLimit,
            fileStorageUsed: user.fileStorageUsed,
          };
        }

        // Step 2: MFA - TOTP Verification
        if (type === "mfa-totp") {
          if (!mfaCode) return null;

          const { cookies } = await import("next/headers");
          const cookieStore = await cookies();
          const mfaCookie = cookieStore.get("mfa_pending_userId")?.value;
          if (!mfaCookie) return null;

          const [cookieUserId, hash] = mfaCookie.split(".");
          const expectedHash = crypto.createHmac("sha256", env.AUTH_SECRET).update(cookieUserId).digest("hex");
          if (hash !== expectedHash || cookieUserId !== user.id) {
            return null;
          }

          const { verifyTOTP } = await import("./actions/account");
          if (!user.mfaSecret) return null;
          
          const isValid = await verifyTOTP(mfaCode, user.mfaSecret);
          if (!isValid) {
            throw new Error("InvalidMfaCode");
          }

          cookieStore.delete("mfa_pending_userId");

          await db.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          });
          await recordLogin(user.id);

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            fileStorageLimit: user.fileStorageLimit,
            fileStorageUsed: user.fileStorageUsed,
          };
        }

        // Step 3: MFA - Passkey Verification (2FA second factor)
        if (type === "mfa-passkey") {
          if (!passkeyAssertion) return null;

          const { cookies } = await import("next/headers");
          const cookieStore = await cookies();
          const mfaCookie = cookieStore.get("mfa_pending_userId")?.value;
          if (!mfaCookie) return null;

          const [cookieUserId, hash] = mfaCookie.split(".");
          const expectedHash = crypto.createHmac("sha256", env.AUTH_SECRET).update(cookieUserId).digest("hex");
          if (hash !== expectedHash || cookieUserId !== user.id) {
            return null;
          }

          const assertionBody = JSON.parse(passkeyAssertion);
          const expectedChallenge = cookieStore.get("auth_challenge")?.value;
          if (!expectedChallenge) return null;

          const dbPasskey = user.passkeys.find(pk => pk.credentialId === assertionBody.id);
          if (!dbPasskey) return null;

          const { rpID, expectedOrigin } = await getWebAuthnConfig();

          const verification = await verifyAuthenticationResponse({
            response: assertionBody,
            expectedChallenge,
            expectedOrigin,
            expectedRPID: rpID,
            authenticator: {
              credentialID: Buffer.from(dbPasskey.credentialId, "base64url"),
              credentialPublicKey: Buffer.from(dbPasskey.publicKey, "base64"),
              counter: dbPasskey.counter,
            },
          });

          if (!verification.verified) {
            throw new Error("InvalidPasskey");
          }

          await db.passkey.update({
            where: { id: dbPasskey.id },
            data: { counter: verification.authenticationInfo.newCounter },
          });

          cookieStore.delete("mfa_pending_userId");
          cookieStore.delete("auth_challenge");

          await db.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          });
          await recordLogin(user.id);

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            fileStorageLimit: user.fileStorageLimit,
            fileStorageUsed: user.fileStorageUsed,
          };
        }

        // Step 4: Passwordless Passkey Sign-In
        if (type === "passkey-passwordless") {
          if (!passkeyAssertion) return null;

          if (user.passkeyPolicy !== "FAST") {
            throw new Error("PasswordlessNotEnabled");
          }

          const { cookies } = await import("next/headers");
          const cookieStore = await cookies();
          const expectedChallenge = cookieStore.get("auth_challenge")?.value;
          if (!expectedChallenge) return null;

          const assertionBody = JSON.parse(passkeyAssertion);

          const dbPasskey = user.passkeys.find(pk => pk.credentialId === assertionBody.id);
          if (!dbPasskey) return null;

          const { rpID, expectedOrigin } = await getWebAuthnConfig();

          const verification = await verifyAuthenticationResponse({
            response: assertionBody,
            expectedChallenge,
            expectedOrigin,
            expectedRPID: rpID,
            authenticator: {
              credentialID: Buffer.from(dbPasskey.credentialId, "base64url"),
              credentialPublicKey: Buffer.from(dbPasskey.publicKey, "base64"),
              counter: dbPasskey.counter,
            },
          });

          if (!verification.verified) {
            throw new Error("InvalidPasskey");
          }

          await db.passkey.update({
            where: { id: dbPasskey.id },
            data: { counter: verification.authenticationInfo.newCounter },
          });

          cookieStore.delete("auth_challenge");

          await db.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          });
          await recordLogin(user.id);

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            fileStorageLimit: user.fileStorageLimit,
            fileStorageUsed: user.fileStorageUsed,
          };
        }

        return null;
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      console.log(`[DEBUG signIn] provider=${account?.provider}, email=${user?.email}`);
      if (account?.provider === "credentials") {
        return true;
      }

      const email = user.email;
      if (!email) {
        console.log("[DEBUG signIn] OAuth user email not provided");
        return false;
      }

      if (!account) {
        console.log("[DEBUG signIn] Account not provided");
        return false;
      }

      // Check if user exists by email, OR by OAuth provider/id
      const existingUser = await db.user.findFirst({
        where: {
          OR: [
            { email },
            {
              AND: [
                { oauthProvider: account.provider },
                { oauthProviderId: account.providerAccountId }
              ]
            }
          ]
        }
      });

      if (existingUser) {
        console.log(`[DEBUG signIn] Existing user found in DB: ${existingUser.email}`);
        
        // Link OAuth account if not already linked
        if (!existingUser.oauthProvider) {
          console.log(`[DEBUG signIn] Linking OAuth credentials to existing email: ${email}`);
          const githubUsername = account.provider === "github" && profile ? ((profile as any).login || "") : "";
          const initialSocials = existingUser.socialLinks ? JSON.parse(existingUser.socialLinks) : {};
          if (githubUsername && !initialSocials.github) {
            initialSocials.github = githubUsername;
          }
          await db.user.update({
            where: { id: existingUser.id },
            data: {
              oauthProvider: account.provider,
              oauthProviderId: account.providerAccountId,
              oauthUsername: githubUsername || null,
              oauthConnectedAt: new Date(),
              avatarUrl: existingUser.avatarUrl || user.image || null,
              socialLinks: JSON.stringify(initialSocials),
            }
          });
        }

        // Update last login timestamp
        await db.user.update({
          where: { id: existingUser.id },
          data: { lastLoginAt: new Date() },
        });

        await db.securityLog.create({
          data: {
            userId: existingUser.id,
            type: "LOGIN_SUCCESS",
            ipAddress: "127.0.0.1",
            userAgent: "OAuth Callback",
            location: "Prague, CZ"
          }
        });
        
        return true;
      }

      console.log(`[DEBUG signIn] New OAuth registration flow for: ${email}`);
      
      // Serialize details to a secure temporary signed cookie
      const { cookies } = await import("next/headers");
      const cookieStore = await cookies();

      const githubUsername = account.provider === "github" && profile ? ((profile as any).login || "") : "";

      const oauthData = {
        email,
        provider: account.provider,
        providerId: account.providerAccountId,
        avatarUrl: user.image || "",
        displayName: user.name || "",
        githubUsername,
      };

      const serialized = JSON.stringify(oauthData);
      const signature = crypto.createHmac("sha256", env.AUTH_SECRET).update(serialized).digest("hex");
      const signedData = `${serialized}.${signature}`;

      cookieStore.set("oauth_temp_data", signedData, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 600, // 10 minutes
      });

      // Redirect to choose username
      return "/auth/setup-username";
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        if (user.email) {
          const dbUser = await db.user.findUnique({
            where: { email: user.email }
          });
          if (dbUser) {
            token.id = dbUser.id;
            token.originalId = dbUser.id;
            token.role = dbUser.role;
            token.name = dbUser.name || dbUser.username;
            token.fileStorageLimit = dbUser.fileStorageLimit;
            token.fileStorageUsed = dbUser.fileStorageUsed;
          } else {
            token.id = user.id;
            token.originalId = user.id;
          }
        } else {
          token.id = user.id;
          token.originalId = user.id;
        }
      }
      
      // Update session JWT if trigger is update (e.g. from manage page)
      if (trigger === "update" && session) {
        if (session.name !== undefined) token.name = session.name;
        if (session.fileStorageUsed !== undefined) token.fileStorageUsed = session.fileStorageUsed;
      }

      // Handle Impersonation
      try {
        const { cookies } = await import("next/headers");
        const cookieStore = await cookies();
        const impersonateTargetId = cookieStore.get("impersonate_target_id")?.value;

        if (impersonateTargetId) {
          const originalUserId = (token.originalId || token.id) as string;
          if (originalUserId) {
            const originalUser = await db.user.findUnique({
              where: { id: originalUserId },
              select: { role: true },
            });

            if (originalUser?.role === "HEADADMIN") {
              const targetUser = await db.user.findUnique({
                where: { id: impersonateTargetId },
                select: {
                  id: true,
                  name: true,
                  role: true,
                  fileStorageLimit: true,
                  fileStorageUsed: true,
                },
              });

              if (targetUser) {
                token.id = targetUser.id;
                token.role = targetUser.role;
                token.name = targetUser.name;
                token.fileStorageLimit = targetUser.fileStorageLimit;
                token.fileStorageUsed = targetUser.fileStorageUsed;
                token.isImpersonated = true;
              }
            }
          }
        } else {
          if (token.isImpersonated) {
            const originalUserId = token.originalId as string;
            if (originalUserId) {
              const originalUser = await db.user.findUnique({
                where: { id: originalUserId },
              });
              if (originalUser) {
                token.id = originalUser.id;
                token.role = originalUser.role;
                token.name = originalUser.name;
                token.fileStorageLimit = originalUser.fileStorageLimit;
                token.fileStorageUsed = originalUser.fileStorageUsed;
                token.isImpersonated = false;
              }
            }
          }
        }
      } catch (err) {
        console.error("Impersonation token callback error:", err);
      }
      
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.fileStorageLimit = token.fileStorageLimit as number;
        session.user.fileStorageUsed = token.fileStorageUsed as number;
        session.user.isImpersonated = !!token.isImpersonated;
        session.user.originalId = (token.originalId || token.id) as string;
      }
      return session;
    },
  },
  secret: env.AUTH_SECRET,
  trustHost: true,
});
