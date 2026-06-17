import NextAuth from "next-auth";
import { authConfig } from "./lib/auth.config";

// Instantiate next-auth with Edge-safe configuration (no database or native binary dependencies)
const { auth } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
});

export const proxy = auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;

  // Paths that must be public for authentication flow to work
  const isAuthRoute = nextUrl.pathname.startsWith("/auth");
  const isApiAuthRoute = nextUrl.pathname.startsWith("/api/auth");
  const isRootRoute = nextUrl.pathname === "/";
  const isShareRoute = nextUrl.pathname.startsWith("/share");
  const isDownloadRoute = nextUrl.pathname === "/api/files/download";

  // Don't intercept API auth routes (needed for NextAuth internally)
  if (isApiAuthRoute) {
    return;
  }

  // Allow guest access to public share pages and download API (itself checks token rules)
  if (isShareRoute || isDownloadRoute) {
    return;
  }

  // Handle auth-related routes (login, register, forgot-password, verify)
  if (isAuthRoute) {
    // If logged in, redirect user to the dashboard
    if (isLoggedIn) {
      return Response.redirect(new URL("/account/manage", nextUrl));
    }
    return; // Allow guest access to /auth/*
  }

  // Absolute Gate: If not logged in and trying to access a restricted route, redirect with redirectURI query param
  if (!isLoggedIn && !isRootRoute) {
    const loginUrl = new URL("/auth/login", nextUrl);
    const redirectURI = nextUrl.pathname + nextUrl.search;
    loginUrl.searchParams.set("redirectURI", redirectURI);
    return Response.redirect(loginUrl);
  }

  // Allow authenticated users to pass
  return;
});

// Default export is also supported
export default proxy;

export const config = {
  // Matches all routes except static assets, media, images, and public file extensions
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
