"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { db } from "../db";
import { env } from "../env";
import { signIn, signOut } from "../auth";
import { sendVerificationEmail, sendPasswordResetEmail } from "../mail";
import { AuthError } from "next-auth";

const RESERVED_USERNAMES = new Set([
  "admin",
  "root",
  "system",
  "support",
  "api",
  "help",
  "settings",
  "profile",
  "chat",
  "notifications",
  "auth",
  "login",
  "register",
  "user",
  "group",
  "files",
  "share",
  "fileaccess",
  "about",
  "adminpanel"
]);

const usernameRegex = /^[a-zA-Z0-9_\.]+$/;

const registerSchema = z.object({
  username: z.string()
    .min(3, "Username must be at least 3 characters")
    .max(32, "Username cannot exceed 32 characters")
    .refine((val) => usernameRegex.test(val), {
      message: "Username can only contain letters, numbers, underscores, and periods",
    })
    .refine((val) => !RESERVED_USERNAMES.has(val.toLowerCase()), {
      message: "This username is reserved and cannot be used",
    }),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  privacyPolicyAccepted: z.boolean().refine((val) => val === true, {
    message: "You must agree to the Privacy Policy and Terms of Service.",
  }),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  redirectURI: z.string().optional(),
});

const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function registerUser(values: z.infer<typeof registerSchema>) {
  const validatedFields = registerSchema.safeParse(values);

  if (!validatedFields.success) {
    return { error: validatedFields.error.issues[0].message };
  }

  const { email, password, username } = validatedFields.data;

  try {
    // Check if email already exists
    const existingUser = await db.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { error: "Email already registered." };
    }

    // Check if username is taken (case-insensitive in SQLite by finding matches)
    const existingUsername = await db.user.findFirst({
      where: {
        username: {
          equals: username
        }
      }
    });

    if (existingUsername) {
      return { error: "Username is already taken." };
    }

    // Double check with lowercased values if database equals is case-sensitive
    const allUsers = await db.user.findMany({
      select: { username: true }
    });
    const usernameTaken = allUsers.some(
      (u) => u.username?.toLowerCase() === username.toLowerCase()
    );

    if (usernameTaken) {
      return { error: "Username is already taken." };
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await db.user.create({
      data: {
        username,
        name: username, // Display Name automatically sets to Username
        email,
        passwordHash,
        role: "USER",
        fileStorageLimit: 5120, // Default 5GB
        fileStorageUsed: 0,
        status: "ONLINE",
        prefTheme: "LIGHT",
        prefLanguage: "en",
        prefTimezone: "UTC",
        privacy_policy_accepted: true,
        privacy_policy_accepted_at: new Date(),
      },
    });

    // Generate cryptographically secure verification token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store verification token
    await db.verificationToken.create({
      data: {
        token,
        type: "EMAIL_VERIFICATION",
        expiresAt,
        userId: user.id,
      },
    });

    // Send verification email
    await sendVerificationEmail(email, token);

    return { success: "Verification email sent. Please check your inbox." };
  } catch (err) {
    console.error("Registration error:", err);
    return { error: "An unexpected error occurred during registration." };
  }
}

