import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  providers: [], // Configured in auth.ts
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.fileStorageLimit = user.fileStorageLimit;
        token.fileStorageUsed = user.fileStorageUsed;
      }
      
      // Update session JWT if trigger is update (e.g. from manage page)
      if (trigger === "update" && session) {
        if (session.name !== undefined) token.name = session.name;
        if (session.fileStorageUsed !== undefined) token.fileStorageUsed = session.fileStorageUsed;
      }
      
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.fileStorageLimit = token.fileStorageLimit as number;
        session.user.fileStorageUsed = token.fileStorageUsed as number;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/login",
  },
} satisfies NextAuthConfig;
