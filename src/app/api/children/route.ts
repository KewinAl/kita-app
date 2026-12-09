import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { dayJson, requireViewer } from "@/lib/day/http";

/**
 * Returns children from Postgres when `DATABASE_URL` is set (after migrate deploy and seed).
 * The group roster in the prototype still uses `src/lib/mock`.
 * Check-in and day logs go through `/api/days/[date]` when the database is configured.
 */
export async function GET(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;

  if (!isDatabaseConfigured()) {
    return dayJson({
      configured: false,
      children: [] as unknown[],
      message: "DATABASE_URL not set — using in-app mock data.",
    });
  }

  try {
    const children = await prisma.child.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      include: { group: { select: { id: true, name: true } } },
    });
    return dayJson({ configured: true, children });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Database error";
    return dayJson({ configured: true, error: message, children: [] }, 503);
  }
}