export async function loginUser(values: z.infer<typeof loginSchema>) {
  console.log("[DEBUG loginUser] Action invoked.");
  const validatedFields = loginSchema.safeParse(values);

  if (!validatedFields.success) {
    console.log("[DEBUG loginUser] Schema validation failed:", validatedFields.error.format());
    return { error: validatedFields.error.issues[0].message };
  }

  const { email, password, redirectURI } = validatedFields.data;
  console.log(`[DEBUG loginUser] Parameters validated. Email: ${email}, RedirectURI: ${redirectURI || "none"}`);

  try {
    console.log(`[DEBUG loginUser] Fetching user from DB: ${email}`);
    const user = await db.user.findUnique({
      where: { email },
    });

    if (!user) {
      console.log(`[DEBUG loginUser] User not found in DB: ${email}`);
      return { error: "Invalid credentials." };
    }

    console.log(`[DEBUG loginUser] User record retrieved. ID: ${user.id}, emailVerified: ${user.emailVerified}`);

    // Check if email is verified
    if (!user.emailVerified) {
      console.log(`[DEBUG loginUser] Email not verified for: ${email}. Regenerating token.`);
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await db.verificationToken.deleteMany({
        where: { userId: user.id, type: "EMAIL_VERIFICATION" },
      });

      await db.verificationToken.create({
        data: {
          token,
          type: "EMAIL_VERIFICATION",
          expiresAt,
          userId: user.id,
        },
      });

      console.log(`[DEBUG loginUser] Dispatching verification email for: ${email}`);
      await sendVerificationEmail(email, token);
      return { error: "EmailNotVerified" };
    }

    console.log(`[DEBUG loginUser] Invoking NextAuth signIn credentials provider for: ${email}`);
    await signIn("credentials", {
      email,
      password,
      redirectTo: redirectURI || "/account/manage",
    });

    console.log(`[DEBUG loginUser] NextAuth signIn succeeded and returned for: ${email}`);
    return { success: "Logged in successfully." };
  } catch (error: any) {
    console.error(`[DEBUG loginUser] Exception caught during sign-in sequence:`, error);
    
    if (error instanceof AuthError) {
      console.log(`[DEBUG loginUser] AuthError code/type: ${error.type}, message: ${error.message}, cause:`, error.cause);
      switch (error.type) {
        case "CredentialsSignin":
          console.log("[DEBUG loginUser] Handled CredentialsSignin error.");
          return { error: "Invalid credentials." };
        case "CallbackRouteError":
          const callbackMsg = error.message || "";
          const callbackCauseMsg = (error.cause as any)?.err?.message || (error.cause as any)?.message || "";
          console.log(`[DEBUG loginUser] CallbackRouteError details: msg="${callbackMsg}", cause="${callbackCauseMsg}"`);
          if (callbackMsg.includes("EmailNotVerified") || callbackCauseMsg.includes("EmailNotVerified")) {
            return { error: "EmailNotVerified" };
          }
          if (callbackMsg.includes("MfaRequired") || callbackCauseMsg.includes("MfaRequired")) {
            return { error: "MfaRequired" };
          }
          return { error: "Invalid credentials." };
        default:
          const defaultMsg = error.message || "";
          const defaultCauseMsg = (error.cause as any)?.err?.message || (error.cause as any)?.message || "";
          console.log(`[DEBUG loginUser] Unhandled AuthError details: msg="${defaultMsg}", cause="${defaultCauseMsg}"`);
          if (defaultMsg.includes("MfaRequired") || defaultCauseMsg.includes("MfaRequired")) {
            return { error: "MfaRequired" };
          }
          return { error: "Something went wrong during sign in." };
      }
    }
    
    console.log("[DEBUG loginUser] Rethrowing non-AuthError (e.g. Next.js Redirect error).");
    throw error;
  }
}

export async function getUserMfaOptions(email: string) {
  try {
    const user = await db.user.findUnique({
      where: { email },
      include: { passkeys: { select: { id: true } } },
    });
    if (!user) {
      return { error: "User not found." };
    }
    return {
      mfaEnabled: user.mfaEnabled,
      hasPasskeys: user.passkeys.length > 0,
      passkeyPolicy: user.passkeyPolicy,
    };
  } catch (error) {
    console.error("getUserMfaOptions error:", error);
    return { error: "Failed to load MFA details." };
  }
}

export async function loginWithMfaTotp(email: string, mfaCode: string, redirectURI?: string) {
  try {
    const user = await db.user.findUnique({
      where: { email },
    });
    if (!user || !user.isActive) {
      return { error: "Unauthorized" };
    }
    await signIn("credentials", {
      email,
      loginType: "mfa-totp",
      mfaCode,
      redirectTo: redirectURI || "/account/manage",
    });
    return { success: "Logged in successfully." };
  } catch (error) {
    if (error instanceof AuthError) {
      const errMessage = error.message || "";
      const causeMessage = (error.cause as any)?.err?.message || (error.cause as any)?.message || "";
      if (errMessage.includes("InvalidMfaCode") || causeMessage.includes("InvalidMfaCode")) {
        return { error: "Invalid 2FA code." };
      }
      return { error: "Authentication failed." };
    }
    throw error;
  }
}

export async function loginWithMfaPasskey(email: string, passkeyAssertion: string, redirectURI?: string) {
  try {
    const user = await db.user.findUnique({
      where: { email },
    });
    if (!user || !user.isActive) {
      return { error: "Unauthorized" };
    }
    await signIn("credentials", {
      email,
      loginType: "mfa-passkey",
      passkeyAssertion,
      redirectTo: redirectURI || "/account/manage",
    });
    return { success: "Logged in successfully." };
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Passkey authentication failed." };
    }
    throw error;
  }
}

