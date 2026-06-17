import "next-auth";
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    id?: string;
    role?: string;
    fileStorageLimit?: number;
    fileStorageUsed?: number;
  }
  
  interface Session {
    user: {
      id: string;
      role: string;
      fileStorageLimit: number;
      fileStorageUsed: number;
      isImpersonated?: boolean;
      originalId?: string;
    } & DefaultSession["user"]
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
    fileStorageLimit?: number;
    fileStorageUsed?: number;
    isImpersonated?: boolean;
    originalId?: string;
  }
}
