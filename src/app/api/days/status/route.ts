import { NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { KITA_TIME_ZONE } from "@/lib/day/constants";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      reachable: false,
      persistence: "memory",
      timeZone: KITA_TIME_ZONE,
    });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      configured: true,
      reachable: true,
      persistence: "database",
      timeZone: KITA_TIME_ZONE,
    });
  } catch {
    return NextResponse.json({
      configured: true,
      reachable: false,
      persistence: "memory",
      timeZone: KITA_TIME_ZONE,
    });
  }
}
