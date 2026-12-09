import { NextResponse } from "next/server";
import { saveLogs } from "@/lib/day/dayStore";
import { DayStoreError } from "@/lib/day/errors";
import { withDayActor } from "@/lib/day/http";
import { assertKidDayPatch } from "@/lib/day/validate";

export async function PUT(
  request: Request,
  context: { params: Promise<{ date: string }> }
) {
  const { date } = await context.params;
  const body = (await request.json().catch(() => null)) as { entries?: unknown } | null;
  return withDayActor(request, async (actor) => {
    if (!body || !Array.isArray(body.entries)) {
      return NextResponse.json({ error: "invalid_log" }, { status: 400 });
    }
    const entries = body.entries.map((entry) => {
      if (!entry || typeof entry !== "object") {
        throw new DayStoreError("invalid_log", 400);
      }
      const raw = entry as { childId?: unknown; patch?: unknown };
      if (typeof raw.childId !== "string" || raw.childId.trim() === "") {
        throw new DayStoreError("invalid_child", 400);
      }
      return { childId: raw.childId, patch: assertKidDayPatch(raw.patch) };
    });
    await saveLogs(date, actor, entries);
    return NextResponse.json({ configured: true, saved: entries.length });
  });
}
