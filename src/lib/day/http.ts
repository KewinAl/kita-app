import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db/prisma";
import { resolveActor } from "./actor";
import { DayStoreError } from "./errors";
import type { DayActor } from "./types";

export async function withDayActor(
  run: (actor: DayActor) => Promise<NextResponse>
): Promise<NextResponse> {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { configured: false, persistence: "memory" },
      { status: 503 }
    );
  }
  try {
    const actor = await resolveActor();
    return await run(actor);
  } catch (error) {
    if (error instanceof DayStoreError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message = error instanceof Error ? error.message : "day_store_error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
