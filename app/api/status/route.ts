import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  let dbOperational = true;
  let responseTime = 0;

  try {
    const start = Date.now();
    await db.$queryRaw`SELECT 1`;
    responseTime = Date.now() - start;
  } catch (error) {
    console.error("Database connection check failed in API:", error);
    dbOperational = false;
  }

  return NextResponse.json({
    dbOperational,
    responseTime,
    timestamp: new Date().toISOString(),
  });
}
