import { prisma } from "@/lib/db/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DEMO_PROFILE_ID, DEMO_STAFF_ID } from "./constants";
import { DayStoreError } from "./errors";
import type { DayActor } from "./types";

function demoActorAllowed() {
  const flag = process.env.ALLOW_DEMO_ACTOR?.trim();
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV !== "production";
}

async function actorFromProfile(profileId: string): Promise<DayActor> {
  const profile = await prisma.profile.findUnique({ where: { id: profileId } });
  if (!profile?.organizationId) throw new DayStoreError("profile_missing", 403);
  const staff = await prisma.staff.findUnique({ where: { userId: profile.id } });
  if (!staff) throw new DayStoreError("staff_missing", 403);
  return {
    profileId: profile.id,
    organizationId: profile.organizationId,
    staffId: staff.id,
    staffName: staff.name,
  };
}

async function signedInUserId(): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

async function demoStaffActor(): Promise<DayActor> {
  const staff = await prisma.staff.findUnique({ where: { id: DEMO_STAFF_ID } });
  if (!staff?.userId) throw new DayStoreError("demo_actor_missing", 403);
  const profile = await prisma.profile.findUnique({ where: { id: staff.userId } });
  if (!profile?.organizationId) throw new DayStoreError("demo_actor_missing", 403);
  return {
    profileId: profile.id || DEMO_PROFILE_ID,
    organizationId: profile.organizationId,
    staffId: staff.id,
    staffName: staff.name,
  };
}

/**
 * Supabase user when one is signed in.
 * Otherwise the seeded staff member (Maria S.), for a verified viewer of the shared demo Kita.
 * Callers must already have checked the viewer. Production without that check is refused
 * unless ALLOW_DEMO_ACTOR=true.
 */
export async function resolveActor(viewerVerified = false): Promise<DayActor> {
  const userId = await signedInUserId();
  if (userId) return actorFromProfile(userId);
  if (!viewerVerified && !demoActorAllowed()) throw new DayStoreError("unauthenticated", 401);
  return demoStaffActor();
}
