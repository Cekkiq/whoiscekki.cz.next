import React from "react";
import Link from "next/link";
import { FileText, Shield, Scale, UserCheck, AlertTriangle, HelpCircle } from "lucide-react";

export default function TermsOfServicePage() {
  return (
    <div className="flex-grow flex flex-col bg-white text-black py-16 px-6 sm:px-12 select-none">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Header Section */}
        <div className="border-b border-neutral-200 pb-6 space-y-3">
          <div className="flex items-center space-x-3 text-primary">
            <FileText className="w-8 h-8" />
            <h1 className="text-3xl font-semibold tracking-tight text-black">Terms of Service</h1>
          </div>
          <p className="text-xs text-neutral-400 font-mono">Last Updated: June 17, 2026</p>
        </div>

        {/* Introduction */}
        <p className="text-sm text-neutral-600 leading-relaxed">
          Welcome to the <strong>whoiscekki.cz</strong> platform (&quot;Service&quot;). These Terms of Service (&quot;Terms&quot;) govern your access to and use of our platform, services, and websites. By registering for an account or using our Service, you agree to be bound by these Terms. If you do not agree, you must not access or use the Service.
        </p>

        {/* Section 1: Account Terms */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <UserCheck className="w-4 h-4 text-neutral-500" />
            <span>1. Account Registration and Security</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            To use our Service, you must create a user account. You agree to provide accurate, current, and complete information during registration.
          </p>
          <ul className="list-disc pl-5 text-sm text-neutral-600 space-y-2 leading-relaxed">
            <li>You are responsible for keeping your password secure. We recommend using multi-factor authentication (MFA) and/or passkeys where supported.</li>
            <li>You are entirely responsible for all activities that occur under your account username.</li>
            <li>If you suspect any unauthorized access or security breach, you must notify us immediately at <span className="font-mono text-xs">security@whoiscekki.cz</span>.</li>
          </ul>
        </section>

        {/* Section 2: Acceptable Use Policy */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <AlertTriangle className="w-4 h-4 text-neutral-500" />
            <span>2. Acceptable Use Policy</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            You agree not to use the platform for any illegal, harmful, or abusive activities. Specifically, you must not:
          </p>
          <ul className="list-disc pl-5 text-sm text-neutral-600 space-y-2 leading-relaxed">
            <li>Upload or share files that contain malware, viruses, or any malicious code.</li>
            <li>Harass, abuse, stalk, threat, or impersonate other users.</li>
            <li>Upload, post, or transmit spam or unsolicited commercial messages.</li>
            <li>Share contents that violate intellectual property rights, copyright, or privacy rights of any third party.</li>
            <li>Attempt to bypass, disable, or tamper with the platform security controls, access limits, or API restrictions.</li>
          </ul>
        </section>

        {/* Section 3: File Storage and Resource Limits */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <Shield className="w-4 h-4 text-neutral-500" />
            <span>3. File Storage and Limits</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            We provide user storage space under standard limits. The default account capacity is 5,120 MB (5 GB). 
          </p>
          <ul className="list-disc pl-5 text-sm text-neutral-600 space-y-2 leading-relaxed">
            <li>We reserve the right to modify or adjust storage limits, file transfer size restrictions, or expire links as necessary.</li>
            <li>Sharing links to copyright-infringing content is strictly prohibited and will result in immediate link revocation and potential account termination.</li>
          </ul>
        </section>

        {/* Section 4: Termination */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <Scale className="w-4 h-4 text-neutral-500" />
            <span>4. Termination of Accounts</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            We reserve the right to suspend or terminate your account at our sole discretion, without notice, if we determine that you have violated these Terms, engaged in security abuse, or violated local laws.
            You can delete your account at any time. Account deletion will result in the immediate and permanent deletion of your profile metadata, messages, and uploaded files, as described in our Privacy Policy.
          </p>
        </section>

        {/* Section 5: Disclaimer and Liability */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-black flex items-center gap-2 border-b border-neutral-100 pb-2">
            <HelpCircle className="w-4 h-4 text-neutral-500" />
            <span>5. Disclaimer of Warranties</span>
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            The Service is provided &quot;as is&quot; and &quot;as available&quot; without any warranty of any kind. We do not guarantee that the Service will be uninterrupted, error-free, or entirely secure. Use of the Service is at your own risk.
          </p>
        </section>

        {/* Footer Navigation Back Links */}
        <div className="pt-8 border-t border-neutral-200 flex justify-between items-center text-xs">
          <Link href="/" className="text-primary hover:underline font-semibold">
            &larr; Return Home
          </Link>
          <Link href="/privacy" className="text-neutral-500 hover:text-black hover:underline">
            Privacy Policy
          </Link>
        </div>

      </div>
    </div>
  );
}
