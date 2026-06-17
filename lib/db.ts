import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { env } from "./env";
import bcrypt from "bcryptjs";

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

async function seedHeadAdmin(prisma: PrismaClient) {
  try {
    const headAdminEmail = env.HEADADMIN_EMAIL;
    const headAdminPassword = env.HEADADMIN_PASSWORD;

    if (!headAdminEmail || !headAdminPassword) {
      console.warn("[SEED] HeadAdmin credentials missing from environment. Skipping seed.");
      return;
    }

    const exists = await prisma.user.findUnique({
      where: { email: headAdminEmail },
    });

    if (!exists) {
      console.log(`[SEED] Seeding headadmin account: ${headAdminEmail}`);
      const passwordHash = await bcrypt.hash(headAdminPassword, 10);
      const defaultUsername = headAdminEmail.split("@")[0].replace(/[^a-zA-Z0-9_\.]/g, "_");
      
      await prisma.user.create({
        data: {
          email: headAdminEmail,
          username: defaultUsername,
          passwordHash,
          role: "HEADADMIN",
          emailVerified: new Date(),
          fileStorageLimit: 102400, // 100 GB in MB
          name: "HeadAdmin",
        },
      });
      console.log("[SEED] HeadAdmin account seeded successfully.");
    }
  } catch (error) {
    console.error("[SEED] Error seeding HeadAdmin account:", error);
  }
}

const getPrismaClient = () => {
  const adapter = new PrismaBetterSqlite3({
    url: env.DATABASE_URL,
  });
  const client = new PrismaClient({ adapter });
  // Async bootstrap seeding hook
  seedHeadAdmin(client);
  return client;
};

export const db = globalThis.prisma || getPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.prisma = db;
}
