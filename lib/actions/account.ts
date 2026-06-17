"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "../db";
import { auth } from "../auth";
import { env } from "../env";
import { revalidatePath } from "next/cache";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import { getWebAuthnConfig } from "../webauthn-helper";

// Base32 Decode Helper for TOTP
function base32Decode(base32: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let clean = base32.replace(/=+$/, "").toUpperCase();
  let length = clean.length;
  let bits = 0;
  let value = 0;
  let index = 0;
  const buffer = Buffer.alloc(Math.floor((length * 5) / 8));

  for (let i = 0; i < length; i++) {
    const char = clean[i];
    const val = alphabet.indexOf(char);
    if (val === -1) throw new Error("Invalid base32 character");
    value = (value << 5) | val;
    bits += 5;
    if (bits >= 8) {
      buffer[index++] = (value >> (bits - 8)) & 255;
      bits -= 8;
    }
  }
  return buffer;
}

// Verify TOTP Verification Token Helper
export async function verifyTOTP(token: string, secret: string): Promise<boolean> {
  try {
    const key = base32Decode(secret);
    const epoch = Math.floor(Date.now() / 1000);
    const timeStep = 30;
    const counter = Math.floor(epoch / timeStep);

    // Allow window of 1 step before/after to handle time drift
    for (let gap = -1; gap <= 1; gap++) {
      const currentCounter = counter + gap;
      const buffer = Buffer.alloc(8);
      let tmp = currentCounter;
      for (let i = 7; i >= 0; i--) {
        buffer[i] = tmp & 0xff;
        tmp >>= 8;
      }

      const hmac = crypto.createHmac("sha1", key);
      hmac.update(buffer);
      const hmacResult = hmac.digest();

      const offset = hmacResult[hmacResult.length - 1] & 0xf;
      const code =
        ((hmacResult[offset] & 0x7f) << 24) |
        ((hmacResult[offset + 1] & 0xff) << 16) |
        ((hmacResult[offset + 2] & 0xff) << 8) |
        (hmacResult[offset + 3] & 0xff);

      const otp = (code % 1000000).toString().padStart(6, "0");
      if (otp === token) {
        return true;
      }
    }
  } catch (e) {
    console.error("verifyTOTP error:", e);
  }
  return false;
}

// Generate a random base32 secret
function generateTOTPSecret(): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bytes = crypto.randomBytes(10); // 80 bits of secret
  let secret = "";
  for (let i = 0; i < bytes.length; i++) {
    secret += alphabet[bytes[i] % 32];
  }
  return secret;
}

// Update Profile details (display name / phone number)
export async function updateProfile(values: { name: string; phoneNumber?: string }) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    const profileSchema = z.object({
      name: z.string().min(1, "Name cannot be empty"),
      phoneNumber: z.string().optional().or(z.literal("")),
    });

    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) {
      return { error: parsed.error.issues[0].message };
    }

    await db.user.update({
      where: { id: userId },
      data: {
        name: parsed.data.name,
        phoneNumber: parsed.data.phoneNumber || null,
      },
    });

    revalidatePath("/account/manage");
    return { success: "Profile details updated successfully." };
  } catch (error) {
    console.error("Update profile error:", error);
    return { error: "An unexpected error occurred while updating profile." };
  }
}

// Change Password Section
export async function changePassword(values: { oldPassword: string; newPassword: string }) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return { error: "User not found." };
    }

    const hasPassword = !!user.passwordHash;

    const passwordSchema = z.object({
      oldPassword: hasPassword ? z.string().min(1, "Old password is required") : z.string().optional(),
      newPassword: z.string().min(8, "New password must be at least 8 characters long"),
    });

    const parsed = passwordSchema.safeParse(values);
    if (!parsed.success) {
      return { error: parsed.error.issues[0].message };
    }

    if (hasPassword) {
      const passwordsMatch = await bcrypt.compare(parsed.data.oldPassword || "", user.passwordHash!);
      if (!passwordsMatch) {
        return { error: "Incorrect old password." };
      }
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await db.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return { success: hasPassword ? "Password changed successfully." : "Password set successfully." };
  } catch (error) {
    console.error("Change password error:", error);
    return { error: "An unexpected error occurred while changing password." };
  }
}

