import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { dayJson, requireViewer } from "@/lib/day/http";

export async function GET(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;

  const dbConfigured = isDatabaseConfigured();
  let dbOk = false;
  if (dbConfigured) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbOk = true;
    } catch {
      dbOk = false;
    }
  }

  return dayJson({
    ok: true,
    database: dbConfigured ? (dbOk ? "connected" : "error") : "not_configured",
    supabase: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ),
  });
}
