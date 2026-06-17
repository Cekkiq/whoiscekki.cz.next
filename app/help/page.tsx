"use client";

import React, { useState } from "react";
import { 
  Search, 
  User, 
  UserCheck, 
  Folder, 
  MessageSquare, 
  Bell,
  Flag,
  Activity,
  Shield, 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  HelpCircle, 
  ArrowRight 
} from "lucide-react";
import Link from "next/link";

interface Article {
  id: string;
  category: "Account" | "Profiles" | "Files / Cloud" | "Chat" | "Notifications" | "Reports" | "Status" | "Privacy & Security" | "Troubleshooting";
  title: string;
  summary: string;
  content: string;
}

const FAQ_ARTICLES: Article[] = [
  // Account Category
  {
    id: "creating-an-account",
    category: "Account",
    title: "Creating an account",
    summary: "Instructions on registering your identity in our platform.",
    content: "To create an account, go to the Register screen. Provide a username, your email, and a secure password. You must agree to the Privacy Policy and Terms of Service by opening the legal links first and checking the required agreement box. A verification email will be dispatched immediately. Verify your email to activate authentication capability."
  },
  {
    id: "logging-in",
    category: "Account",
    title: "Logging in",
    summary: "Accessing your personal dashboard via credentials.",
    content: "To log in, input your registered email address and password. If your email is verified and credentials match, you will be redirected to the file and chat workspace dashboard. If you configured multi-factor validation, you will be prompted for your 6-digit TOTP token or passkey check immediately following password verification."
  },
  {
    id: "password-problems",
    category: "Account",
    title: "Password problems",
    summary: "Resolving incorrect password or reset difficulties.",
    content: "If you cannot sign in due to password mismatch errors, you can click 'Forgot Password' on the login page. Provide your email, and a secure verification link valid for 15 minutes will be dispatched. Click the link to define a new secure password (minimum 8 characters). Clear browser cache if settings fail to apply."
  },
  {
    id: "changing-account-information",
    category: "Account",
    title: "Changing account information",
    summary: "Updating email, status, and preferences.",
    content: "You can update your personal information inside Account Settings. Head to Settings on the left-side navigation or the dropdown panel. You can update your interface theme, language selection, time zone settings, and profile parameters. To change critical login credentials, you will be prompted to re-enter your password to prove ownership."
  },
  {
    id: "managing-profile",
    category: "Account",
    title: "Managing profile settings",
    summary: "How to edit banners, bios, and public tags.",
    content: "Your public profile displays your display name, username, bio, active badge, last active timestamp, and online dot. To manage what is visible on your profile, navigate to the Profile Settings tab. Change public links, banner styling, bio paragraphs, and configure online status hiding toggles."
  },
  {
    id: "deleting-account",
    category: "Account",
    title: "Deleting your account",
    summary: "Process for permanently deleting all user data.",
    content: "Account deletion is a permanent and destructive action. You can request account deletion in the settings tab. Upon typing your password to authorize the purge, the system will immediately clear your database profile record, wipe your direct message threads, and physically delete all files from storage disk folders."
  },

  // Profiles Category
  {
    id: "creating-a-profile",
    category: "Profiles",
    title: "Creating a profile",
    summary: "Setting up your public identity.",
    content: "Your public profile is initialized automatically upon registration using your username as the display name. Other users can view your profile at '/profile/[username]'. You can enrich your profile by configuring optional fields including custom biographies, profile banners, and clickable social media hyperlinks."
  },
  {
    id: "changing-username",
    category: "Profiles",
    title: "Changing username",
    summary: "Updating your custom unique @username address.",
    content: "You can modify your unique handle in the Profile Settings panel. Usernames must be between 3 and 32 characters, and contain only alphanumeric characters, underscores, or periods. Case-insensitive uniqueness is strictly enforced. Changing your username will instantly update your profile URL and chat mentions."
  },
  {
    id: "changing-display-name",
    category: "Profiles",
    title: "Changing display name",
    summary: "Customizing display names shown in chats.",
    content: "Your display name is the name other members see inside chat modules and group channels. You can change your display name in Profile Settings anytime. Unlike usernames, display names do not need to be unique, do not require prefixing with '@', and can include spaces, special characters, or emojis."
  },
  {
    id: "uploading-avatar",
    category: "Profiles",
    title: "Uploading an avatar",
    summary: "Adding a profile picture to your identity.",
    content: "Upload an avatar picture (PNG, JPG, JPEG, or GIF up to 2MB) inside Profile Settings. The platform will automatically optimize and format the image. Your new avatar will display instantly across all active DMs, public profiles, message reactions, group member sidebars, and sharing indicators."
  },
  {
    id: "profile-privacy",
    category: "Profiles",
    title: "Profile privacy settings",
    summary: "Controlling who can see your activity details.",
    content: "Under Privacy Settings, you can configure access rules for your profile. Select who can view your profile page, see your activity log, see your online green status dot, look up your account details, or send you chat message invitations. Dropdowns include choices: Everyone, Friends Only, or No One (Private)."
  },
  {
    id: "public-profiles",
    category: "Profiles",
    title: "Public profiles layout",
    summary: "Understanding what elements are shown to the public.",
    content: "Public profiles display your avatar, custom banner, display name, bio description, badges (such as ADMIN or USER), join date, last active timestamp, online indicator, and account statistics (such as uploads count and friends count). Restricted profile settings will replace these sections with visibility lockouts."
  },

  // Files / Cloud Category
  {
    id: "uploading-files",
    category: "Files / Cloud",
    title: "Uploading files",
    summary: "Uploading files to your storage drive.",
    content: "Navigate to File Access to upload files. Click the upload block or drag-and-drop files directly. The platform supports all file formats. The standard quota is 5,120 MB (5 GB) per user. Attempting to upload a file that exceeds your available capacity will return a validation error."
  },
  {
    id: "downloading-files",
    category: "Files / Cloud",
    title: "Downloading files",
    summary: "How to download uploaded files.",
    content: "You can download any file you uploaded directly from the File Access file matrix. For shared links, opening the URL will display a secure download page. Click the download action. If the file is password-protected or has limit parameters, satisfy these prompts to fetch the file binary."
  },
  {
    id: "sharing-files",
    category: "Files / Cloud",
    title: "Sharing files securely",
    summary: "Providing shared access links to others.",
    content: "To share a file, click the 'Share' menu next to the file in File Access. The system will generate a secure sharing link token. You can configure options including setting an access password, specifying maximum download counts, or choosing a time expiration. The link instantly deactivates when limits expire."
  },
  {
    id: "public-links",
    category: "Files / Cloud",
    title: "Public links registry",
    summary: "How public links work on the platform.",
    content: "Public sharing links look like '/share/[token]'. Anyone with this URL token can access the file details and trigger a download unless the sharing record has been explicitly revoked, hit its download quota, expired past its end-date, or required a custom authentication password."
  },
  {
    id: "expiring-links",
    category: "Files / Cloud",
    title: "Expiring links",
    summary: "Setting expiration windows for shared records.",
    content: "When generating share tokens, you can check 'Set Expiration Date'. Specify a future date and time. Once reached, the database record will flag `isRevoked: true` and the sharing path will return a 404 page, preventing further downloads. You can alter or revoke this schedule from File Access."
  },
  {
    id: "file-permissions",
    category: "Files / Cloud",
    title: "File permissions & settings",
    summary: "Managing password protection and limits.",
    content: "You can configure password protection for any shared link by typing a password into the sharing modal. The platform salts and hashes this password. Guests must type the correct password to download the file. You can also define numerical download limits (e.g., maximum 5 downloads) to secure distribution."
  },

  // Chat Category
  {
    id: "sending-messages",
    category: "Chat",
    title: "Sending messages",
    summary: "Conversing, styling, and deleting pings.",
    content: "To send a message, navigate to Chat Hub, select a conversation thread, type inside the message console, and press Enter. The system supports markdown text formatting, message replies, attachments, and emoji reactions. You can edit or delete your sent messages by hovering and selecting the menu options."
  },
  {
    id: "creating-conversations",
    category: "Chat",
    title: "Creating conversations",
    summary: "Starting direct messaging with members.",
    content: "To start a private DM conversation, open Chat Hub, click the 'New Chat' button, and search for the recipient's username. Select the user and submit to open the thread. The thread will stay synced across accounts. DMs are private to the participants and support attachments and live notifications."
  },
  {
    id: "group-chats",
    category: "Chat",
    title: "Group chats management",
    summary: "Managing group titles, roles, and leaving groups.",
    content: "To start a group chat, click '+' in the Chat Hub sidebar, enter a group name, and add participants. The group owner can promote members to Admin, adjust group settings, or change the group photo. Members can select 'Leave Group' from the info panel. If the owner leaves, they must select a new owner first."
  },
  {
    id: "attachments-chat",
    category: "Chat",
    title: "Sending chat attachments",
    summary: "Sending images, PDF documents, and media.",
    content: "Click the attachment clip icon in the chat input bar to select files from your local drive. Images and video files will show previews, while other files render as downloadable attachment cards. Files larger than 30MB automatically synchronize and store inside your user drive capacity to preserve workspace sync."
  },
  {
    id: "message-reactions",
    category: "Chat",
    title: "Message reactions",
    summary: "Reacting to messages using emoji icons.",
    content: "Hover over any chat message in a thread to open the reaction bar. Click on any emoji icon to react to the message. You can click an active emoji reaction to retract your reaction. Multiple users can react with the same emoji, showing a cumulative counter next to the message."
  },
  {
    id: "chat-notifications-help",
    category: "Chat",
    title: "Chat notifications",
    summary: "Live socket and badge updates during chat activity.",
    content: "When you receive a message in an inactive channel or DM, a red unread indicator badge appears next to the conversation list and on the notifications icon in the Navbar. Real-time updates utilize live sockets to refresh the UI immediately without requiring a browser reload."
  },

  // Notifications Category
  {
    id: "notification-types",
    category: "Notifications",
    title: "Notification types",
    summary: "Understanding the alert classifications.",
    content: "The platform generates alerts for: (1) Chat: new messages and mentions. (2) Social: friend requests and followers. (3) Files: files shared with you. (4) Security: new logins, password changes, and MFA updates. (5) System: scheduled maintenance or platform updates."
  },
  {
    id: "managing-notifications",
    category: "Notifications",
    title: "Managing notifications settings",
    summary: "Toggling preferences in your account settings.",
    content: "Head to Settings -> Notification Settings. Toggle individual alert triggers on or off. You can mute chat notifications, follow alerts, or security logs. You can also specify if you want browser push notifications and email updates delivered alongside database alerts."
  },
  {
    id: "chat-alerts",
    category: "Notifications",
    title: "Chat alerts",
    summary: "Enabling and disabling chat pings.",
    content: "Under Notification Settings, you can configure chat alerts. If disabled, you won't receive push alerts or unread badge counts in the Navbar for chat messages, keeping your workflow quiet. You can enable them for `@mentions` only to remain responsive for critical pings."
  },
  {
    id: "security-alerts",
    category: "Notifications",
    title: "Security alerts logs",
    summary: "What security flags trigger immediate alerts.",
    content: "Security alerts are triggered when: (1) A login attempt fails repeatedly. (2) A successful login occurs from a new IP location or browser. (3) Your password or security settings are changed. (4) Multi-factor authentication is disabled. These alerts are automatically emailed to you."
  },

  // Reports Category
  {
    id: "how-to-report-content",
    category: "Reports",
    title: "How to report content",
    summary: "Submitting violations to platform moderators.",
    content: "To report a violation, navigate to '/report' page. Choose the target classification (User, Profile, Message, DM/Group, File, or Link), paste the corresponding unique ID or username, select a reason (Spam, Harassment, Abuse, Inappropriate content, Malicious file, or Other), add a description, and submit."
  },
  {
    id: "reporting-users",
    category: "Reports",
    title: "Reporting users & profiles",
    summary: "Flagging account violations and user bios.",
    content: "When reporting users or profiles, supply the unique '@username' or user ID as the target identifier. Provide context in the description (such as links, quotes, or timestamps) to help moderators evaluate the report. Once submitted, you can track the status of the review on the report dashboard."
  },
  {
    id: "report-process",
    category: "Reports",
    title: "Report review process",
    summary: "What happens after you submit a report.",
    content: "Once a report is submitted, a database record is generated. Administrators are notified and review the flagged target. Moderators can read the reporter details and target information, adjust the report status, write audit logs, and take moderation action (such as deleting content or suspending accounts)."
  },
  {
    id: "report-statuses-info",
    category: "Reports",
    title: "Report statuses explained",
    summary: "Pending, Reviewing, Resolved, and Rejected meanings.",
    content: "Reports can show four statuses: (1) Pending: submitted and waiting in queue. (2) Reviewing: moderator is actively examining the context and logs. (3) Resolved: action was taken (e.g. content deleted, user suspended). (4) Rejected: report was determined invalid or no violation occurred."
  },
  {
    id: "what-happens-after-reporting",
    category: "Reports",
    title: "What happens after reporting",
    summary: "Moderation actions and safety rules.",
    content: "To prevent retaliatory harassment, reported users are never notified of who submitted the report. If a violation is confirmed, action is taken immediately. Repeated violations of acceptable use terms will result in permanent account suspension and file deletion."
  },

  // Status Category
  {
    id: "what-status-means",
    category: "Status",
    title: "What the status page means",
    summary: "Understanding the /status indicator page.",
    content: "The status page at '/status' offers real-time monitoring of all subsystems: Website, Authentication, Cloud Storage, Chat Hub, Notifications, and the API database connection latency. Green circles represent operational systems, amber represents degraded performance, and red represents an outage."
  },
  {
    id: "service-availability",
    category: "Status",
    title: "Service availability metrics",
    summary: "How system status is calculated.",
    content: "System availability is computed dynamically by checking front-end asset loading, background task queues, mail dispatch servers, socket networks, and testing database latency. If the database latency exceeds acceptable thresholds, the database status displays 'Degraded Performance' or 'Outage'."
  },
  {
    id: "outages",
    category: "Status",
    title: "Handling system outages",
    summary: "What to do when status indicates problems.",
    content: "If a component status is red, our engineering team is automatically alerted. If you encounter issues during an outage (e.g. file upload failures or chat disconnects), avoid repeated submission attempts. Monitor the status page for resolution updates."
  },
  {
    id: "maintenance-windows",
    category: "Status",
    title: "Maintenance schedules",
    summary: "How scheduled work impacts status displays.",
    content: "During scheduled maintenance, status displays may switch to 'Maintenance'. We coordinate updates during low-traffic windows (2:00 AM - 4:00 AM UTC). Notice of maintenance windows is posted 48 hours in advance in System Notifications."
  },

  // Privacy & Security Category
  {
    id: "privacy-policy-overview",
    category: "Privacy & Security",
    title: "Privacy Policy details",
    summary: "Understanding data collection on our platform.",
    content: "Our Privacy Policy at '/privacy' governs how we collect, store, and process your data. We collect your email address, username, display name, avatar, bio, uploaded files, chat messages, active sessions, and security logs. This data is processed strictly to provide services and prevent abuse."
  },
  {
    id: "data-usage-help",
    category: "Privacy & Security",
    title: "Data usage rules",
    summary: "Why we store and how we process user data.",
    content: "We use stored metadata for: platform display, user authentication, file access validation, routing chat messages, dispatching email/push notifications, auditing security attempts, and analyzing performance bugs. We do not sell data to third-party advertisers."
  },
  {
    id: "cookies-info",
    category: "Privacy & Security",
    title: "Cookies policy",
    summary: "Authentication and configuration cookies.",
    content: "We use three types of cookies: (1) Authentication Cookies: secure tokens (NextAuth) that identify your logged-in state across requests. (2) Session Cookies: temporary tokens for MFA or passkey challenge verification. (3) Preference Cookies: cookies storing theme (Light/Dark/System) and language selections."
  },
  {
    id: "account-security-help",
    category: "Privacy & Security",
    title: "Account security best practices",
    summary: "Setting up MFA, passkeys, and secure passwords.",
    content: "To secure your account, we recommend: (1) Set a password at least 8 characters long, using numbers and symbols. (2) Enable Two-Factor Authentication (2FA) in Settings. (3) Register WebAuthn Passkeys for passwordless, phishing-resistant logins. (4) Save backup codes in a secure offline location."
  },
  {
    id: "privacy-settings-help",
    category: "Privacy & Security",
    title: "Privacy settings toggles",
    summary: "Restricting profile, search, and online indicators.",
    content: "Head to Settings -> Privacy. You can toggle search engine indexing on or off, disable showing your online green dot, hide your last active timestamp, or restrict who is allowed to look up your email, send you friend requests, or view your follower list."
  },

  // Troubleshooting Category
  {
    id: "login-errors-help",
    category: "Troubleshooting",
    title: "Login errors guide",
    summary: "Resolving verification and credentials issues.",
    content: "Common login errors: (1) 'EmailNotVerified': click the verification link in the signup email. If expired, try logging in again to request a new link. (2) 'MfaRequired': input the 6-digit code from your authenticator app. If locked out, click MFA recovery and enter a backup code. (3) 'Invalid Credentials': check caps lock and reset your password."
  },
  {
    id: "upload-problems-help",
    category: "Troubleshooting",
    title: "Upload problems guide",
    summary: "Resolving file transfer and limit blockages.",
    content: "If file uploads fail: (1) Check your available storage quota inside Settings. (2) Verify file size does not exceed allowed limits. (3) Ensure you have a stable network connection. (4) Check the status page to confirm the Cloud Storage subsystem is operational."
  },
  {
    id: "chat-problems-help",
    category: "Troubleshooting",
    title: "Chat problems guide",
    summary: "Resolving connection drops and messages lags.",
    content: "If chat fails to update or disconnects: (1) Refresh your browser tab. (2) Check if your internet connection is active. (3) Check the status page for Chat Hub outages. (4) Log out and sign back in to establish a fresh websocket session."
  },
  {
    id: "common-errors-help",
    category: "Troubleshooting",
    title: "Common platform errors",
    summary: "Understanding validation and permission blocks.",
    content: "Other errors: (1) '403 Forbidden': you tried accessing a file share link that has expired, reached its download limit, or requires a password. (2) 'Username Reserved': the username is protected (e.g. 'admin', 'root'). Select a different handle to register."
  }
];

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [openArticleId, setOpenArticleId] = useState<string | null>(null);

  const categories = [
    "ALL", 
    "Account", 
    "Profiles", 
    "Files / Cloud", 
    "Chat", 
    "Notifications", 
    "Reports", 
    "Status", 
    "Privacy & Security", 
    "Troubleshooting"
  ];

  const handleToggleArticle = (id: string) => {
    setOpenArticleId(openArticleId === id ? null : id);
  };

  // Filter articles by query and category
  const filteredArticles = FAQ_ARTICLES.filter(article => {
    const matchesCategory = activeCategory === "ALL" || article.category === activeCategory;
    const matchesSearch = 
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Account":
        return <User className="w-4 h-4 text-primary" />;
      case "Profiles":
        return <UserCheck className="w-4 h-4 text-purple-500" />;
      case "Files / Cloud":
        return <Folder className="w-4 h-4 text-blue-500" />;
      case "Chat":
        return <MessageSquare className="w-4 h-4 text-green-500" />;
      case "Notifications":
        return <Bell className="w-4 h-4 text-rose-500" />;
      case "Reports":
        return <Flag className="w-4 h-4 text-red-500" />;
      case "Status":
        return <Activity className="w-4 h-4 text-teal-500" />;
      case "Privacy & Security":
        return <Shield className="w-4 h-4 text-amber-500" />;
      case "Troubleshooting":
        return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      default:
        return <HelpCircle className="w-4 h-4 text-neutral-500" />;
    }
  };

  return (
    <div className="flex-grow flex flex-col bg-white text-black pb-20 select-none">
      {/* Hero Section */}
      <section className="w-full bg-neutral-950 text-white flex flex-col justify-center items-center text-center px-6 py-20 border-b border-neutral-800">
        <div className="max-w-2xl w-full space-y-6">
          <span className="text-xs font-semibold tracking-[0.15em] uppercase text-neutral-455">
            Support Hub
          </span>
          <h1 className="text-4xl font-semibold tracking-tight text-white">
            How can we help you?
          </h1>
          <p className="text-sm text-neutral-400 max-w-lg mx-auto">
            Search our documentation, user guides, security manuals, and frequently asked troubleshooting questions.
          </p>

          {/* Search Console */}
          <div className="relative max-w-lg mx-auto mt-4">
            <Search className="absolute left-4 top-3.5 w-5 h-5 text-neutral-500" />
            <input
              type="text"
              placeholder="Search articles, keywords, or error codes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-apple-pill pl-12 pr-6 py-3.5 text-sm text-white focus:outline-none focus:border-primary focus:bg-black transition-all font-sans"
            />
          </div>
        </div>
      </section>

      {/* Main Categories and FAQs */}
      <div className="max-w-5xl mx-auto px-6 pt-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Categories Sidebar */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 border-b border-neutral-200 pb-2">
            Categories
          </h3>
          <div className="flex flex-row md:flex-col overflow-x-auto md:overflow-visible gap-1 pb-2 md:pb-0 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setActiveCategory(cat);
                  setOpenArticleId(null);
                }}
                className={`text-xs font-semibold px-3 py-2.5 rounded-apple-md border transition-all text-left flex items-center space-x-2.5 whitespace-nowrap cursor-pointer w-full ${
                  activeCategory === cat
                    ? "bg-black text-white border-black"
                    : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50"
                }`}
              >
                {getCategoryIcon(cat)}
                <span>{cat === "ALL" ? "All Topics" : cat}</span>
              </button>
            ))}
          </div>

          {/* Quick Help Card */}
          <div className="bg-neutral-50 border border-neutral-200 rounded-apple-lg p-5 space-y-3 hidden md:block">
            <h4 className="text-xs font-bold uppercase tracking-wider text-black">
              Need direct assistance?
            </h4>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Flag violations or security issues on our dedicated reporting dashboard.
            </p>
            <Link 
              href="/report"
              className="inline-flex items-center space-x-1 text-xs text-primary font-semibold hover:underline animate-pulse"
            >
              <span>Submit Report</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Article accordion list */}
        <div className="md:col-span-3 space-y-6">
          <div className="flex justify-between items-center border-b border-neutral-200 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-500">
              Documentation & Guides ({filteredArticles.length})
            </h3>
          </div>

          <div className="space-y-4">
            {filteredArticles.length > 0 ? (
              filteredArticles.map((article) => {
                const isOpen = openArticleId === article.id;
                return (
                  <div 
                    key={article.id}
                    className="bg-white border border-neutral-200 rounded-apple-lg overflow-hidden transition-all hover:border-neutral-300 shadow-xs"
                  >
                    <button
                      onClick={() => handleToggleArticle(article.id)}
                      className="w-full px-6 py-4 flex justify-between items-center text-left cursor-pointer focus:outline-none"
                    >
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                          {article.category}
                        </span>
                        <h4 className="text-base font-semibold text-black">
                          {article.title}
                        </h4>
                        {!isOpen && (
                          <p className="text-xs text-neutral-500 font-normal">
                            {article.summary}
                          </p>
                        )}
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-neutral-400 flex-shrink-0 ml-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-neutral-400 flex-shrink-0 ml-4" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-6 pb-6 pt-2 border-t border-neutral-100 bg-neutral-50/50">
                        <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line font-normal">
                          {article.content}
                        </p>
                        
                        {/* Suggest Related articles */}
                        {(() => {
                          const relatedArticles = FAQ_ARTICLES
                            .filter(a => a.category === article.category && a.id !== article.id)
                            .slice(0, 2);
                          
                          if (relatedArticles.length === 0) return null;

                          return (
                            <div className="mt-6 pt-4 border-t border-neutral-200/60">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-2">
                                Related Articles
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {relatedArticles.map(related => (
                                  <button
                                    key={related.id}
                                    onClick={() => handleToggleArticle(related.id)}
                                    className="text-xs text-primary hover:underline font-semibold bg-white border border-neutral-200 rounded-apple-sm px-3 py-1.5 cursor-pointer text-left"
                                  >
                                    {related.title}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="p-12 text-center space-y-4 border border-dashed border-neutral-200 rounded-apple-lg">
                <HelpCircle className="w-10 h-10 text-neutral-300 mx-auto" />
                <h4 className="text-sm font-semibold text-neutral-800">No results found</h4>
                <p className="text-xs text-neutral-500 max-w-md mx-auto">
                  We couldn&apos;t find any articles matching &quot;{searchQuery}&quot;. Try using more general keywords like &quot;password&quot;, &quot;2FA&quot;, or &quot;upload&quot;.
                </p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
