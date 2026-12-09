import { NextResponse } from "next/server";
import { savePlan } from "@/lib/day/dayStore";
import { withDayActor } from "@/lib/day/http";
import { assertDayPlan } from "@/lib/day/validate";

export async function PUT(
  request: Request,
  context: { params: Promise<{ date: string }> }
) {
  const { date } = await context.params;
  const body = await request.json().catch(() => null);
  return withDayActor(request, async (actor) => {
    const plan = assertDayPlan(body);
    const saved = await savePlan(date, actor, plan);
    return NextResponse.json({ configured: true, plan: saved });
  });
}
