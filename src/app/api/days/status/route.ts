import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { KITA_TIME_ZONE } from "@/lib/day/constants";
import { dayJson, requireViewer } from "@/lib/day/http";

export async function GET(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;

  if (!isDatabaseConfigured()) {
    return dayJson({
      configured: false,
      reachable: false,
      persistence: "memory",
      timeZone: KITA_TIME_ZONE,
    });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return dayJson({
      configured: true,
      reachable: true,
      persistence: "database",
      timeZone: KITA_TIME_ZONE,
    });
  } catch {
    return dayJson({
      configured: true,
      reachable: false,
      persistence: "memory",
      timeZone: KITA_TIME_ZONE,
    });
  }
}
