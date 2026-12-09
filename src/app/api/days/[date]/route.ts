import { NextResponse } from "next/server";
import { getDay } from "@/lib/day/dayStore";
import { withDayActor } from "@/lib/day/http";

export async function GET(
  request: Request,
  context: { params: Promise<{ date: string }> }
) {
  const { date } = await context.params;
  return withDayActor(request, async (actor) => {
    const day = await getDay(date, actor.organizationId);
    return NextResponse.json({
      configured: true,
      persistence: "database",
      actor: { staffId: actor.staffId, staffName: actor.staffName },
      ...day,
    });
  });
}