// Change Email Section
export async function changeEmail(password: string, newEmail: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    const emailSchema = z.string().email("Invalid email address");
    const parsedEmail = emailSchema.safeParse(newEmail);
    if (!parsedEmail.success) {
      return { error: parsedEmail.error.issues[0].message };
    }

    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return { error: "User not found." };
    }

    const existingUser = await db.user.findUnique({
      where: { email: parsedEmail.data },
    });
    if (existingUser && existingUser.id !== userId) {
      return { error: "Email address is already in use." };
    }

    if (!user.passwordHash) {
      return { error: "Please set an account password in the Update Password form before changing your email address." };
    }

    const passwordsMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordsMatch) {
      return { error: "Incorrect password." };
    }

    await db.user.update({
      where: { id: userId },
      data: {
        email: parsedEmail.data,
        emailVerified: null,
      },
    });

    revalidatePath("/account/manage");
    return { success: "Email updated successfully. Please verify your new email address." };
  } catch (error) {
    console.error("Change email error:", error);
    return { error: "An unexpected error occurred while changing your email." };
  }
}

// Personal Data Section: Data Export
export async function exportUserData() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    const user = await db.user.findUnique({
      where: { id: userId },
      include: {
        files: true,
      },
    });

    if (!user) {
      return { error: "User not found." };
    }

    const { passwordHash, mfaSecret, ...safeUser } = user;

    const exportData = {
      profile: safeUser,
      exportedAt: new Date().toISOString(),
    };

    return { success: true, data: JSON.stringify(exportData, null, 2) };
  } catch (error) {
    console.error("Export user data error:", error);
    return { error: "An unexpected error occurred during data export." };
  }
}

// Personal Data Section: Destructive Account Deletion
export async function deleteUserAccount(password: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return { error: "User not found." };
    }

    if (!user.passwordHash) {
      return { error: "Please set an account password in the Update Password form before deleting your account." };
    }

    const passwordsMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordsMatch) {
      return { error: "Incorrect password." };
    }

    // Fetch user files to purge from disk
    const files = await db.file.findMany({
      where: { userId },
    });

    const uploadDir = path.join(process.cwd(), "uploads");
    for (const fileRecord of files) {
      const filePath = path.join(uploadDir, fileRecord.systemName);
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (err) {
        console.error(`Failed to delete physical file ${fileRecord.systemName}:`, err);
      }
    }

    // Cascade delete user from database (atomic transaction)
    await db.$transaction(async (tx) => {
      await tx.user.delete({
        where: { id: userId },
      });
    });

    // Clear NextAuth session (hard session logout)
    const { signOut } = await import("@/lib/auth");
    await signOut({ redirectTo: "/auth/login" });

    return { success: "Account deleted successfully." };
  } catch (error) {
    console.error("Account deletion error:", error);
    return { error: "An unexpected error occurred during account deletion." };
  }
}

