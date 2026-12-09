import { NextResponse } from "next/server";
import { saveAttendance } from "@/lib/day/dayStore";
import { withDayActor } from "@/lib/day/http";
import {
  assertClockTime,
  assertOptionalText,
  assertPresenceStatus,
} from "@/lib/day/validate";

export async function PUT(
  request: Request,
  context: { params: Promise<{ date: string }> }
) {
  const { date } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  return withDayActor(request, async (actor) => {
    if (!body || typeof body.childId !== "string" || body.childId.trim() === "") {
      return NextResponse.json({ error: "invalid_child" }, { status: 400 });
    }
    const saved = await saveAttendance(date, actor, {
      childId: body.childId,
      status: assertPresenceStatus(body.status),
      checkInTime: assertClockTime(body.checkInTime),
      checkOutTime: assertClockTime(body.checkOutTime),
      absenceReason: assertOptionalText(body.absenceReason, "absence_reason"),
      parentInfo: assertOptionalText(body.parentInfo, "parent_info"),
      pickedUpBy: assertOptionalText(body.pickedUpBy, "picked_up_by"),
    });
    return NextResponse.json({ configured: true, attendance: saved });
  });
}
