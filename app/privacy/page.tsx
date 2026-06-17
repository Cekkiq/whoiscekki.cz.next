import React from "react";
import Link from "next/link";
import { Shield, Mail, Lock, Eye, Heart, HelpCircle } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="flex-grow flex flex-col bg-white text-black py-16 px-6 sm:px-12 select-none">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Header Section */}
        <div className="border-b border-neutral-200 pb-6 space-y-3">
          <div className="flex items-center space-x-3 text-primary">
            <Shield className="w-8 h-8" />
            <h1 className="text-3xl font-semibold tracking-tight text-black">Privacy Policy</h1>
          </div>
          <p className="text-xs text-neutral-400 font-mono">Last Updated: June 17, 2026</p>
        </div>

        {/* Introduction */}
        <p className="text-sm text-neutral-600 leading-relaxed">
          Welcome to the <strong>whoiscekki.cz</strong> platform (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;). We are committed to protecting your personal data and respecting your privacy. This Privacy Policy explains how we collect, use, store, and share your personal information when you use our platform, services, and website.
        </p>

        {/* Section 1: Information We Collect */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <Eye className="w-4 h-4 text-neutral-500" />
            <span>1. Information We Collect</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            We collect personal information that you provide to us directly, as well as automatically collected technical metadata. This includes:
          </p>
          <ul className="list-disc pl-5 text-sm text-neutral-600 space-y-2 leading-relaxed">
            <li><strong>Email Address:</strong> Used for account identity, verification, and critical service notifications.</li>
            <li><strong>Username & Display Name:</strong> Used to identify you on the platform and within chats.</li>
            <li><strong>Avatar & Banner Images:</strong> User-supplied graphics to customize your public profile.</li>
            <li><strong>Profile Information:</strong> Any biography, social links, or public data you explicitly configure.</li>
            <li><strong>Uploaded Files:</strong> Files you store and share in the File Access system.</li>
            <li><strong>Chat Messages:</strong> Content, reactions, attachments, and timestamps of messages exchanged on our platform.</li>
            <li><strong>Account Settings:</strong> Your preferences, including UI theme, language settings, and notification choices.</li>
            <li><strong>Login Information:</strong> Credentials (salted & hashed passwords), session activity, and WebAuthn/MFA credentials.</li>
            <li><strong>IP Addresses & Security Logs:</strong> Tracked activity and location metadata for security enforcement and abuse prevention.</li>
          </ul>
        </section>

        {/* Section 2: How We Use Information */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <Heart className="w-4 h-4 text-neutral-500" />
            <span>2. How We Use Information</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            We process your information to fulfill our contractual and security commitments, including:
          </p>
          <ul className="list-disc pl-5 text-sm text-neutral-600 space-y-2 leading-relaxed">
            <li><strong>Providing the Platform:</strong> Core routing, workspace, layout configurations, and platform services.</li>
            <li><strong>Authentication & Security:</strong> Verifying logins, tracking active sessions, enforcing Multi-Factor Authentication, and preventing brute force or unauthorized attempts.</li>
            <li><strong>User Accounts & Profile:</strong> Customizing and displaying your public profiles and account metrics.</li>
            <li><strong>File Storage & Sharing:</strong> Enabling uploads, storage limit tracking, file downloads, and public share-link token generation.</li>
            <li><strong>Chat Communication:</strong> Delivering real-time chat messages, processing reaction emojis, and syncing thread updates.</li>
            <li><strong>Notifications:</strong> Generating notifications for chat alerts, file shares, and account updates.</li>
            <li><strong>Service Improvements:</strong> Analysing errors, layout responsiveness, and resolving system bugs.</li>
          </ul>
        </section>

        {/* Section 3: Data Storage and Security */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <Lock className="w-4 h-4 text-neutral-500" />
            <span>3. Data Storage and Security</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            We take security extremely seriously. We use a variety of administrative and technical safeguards to keep your data safe:
          </p>
          <ul className="list-disc pl-5 text-sm text-neutral-600 space-y-2 leading-relaxed">
            <li><strong>Data Protection:</strong> All communication between your browser and our servers is encrypted using Secure Sockets Layer (SSL) / Transport Layer Security (TLS).</li>
            <li><strong>Password Cryptography:</strong> Passwords are never stored in plaintext. We utilize bcrypt, a strong cryptographic hashing algorithm, to salt and hash password inputs.</li>
            <li><strong>Access Control:</strong> Standard database checks restrict profile viewing, file downloads, and chat history strictly to the authorized user accounts and respective group/DM memberships.</li>
            <li><strong>WebAuthn & Passkeys:</strong> Support for passwordless registration and authentication options directly on user devices to reduce credential theft risk.</li>
          </ul>
        </section>

        {/* Section 4: User Rights */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <Shield className="w-4 h-4 text-neutral-500" />
            <span>4. User Rights</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            You hold several rights concerning the control of your personal data on our platform:
          </p>
          <ul className="list-disc pl-5 text-sm text-neutral-600 space-y-2 leading-relaxed">
            <li><strong>Viewing Personal Data:</strong> You can export all your stored metadata directly from your account console.</li>
            <li><strong>Updating Information:</strong> You can edit profile avatars, display names, bios, and configuration preferences instantly.</li>
            <li><strong>Privacy Settings:</strong> Enforce restrictions on who can message you, view your profile page, look up your files, or see your online status dot.</li>
            <li><strong>Requesting Account Deletion:</strong> You can permanently delete your account through the Account Management interface. This action is irreversible.</li>
          </ul>
        </section>

        {/* Section 5: Data Retention */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <HelpCircle className="w-4 h-4 text-neutral-500" />
            <span>5. Data Retention</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            We store your data only for as long as your account remains active or as required to provide our services. 
            When you initiate a destructive account deletion:
          </p>
          <ul className="list-disc pl-5 text-sm text-neutral-600 space-y-2 leading-relaxed">
            <li>All profile metadata, active sessions, and verification tokens are permanently deleted from the database.</li>
            <li>All your uploaded files and attachments are immediately unlinked from the database and physically purged from our disk storage.</li>
            <li>Your direct messages and group membership states are deleted. (Note: shared group channels will remain for other active members, but your association is cleared).</li>
          </ul>
        </section>

        {/* Section 6: Cookies */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <Shield className="w-4 h-4 text-neutral-500" />
            <span>6. Cookies</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Our platform uses cookies to maintain operations and security. We do not use third-party tracking, advertising, or marketing cookies.
          </p>
          <ul className="list-disc pl-5 text-sm text-neutral-600 space-y-2 leading-relaxed">
            <li><strong>Authentication Cookies:</strong> Standard secure cookies (e.g. NextAuth session tokens) to verify your logged-in state across requests.</li>
            <li><strong>Session Cookies:</strong> Used to temporarily store authorization challenges (such as MFA or WebAuthn logins).</li>
            <li><strong>Required Cookies:</strong> Technically required cookies to hold user theme configurations (Light/Dark/System) and language preferences.</li>
          </ul>
        </section>

        {/* Section 7: Contact */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <Mail className="w-4 h-4 text-neutral-500" />
            <span>7. Contact Information</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            If you have any questions, comments, or complaints regarding this Privacy Policy or our data processing practices, please reach out to us at:
          </p>
          <p className="text-xs text-neutral-800 font-mono bg-neutral-50 border border-neutral-200 rounded-apple-sm p-4 inline-block">
            whoiscekki.cz Admin Team<br />
            Email: privacy@whoiscekki.cz<br />
            Prague, Czech Republic
          </p>
        </section>

        {/* Footer Navigation Back Links */}
        <div className="pt-8 border-t border-neutral-200 flex justify-between items-center text-xs">
          <Link href="/" className="text-primary hover:underline font-semibold">
            &larr; Return Home
          </Link>
          <Link href="/terms" className="text-neutral-500 hover:text-black hover:underline">
            Terms of Service
          </Link>
        </div>

      </div>
    </div>
  );
}