// TOTP MFA Setup Details
export async function getTOTPSetupDetails() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { email: true },
    });

    if (!user) return { error: "User not found." };

    const secret = generateTOTPSecret();
    const label = `whoiscekki.cz:${user.email}`;
    const otpAuthUrl = `otpauth://totp/${encodeURIComponent(label)}?secret=${secret}&issuer=whoiscekki.cz`;
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpAuthUrl)}`;

    return { success: true, secret, qrCodeUrl };
  } catch (error) {
    console.error("getTOTPSetupDetails error:", error);
    return { error: "An unexpected error occurred." };
  }
}

// Enable TOTP MFA
export async function enableTOTP(secret: string, token: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const isValid = await verifyTOTP(token, secret);
    if (!isValid) {
      return { error: "Invalid verification code. Please try again." };
    }

    await db.user.update({
      where: { id: session.user.id },
      data: {
        mfaEnabled: true,
        mfaSecret: secret,
      },
    });

    revalidatePath("/account/manage");
    return { success: "Two-factor authentication (TOTP) enabled successfully." };
  } catch (error) {
    console.error("enableTOTP error:", error);
    return { error: "An unexpected error occurred." };
  }
}

// Disable TOTP MFA
export async function disableTOTP(password: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const user = await db.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) return { error: "User not found." };

    if (!user.passwordHash) {
      return { error: "Please set an account password in the Update Password form before disabling 2FA." };
    }

    const passwordsMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordsMatch) {
      return { error: "Incorrect password." };
    }

    await db.user.update({
      where: { id: session.user.id },
      data: {
        mfaEnabled: false,
        mfaSecret: null,
      },
    });

    revalidatePath("/account/manage");
    return { success: "Two-factor authentication (TOTP) disabled successfully." };
  } catch (error) {
    console.error("disableTOTP error:", error);
    return { error: "An unexpected error occurred." };
  }
}

// Generate Passkey Registration Options
export async function generatePasskeyRegisterOptions() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      include: { passkeys: true },
    });

    if (!user) return { error: "User not found." };

    const { rpID } = await getWebAuthnConfig();

    const options = await generateRegistrationOptions({
      rpName: "whoiscekki.cz",
      rpID,
      userID: user.id,
      userName: user.email,
      userDisplayName: user.name || user.email,
      attestationType: "none",
      excludeCredentials: user.passkeys.map(pk => ({
        id: Buffer.from(pk.credentialId, "base64url"),
        type: "public-key",
      })),
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
    });

    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    cookieStore.set("reg_challenge", options.challenge, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 300,
    });

    return { success: true, options };
  } catch (error) {
    console.error("generatePasskeyRegisterOptions error:", error);
    return { error: "An unexpected error occurred." };
  }
}

// Verify Passkey Registration Response
export async function verifyPasskeyRegister(body: any, passkeyName: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const expectedChallenge = cookieStore.get("reg_challenge")?.value;
    if (!expectedChallenge) {
      return { error: "Challenge expired or not found. Please try again." };
    }

    const { rpID, expectedOrigin } = await getWebAuthnConfig();

    const verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge,
      expectedOrigin,
      expectedRPID: rpID,
    });

    if (verification.verified && verification.registrationInfo) {
      const { credentialID, credentialPublicKey, counter } = verification.registrationInfo;

      await db.passkey.create({
        data: {
          credentialId: Buffer.from(credentialID).toString("base64url"),
          publicKey: Buffer.from(credentialPublicKey).toString("base64"),
          counter: counter,
          name: passkeyName.trim() || "My Passkey",
          userId: session.user.id,
        },
      });

      cookieStore.delete("reg_challenge");
      revalidatePath("/account/manage");
      return { success: "Passkey registered successfully." };
    }

    return { error: "Passkey verification failed." };
  } catch (error) {
    console.error("verifyPasskeyRegister error:", error);
    return { error: "An unexpected error occurred during passkey verification." };
  }
}

// Generate Passkey Authentication Options
export async function generatePasskeyAuthOptions() {
  try {
    const { rpID } = await getWebAuthnConfig();

    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: "preferred",
    });

    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    cookieStore.set("auth_challenge", options.challenge, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 300,
    });

    return { success: true, options };
  } catch (error) {
    console.error("generatePasskeyAuthOptions error:", error);
    return { error: "An unexpected error occurred." };
  }
}

// Update Passkey strict MFA Policy
export async function updatePasskeyPolicy(policy: "STRICT" | "FAST") {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    if (policy !== "STRICT" && policy !== "FAST") {
      return { error: "Invalid policy value." };
    }

    await db.user.update({
      where: { id: session.user.id },
      data: { passkeyPolicy: policy },
    });

    revalidatePath("/account/manage");
    return { success: `Passkey policy set to ${policy === "STRICT" ? "Strict 2FA/MFA" : "Optional/Fast Sign-In"}.` };
  } catch (error) {
    console.error("updatePasskeyPolicy error:", error);
    return { error: "An unexpected error occurred." };
  }
}

// Delete Passkey
export async function deletePasskey(passkeyId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.passkey.delete({
      where: {
        id: passkeyId,
        userId: session.user.id,
      },
    });

    revalidatePath("/account/manage");
    return { success: "Passkey deleted successfully." };
  } catch (error) {
    console.error("deletePasskey error:", error);
    return { error: "An unexpected error occurred." };
  }
}

// 6. Update Advanced Profile
export async function updateAdvancedProfile(values: {
  username?: string;
  name?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  bio?: string;
  socialLinks?: string;
  status?: string;
}) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    if (values.username) {
      const cleanUsername = values.username.trim().replace(/^@/, "");
      
      // Enforce username rules
      if (cleanUsername.length < 3 || cleanUsername.length > 32) {
        return { error: "Username must be between 3 and 32 characters." };
      }

      const usernameRegex = /^[a-zA-Z0-9_\.]+$/;
      if (!usernameRegex.test(cleanUsername)) {
        return { error: "Username can only contain letters, numbers, underscores, and periods." };
      }

      const RESERVED_USERNAMES = new Set([
        "admin", "root", "system", "support", "api", "help",
        "settings", "profile", "chat", "notifications", "auth",
        "login", "register", "user", "group", "files", "share", "fileaccess", "about"
      ]);

      if (RESERVED_USERNAMES.has(cleanUsername.toLowerCase())) {
        return { error: "This username is reserved." };
      }

      // Check case-insensitive uniqueness in SQLite
      const existingUser = await db.user.findFirst({
        where: {
          username: cleanUsername,
          NOT: { id: userId }
        }
      });
      if (existingUser) {
        return { error: "Username is already taken." };
      }

      // Check lowercase in memory
      const allUsers = await db.user.findMany({
        select: { id: true, username: true }
      });
      const usernameTaken = allUsers.some(
        (u) => u.id !== userId && u.username?.toLowerCase() === cleanUsername.toLowerCase()
      );
      if (usernameTaken) {
        return { error: "Username is already taken." };
      }

      values.username = cleanUsername;
    }

    // Prepare update data
    const dataToUpdate: any = {};
    if (values.username !== undefined) dataToUpdate.username = values.username;
    if (values.name !== undefined) dataToUpdate.name = values.name;
    if (values.avatarUrl !== undefined) dataToUpdate.avatarUrl = values.avatarUrl;
    if (values.bannerUrl !== undefined) dataToUpdate.bannerUrl = values.bannerUrl;
    if (values.bio !== undefined) dataToUpdate.bio = values.bio;
    if (values.socialLinks !== undefined) dataToUpdate.socialLinks = values.socialLinks;
    if (values.status !== undefined) dataToUpdate.status = values.status;

    await db.user.update({
      where: { id: userId },
      data: dataToUpdate
    });

    // Write a security log
    await db.securityLog.create({
      data: {
        userId,
        type: "PROFILE_CHANGE",
        ipAddress: "127.0.0.1",
        userAgent: "Browser"
      }
    });

    revalidatePath("/account/manage");
    if (values.username) {
      revalidatePath(`/profile/${values.username}`);
    }
    return { success: "Profile settings updated successfully." };
  } catch (error) {
    console.error("updateAdvancedProfile error:", error);
    return { error: "Failed to update profile settings." };
  }
}

// 7. Update Account Preferences
export async function updateAccountPreferences(values: {
  prefTheme: string;
  prefLanguage: string;
  prefTimezone: string;
}) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.user.update({
      where: { id: session.user.id },
      data: {
        prefTheme: values.prefTheme,
        prefLanguage: values.prefLanguage,
        prefTimezone: values.prefTimezone
      }
    });

    revalidatePath("/account/manage");
    return { success: "Account preferences updated successfully." };
  } catch (error) {
    console.error("updateAccountPreferences error:", error);
    return { error: "Failed to update account preferences." };
  }
}

// 8. Update Privacy Settings
export async function updatePrivacySettings(values: {
  privacyWhoCanMessage: string;
  privacyWhoCanFindMe: string;
  privacyWhoCanViewProfile: string;
  privacyWhoCanViewActivity: string;
  privacyWhoCanSeeFollowers: string;
  privacyWhoCanSeeFollowing: string;
  privacySearchVisibility: boolean;
  activityVisibility: boolean;
  onlineStatusVisibility: boolean;
}) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.user.update({
      where: { id: session.user.id },
      data: values
    });

    revalidatePath("/account/manage");
    return { success: "Privacy settings updated successfully." };
  } catch (error) {
    console.error("updatePrivacySettings error:", error);
    return { error: "Failed to update privacy settings." };
  }
}

// 9. Update Notification Settings
export async function updateNotificationSettings(values: {
  notifyChat: boolean;
  notifyMention: boolean;
  notifyFriend: boolean;
  notifyFollow: boolean;
  notifyFile: boolean;
  notifySecurity: boolean;
  notifyEmail: boolean;
  notifyBrowser: boolean;
}) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.user.update({
      where: { id: session.user.id },
      data: values
    });

    revalidatePath("/account/manage");
    return { success: "Notification settings updated successfully." };
  } catch (error) {
    console.error("updateNotificationSettings error:", error);
    return { error: "Failed to update notification settings." };
  }
}

// 10. Revoke Active Session
export async function revokeActiveSession(sessionId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.activeSession.delete({
      where: {
        id: sessionId,
        userId: session.user.id
      }
    });

    revalidatePath("/account/manage");
    return { success: "Session revoked successfully." };
  } catch (error) {
    console.error("revokeActiveSession error:", error);
    return { error: "Failed to revoke session." };
  }
}

// 11. Generate New Backup Codes
export async function generateNewBackupCodes() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    // Delete existing backup codes
    await db.backupCode.deleteMany({
      where: { userId }
    });

    // Generate 8 new backup codes (alphanumeric 8 characters)
    const codes = Array.from({ length: 8 }, () => 
      crypto.randomBytes(4).toString("hex").toUpperCase()
    );

    await db.backupCode.createMany({
      data: codes.map(code => ({
        userId,
        code,
        isUsed: false
      }))
    });

    revalidatePath("/account/manage");
    return { success: "New backup codes generated successfully.", codes };
  } catch (error) {
    console.error("generateNewBackupCodes error:", error);
    return { error: "Failed to generate backup codes." };
  }
}

// Disconnect OAuth Provider
export async function disconnectOAuthProvider(provider: "google" | "github") {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return { error: "User not found." };
    }

    // Check if the user is disconnecting the provider they are linked with
    if (user.oauthProvider !== provider) {
      return { error: `This account is not connected with ${provider}.` };
    }

    // Lockout protection: User must have either a password OR passkeys enabled to disconnect
    const hasPassword = !!user.passwordHash;
    const passkeyCount = await db.passkey.count({ where: { userId } });

    if (!hasPassword && passkeyCount === 0) {
      return { error: "You cannot disconnect your only login method. Please set a password or enroll a passkey first." };
    }

    // Disconnect the provider
    await db.user.update({
      where: { id: userId },
      data: {
        oauthProvider: null,
        oauthProviderId: null,
      },
    });

    // Create security log
    await db.securityLog.create({
      data: {
        userId,
        type: "SECURITY_ALERT",
        ipAddress: "127.0.0.1",
        userAgent: "OAuth Disconnect",
        location: "Prague, CZ",
      },
    });

    revalidatePath("/account/manage");
    return { success: `${provider === "google" ? "Google" : "GitHub"} account disconnected successfully.` };
  } catch (error) {
    console.error("disconnectOAuthProvider error:", error);
    return { error: "An unexpected error occurred while disconnecting account." };
  }
}

