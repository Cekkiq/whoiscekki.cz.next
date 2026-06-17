import React from "react";
import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { db } from "@/lib/db";
import { Bell, Settings } from "lucide-react";

export default async function Navbar() {
  const session = await auth();
  const user = session?.user;
  const role = user?.role; // "USER", "ADMIN", "HEADADMIN"
  
  const isAuthenticated = !!user;
  const isElevated = role === "ADMIN" || role === "HEADADMIN";

  let unreadNotificationsCount = 0;
  let username = "";
  if (user?.id) {
    const [unreadCount, dbUser] = await Promise.all([
      db.notification.count({
        where: { userId: user.id, isRead: false }
      }),
      db.user.update({
        where: { id: user.id },
        data: { lastActiveAt: new Date() },
        select: { username: true }
      })
    ]);
    unreadNotificationsCount = unreadCount;
    username = dbUser?.username || "";
  }

  // Server action for handling logout
  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/auth/login" });
  }

  // Server action for terminating impersonation
  async function handleStopImpersonating() {
    "use server";
    const { stopImpersonating } = await import("@/lib/actions/admin");
    await stopImpersonating();
    const { redirect } = await import("next/navigation");
    redirect("/admin");
  }

  return (
    <nav className="h-11 w-full bg-surface-black text-white flex items-center justify-between px-6 z-50 select-none border-b border-ink-muted-80/50 text-[12px] font-normal tracking-[-0.12px] relative">
      {/* Left Alignment */}
      <div className="flex items-center space-x-6">
        <Link href="/" className="text-white hover:text-white/80 transition-colors font-medium">
          Home
        </Link>
        
        {/* Desktop Links (Hidden on mobile) */}
        <div className="hidden sm:flex items-center space-x-6">
          <Link 
            href="/chat" 
            className={`transition-colors duration-200 ${
              isAuthenticated 
                ? "text-white hover:text-white/80 font-medium" 
                : "text-ink-muted-48 hover:text-white/80"
            }`}
          >
            Chat Hub
          </Link>

          <div className="relative group flex items-center h-full py-2">
            <button className="text-white hover:text-white/80 transition-colors duration-200 font-medium flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0 text-[12px]">
              <span>More</span>
              <svg className="w-3 h-3 transition-transform duration-200 group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {/* Dropdown Menu */}
            <div className="absolute left-0 top-full mt-0 w-40 bg-surface-black border border-ink-muted-80/50 rounded-apple-sm shadow-lg py-1.5 hidden group-hover:block hover:block z-50">
              <Link 
                href="/fileaccess" 
                className={`block px-4 py-2 transition-colors ${
                  isAuthenticated 
                    ? "text-white hover:bg-white/10" 
                    : "text-ink-muted-48 hover:text-white hover:bg-white/5"
                }`}
              >
                File Access
              </Link>

              <Link 
                href="/help" 
                className="block px-4 py-2 text-white hover:bg-white/10 transition-colors"
              >
                Help Center
              </Link>

              {isElevated && (
                <Link 
                  href="/admin" 
                  className="block px-4 py-2 text-white hover:bg-white/10 transition-colors border-t border-ink-muted-80/30 mt-1 pt-2"
                >
                  Admin Panel
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Right Alignment (Hidden on mobile) */}
      <div className="hidden sm:flex items-center space-x-4 font-medium">
        {!isAuthenticated ? (
          <>
            <Link href="/auth/login" className="text-white hover:text-white/80 transition-colors">
              Login
            </Link>
            <Link href="/auth/register" className="text-white hover:text-white/80 transition-colors">
              Register
            </Link>
          </>
        ) : (
          <div className="flex items-center space-x-4">
            {user.isImpersonated && (
              <form action={handleStopImpersonating} className="inline-flex">
                <button
                  type="submit"
                  className="bg-white hover:bg-neutral-200 text-black border border-white text-[11px] font-bold uppercase tracking-wider rounded-apple-sm px-3 py-1 transition-all active:scale-[0.95] cursor-pointer"
                >
                  Return to HeadAdmin
                </button>
              </form>
            )}

            {/* Profile Link */}
            {username && (
              <Link 
                href={`/profile/${username}`} 
                className="text-white hover:text-white/80 transition-colors font-mono text-xs font-semibold mr-1.5"
                title="My Profile"
              >
                @{username}
              </Link>
            )}

            {/* Notifications Icon Link */}
            <Link 
              href="/notifications" 
              className="text-white hover:text-white/80 transition-colors relative flex items-center p-1.5"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-white text-[8px] font-bold w-3.5 h-3.5 rounded-full flex items-center justify-center border border-surface-black select-none">
                  {unreadNotificationsCount}
                </span>
              )}
            </Link>

            {/* Settings Icon Link */}
            <Link 
              href="/account/manage" 
              className="text-white hover:text-white/80 transition-colors flex items-center p-1.5 mr-2"
              title="Manage Account"
            >
              <Settings className="w-4 h-4" />
            </Link>

            <span className="text-ink-muted-48 text-[11px] font-mono mr-2">
              {user.email} {user.isImpersonated && "(Impersonating)"}
            </span>

            <form action={handleSignOut} className="inline-flex">
              <button
                type="submit"
                className="bg-red-950/20 border border-red-900/50 hover:bg-red-900/30 text-red-400 text-[11px] font-medium rounded-apple-sm px-3 py-1 transition-all active:scale-[0.95] cursor-pointer"
              >
                Logout
              </button>
            </form>
          </div>
        )}
      </div>

      {/* MOBILE NAV (CSS ONLY TRIGGER) */}
      <div className="sm:hidden flex items-center">
        {/* Hidden Checkbox */}
        <input type="checkbox" id="mobile-menu-checkbox" className="peer hidden" />

        {/* Hamburger Icon Trigger */}
        <label
          htmlFor="mobile-menu-checkbox"
          className="flex items-center p-1.5 text-white hover:text-white/80 cursor-pointer select-none z-50 peer-checked:hidden"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </label>

        {/* X Close Icon Trigger */}
        <label
          htmlFor="mobile-menu-checkbox"
          className="hidden peer-checked:flex items-center p-1.5 text-white hover:text-white/80 cursor-pointer select-none z-50"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </label>

        {/* Mobile Dropdown Overlay (peer sibling) */}
        <div className="hidden peer-checked:flex fixed top-11 left-0 w-full bg-black border-b border-ink-muted-80/50 p-6 flex-col space-y-5 z-50 shadow-lg">
          <Link
            href="/account/manage"
            className={`text-[13px] font-medium transition-colors ${
              isAuthenticated ? "text-white" : "text-ink-muted-48 hover:text-white"
            }`}
          >
            Manage Account
          </Link>

          <Link
            href="/fileaccess"
            className={`text-[13px] font-medium transition-colors ${
              isAuthenticated ? "text-white" : "text-ink-muted-48 hover:text-white"
            }`}
          >
            File Access
          </Link>

          <Link
            href="/chat"
            className={`text-[13px] font-medium transition-colors ${
              isAuthenticated ? "text-white" : "text-ink-muted-48 hover:text-white"
            }`}
          >
            Chat Hub
          </Link>

          <Link
            href="/notifications"
            className={`text-[13px] font-medium transition-colors flex items-center gap-2 ${
              isAuthenticated ? "text-white" : "text-ink-muted-48 hover:text-white"
            }`}
          >
            <span>Notifications</span>
            {unreadNotificationsCount > 0 && (
              <span className="bg-primary text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                {unreadNotificationsCount}
              </span>
            )}
          </Link>

          <Link
            href="/help"
            className="text-[13px] font-medium text-white transition-colors"
          >
            Help Center
          </Link>

          {isAuthenticated && username && (
            <Link
              href={`/profile/${username}`}
              className="text-[13px] font-medium text-white transition-colors"
            >
              My Profile
            </Link>
          )}

          {isElevated && (
            <Link
              href="/admin"
              className="text-[13px] font-medium text-white transition-colors"
            >
              Admin Panel
            </Link>
          )}

          <div className="border-t border-ink-muted-80/40 my-1 pt-4 flex flex-col space-y-4">
            {isAuthenticated ? (
              <>
                <div className="flex flex-col space-y-1">
                  <span className="text-[10px] text-ink-muted-48 uppercase tracking-wider font-mono">Logged in as</span>
                  <span className="text-xs text-white font-mono truncate">
                    {user?.email} {user?.isImpersonated && "(Impersonating)"}
                  </span>
                </div>

                {user?.isImpersonated && (
                  <form action={handleStopImpersonating} className="w-full">
                    <button
                      type="submit"
                      className="w-full bg-white hover:bg-neutral-200 text-black border border-white text-[11px] font-bold uppercase tracking-wider rounded-apple-sm py-2 transition-all cursor-pointer"
                    >
                      Return to HeadAdmin
                    </button>
                  </form>
                )}

                <form action={handleSignOut} className="w-full">
                  <button
                    type="submit"
                    className="w-full bg-red-950/20 border border-red-900/50 hover:bg-red-900/30 text-red-400 text-[11px] font-medium rounded-apple-sm py-2 transition-all cursor-pointer"
                  >
                    Logout
                  </button>
                </form>
              </>
            ) : (
              <div className="flex gap-4">
                <Link
                  href="/auth/login"
                  className="flex-1 text-center bg-white text-black text-[12px] font-semibold py-2 rounded-apple-sm transition-all"
                >
                  Login
                </Link>
                <Link
                  href="/auth/register"
                  className="flex-1 text-center border border-white text-white text-[12px] font-semibold py-2 rounded-apple-sm transition-all"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