export async function loginWithPasswordlessPasskey(email: string, passkeyAssertion: string, redirectURI?: string) {
  try {
    const user = await db.user.findUnique({
      where: { email },
    });
    if (!user || !user.isActive) {
      return { error: "Unauthorized" };
    }
    if (user.passkeyPolicy !== "FAST") {
      return { error: "Passwordless sign-in is not enabled for this account." };
    }
    await signIn("credentials", {
      email,
      loginType: "passkey-passwordless",
      passkeyAssertion,
      redirectTo: redirectURI || "/account/manage",
    });
    return { success: "Logged in successfully." };
  } catch (error) {
    if (error instanceof AuthError) {
      const errMessage = error.message || "";
      const causeMessage = (error.cause as any)?.err?.message || (error.cause as any)?.message || "";
      if (errMessage.includes("PasswordlessNotEnabled") || causeMessage.includes("PasswordlessNotEnabled")) {
        return { error: "Passwordless login is not enabled." };
      }
      return { error: "Passkey verification failed." };
    }
    throw error;
  }
}


export async function forgotPassword(values: z.infer<typeof forgotPasswordSchema>) {
  const validatedFields = forgotPasswordSchema.safeParse(values);

  if (!validatedFields.success) {
    return { error: validatedFields.error.issues[0].message };
  }

  const { email } = validatedFields.data;

  try {
    const user = await db.user.findUnique({
      where: { email },
    });

    // Security best practice: Don't reveal if user exists
    if (!user) {
      return { success: "If that email is registered, we have sent a reset link." };
    }

    // Generate cryptographically secure token
    const token = crypto.randomBytes(32).toString("hex");
    // Short lived expiration: 15 minutes as required
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Remove existing password reset tokens for this user
    await db.verificationToken.deleteMany({
      where: { userId: user.id, type: "PASSWORD_RESET" },
    });

    // Store token
    await db.verificationToken.create({
      data: {
        token,
        type: "PASSWORD_RESET",
        expiresAt,
        userId: user.id,
      },
    });

    // Send email
    await sendPasswordResetEmail(email, token);

    return { success: "If that email is registered, we have sent a reset link." };
  } catch (err) {
    console.error("Forgot password error:", err);
    return { error: "An unexpected error occurred. Please try again." };
  }
}

export async function resetPasswordWithToken(values: z.infer<typeof resetPasswordSchema>) {
  const validatedFields = resetPasswordSchema.safeParse(values);

  if (!validatedFields.success) {
    return { error: validatedFields.error.issues[0].message };
  }

  const { token, password } = validatedFields.data;

  try {
    const verificationToken = await db.verificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!verificationToken || verificationToken.type !== "PASSWORD_RESET") {
      return { error: "Invalid or expired token." };
    }

    if (verificationToken.expiresAt < new Date()) {
      // Clean up expired token
      await db.verificationToken.delete({
        where: { id: verificationToken.id },
      });
      return { error: "Token has expired." };
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(password, 10);

    // Update password and verify email if not already verified (since password reset proves ownership)
    await db.user.update({
      where: { id: verificationToken.userId },
      data: {
        passwordHash,
        emailVerified: verificationToken.user.emailVerified || new Date(),
      },
    });

    // Delete token
    await db.verificationToken.delete({
      where: { id: verificationToken.id },
    });

    return { success: "Password reset successfully. You can now log in." };
  } catch (err) {
    console.error("Reset password error:", err);
    return { error: "An unexpected error occurred. Please try again." };
  }
}

export async function verifyEmailToken(token: string) {
  try {
    const verificationToken = await db.verificationToken.findUnique({
      where: { token },
    });

    if (!verificationToken || verificationToken.type !== "EMAIL_VERIFICATION") {
      return { error: "Invalid verification link." };
    }

    if (verificationToken.expiresAt < new Date()) {
      await db.verificationToken.delete({
        where: { id: verificationToken.id },
      });
      return { error: "Verification link has expired." };
    }

    // Update user
    await db.user.update({
      where: { id: verificationToken.userId },
      data: {
        emailVerified: new Date(),
      },
    });

    // Clean up token
    await db.verificationToken.delete({
      where: { id: verificationToken.id },
    });

    return { success: "Email verified successfully." };
  } catch (err) {
    console.error("Email verification error:", err);
    return { error: "An unexpected error occurred during email verification." };
  }
}

export async function checkPasswordResetToken(token: string) {
  try {
    const verificationToken = await db.verificationToken.findUnique({
      where: { token },
    });

    if (!verificationToken || verificationToken.type !== "PASSWORD_RESET") {
      return { isValid: false };
    }

    if (verificationToken.expiresAt < new Date()) {
      await db.verificationToken.delete({
        where: { id: verificationToken.id },
      });
      return { isValid: false };
    }

    return { isValid: true };
  } catch (err) {
    console.error("Check token error:", err);
    return { isValid: false };
  }
}

