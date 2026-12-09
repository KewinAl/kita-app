import { NextResponse } from "next/server";
import { requireIdentity } from "../../../cursor/identity";
import { isDatabaseConfigured } from "@/lib/db/prisma";
import { resolveActor } from "./actor";
import { DayStoreError } from "./errors";
import type { DayActor } from "./types";

const PRIVATE = { "cache-control": "private, no-store" };

export function dayJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: PRIVATE });
}

/** Signed-in person only. API keys are refused; this slice is the staff UI. */
export async function requireViewer(request: Request): Promise<Response | null> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return dayJson({ error: "unauthenticated" }, 401);
  }
  return null;
}

export async function withDayActor(
  request: Request,
  run: (actor: DayActor) => Promise<NextResponse>
): Promise<NextResponse | Response> {
  const denied = await requireViewer(request);
  if (denied) return denied;

  if (!isDatabaseConfigured()) {
    return dayJson({ configured: false, persistence: "memory" }, 503);
  }
  try {
    const actor = await resolveActor(true);
    const response = await run(actor);
    response.headers.set("cache-control", "private, no-store");
    return response;
  } catch (error) {
    if (error instanceof DayStoreError) {
      return dayJson({ error: error.message }, error.status);
    }
    const message = error instanceof Error ? error.message : "day_store_error";
    return dayJson({ error: message }, 500);
  }
}
