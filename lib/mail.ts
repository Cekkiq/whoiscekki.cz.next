import { Resend } from "resend";
import { env } from "./env";

const resend = new Resend(env.RESEND_API_KEY);

// Default sender for Resend developer accounts is onboarding@resend.dev
const DEFAULT_FROM_EMAIL = "onboarding@resend.dev";

export async function sendVerificationEmail(email: string, token: string) {
  const confirmLink = `${env.NEXT_PUBLIC_APP_URL}/auth/verify?token=${token}&type=EMAIL_VERIFICATION`;

  await resend.emails.send({
    from: `whoiscekki.cz <${DEFAULT_FROM_EMAIL}>`,
    to: email,
    subject: "Verify your email address",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #1d1d1f; margin-bottom: 16px;">Verify your email</h2>
        <p style="color: #333; font-size: 16px; line-height: 1.5;">Thank you for registering at whoiscekki.cz. Please confirm your email address by clicking the button below:</p>
        <div style="margin: 24px 0;">
          <a href="${confirmLink}" style="background-color: #0066cc; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 9999px; font-weight: 500; display: inline-block;">Verify Email</a>
        </div>
        <p style="color: #7a7a7a; font-size: 14px;">This link will expire in 24 hours. If you did not create this account, you can safely ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #f0f0f0; margin: 20px 0;" />
        <p style="color: #7a7a7a; font-size: 12px; word-break: break-all;">Or copy and paste this link in your browser:<br/>${confirmLink}</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetLink = `${env.NEXT_PUBLIC_APP_URL}/auth/verify?token=${token}&type=PASSWORD_RESET`;

  await resend.emails.send({
    from: `whoiscekki.cz <${DEFAULT_FROM_EMAIL}>`,
    to: email,
    subject: "Reset your password",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #1d1d1f; margin-bottom: 16px;">Reset your password</h2>
        <p style="color: #333; font-size: 16px; line-height: 1.5;">We received a request to reset the password for your account. Click the button below to set a new password:</p>
        <div style="margin: 24px 0;">
          <a href="${resetLink}" style="background-color: #0066cc; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 9999px; font-weight: 500; display: inline-block;">Reset Password</a>
        </div>
        <p style="color: #7a7a7a; font-size: 14px;">This link is short-lived and will expire in 15 minutes. If you did not request a password reset, you can safely ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #f0f0f0; margin: 20px 0;" />
        <p style="color: #7a7a7a; font-size: 12px; word-break: break-all;">Or copy and paste this link in your browser:<br/>${resetLink}</p>
      </div>
    `,
  });
}