export async function logoutUser() {
  await signOut({ redirectTo: "/auth/login" });
}

export async function completeOAuthRegistration(username: string) {
  try {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const tempCookie = cookieStore.get("oauth_temp_data")?.value;

    if (!tempCookie) {
      return { error: "Registration session expired. Please start login/registration again." };
    }

    const [serialized, signature] = tempCookie.split(".");
    const expectedSignature = crypto.createHmac("sha256", env.AUTH_SECRET).update(serialized).digest("hex");
    if (signature !== expectedSignature) {
      return { error: "Tampered session detected. Registration rejected." };
    }

    const oauthData = JSON.parse(serialized) as {
      email: string;
      provider: string;
      providerId: string;
      avatarUrl?: string;
      displayName?: string;
      githubUsername?: string;
    };

    // Username validation rules (same as normal registration)
    const cleanUsername = username.trim().replace(/^@/, "");
    if (cleanUsername.length < 3) {
      return { error: "Username must be at least 3 characters." };
    }
    if (cleanUsername.length > 32) {
      return { error: "Username cannot exceed 32 characters." };
    }
    if (!/^[a-zA-Z0-9_\.]+$/.test(cleanUsername)) {
      return { error: "Username can only contain letters, numbers, underscores, and periods." };
    }

    const RESERVED_USERNAMES = new Set([
      "admin", "root", "system", "support", "api", "help", "settings",
      "profile", "chat", "notifications", "auth", "login", "register",
      "user", "group", "files", "share", "fileaccess", "about", "adminpanel"
    ]);
    if (RESERVED_USERNAMES.has(cleanUsername.toLowerCase())) {
      return { error: "This username is reserved and cannot be used." };
    }

    // Check if username taken
    const existingUsername = await db.user.findFirst({
      where: {
        username: {
          equals: cleanUsername,
        },
      },
    });
    if (existingUsername) {
      return { error: "Username is already taken." };
    }

    // Check again in-memory case-insensitivity
    const allUsers = await db.user.findMany({
      select: { username: true }
    });
    const usernameTaken = allUsers.some(
      (u) => u.username?.toLowerCase() === cleanUsername.toLowerCase()
    );
    if (usernameTaken) {
      return { error: "Username is already taken." };
    }

    const initialSocials = oauthData.githubUsername ? { github: oauthData.githubUsername } : {};

    // Save user in database
    const user = await db.user.create({
      data: {
        email: oauthData.email,
        username: cleanUsername,
        name: oauthData.displayName || cleanUsername,
        avatarUrl: oauthData.avatarUrl || null,
        oauthProvider: oauthData.provider,
        oauthProviderId: oauthData.providerId,
        oauthUsername: oauthData.githubUsername || null,
        oauthConnectedAt: new Date(),
        socialLinks: JSON.stringify(initialSocials),
        emailVerified: new Date(),
        role: "USER",
        fileStorageLimit: 5120, // Default 5GB
        fileStorageUsed: 0,
        status: "ONLINE",
        prefTheme: "LIGHT",
        prefLanguage: "en",
        prefTimezone: "UTC",
        privacy_policy_accepted: true,
        privacy_policy_accepted_at: new Date(),
      },
    });

    // Create system-log & security-log bootstrap entries
    await db.securityLog.create({
      data: {
        userId: user.id,
        type: "LOGIN_SUCCESS",
        ipAddress: "127.0.0.1",
        userAgent: "OAuth Signup Flow",
        location: "Prague, CZ",
      },
    });

    await db.activeSession.create({
      data: {
        userId: user.id,
        token: crypto.randomBytes(32).toString("hex"),
        ipAddress: "127.0.0.1",
        userAgent: "OAuth Signup Flow",
        location: "Prague, CZ",
      },
    });

    // Generate credentials bypass login token
    const token = crypto.createHmac("sha256", env.AUTH_SECRET).update(`${oauthData.email}.${user.id}`).digest("hex");
    const bypassToken = `${oauthData.email}.${user.id}.${token}`;

    // Clean up temporary cookie
    cookieStore.delete("oauth_temp_data");

    return { 
      success: true, 
      email: oauthData.email, 
      bypassToken 
    };
  } catch (error) {
    console.error("OAuth Complete Registration Error:", error);
    return { error: "An unexpected error occurred during account creation. Please try again." };
  }
}
