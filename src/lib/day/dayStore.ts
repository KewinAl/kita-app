import { Prisma, type DayLogType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { KITA_TIME_ZONE } from "./constants";
import { DayStoreError } from "./errors";
import {
  emptyDayPlan,
  emptyKidDayData,
  type AttendanceRow,
  type AttendanceWrite,
  type ChildDayLog,
  type DayActor,
  type DayBundle,
  type DayPlan,
  type KidDayData,
  type LunchItemState,
} from "./types";
import { assertKitaDate, assertPresenceStatus } from "./validate";

type SlotWrite = {
  slot: string;
  type: DayLogType;
  data: Prisma.InputJsonValue;
};

function asRecord(value: Prisma.JsonValue | null | undefined): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

function textOf(value: Prisma.JsonValue | null | undefined): string {
  const text = asRecord(value).text;
  return typeof text === "string" ? text : "";
}

function isLunchState(value: unknown): value is LunchItemState {
  return value === "default" || value === "exclude" || value === "only";
}

export function slotsToKidDayData(
  entries: { slot: string; data: Prisma.JsonValue | null }[]
): KidDayData {
  const day = emptyKidDayData();
  for (const entry of entries) {
    if (entry.slot === "znuni") day.znüni = textOf(entry.data);
    if (entry.slot === "zvieri") day.zvieri = textOf(entry.data);
    if (entry.slot === "nap") day.schlaf = textOf(entry.data);
    if (entry.slot === "activity_morning") day.activityMorning = textOf(entry.data);
    if (entry.slot === "activity_afternoon") day.activityAfternoon = textOf(entry.data);
    if (entry.slot === "note") day.infosForParents = textOf(entry.data);
    if (entry.slot === "lunch") {
      const payload = asRecord(entry.data);
      const portions = payload.portions;
      day.lunchPortions =
        typeof portions === "number" && Number.isInteger(portions) && portions >= 0 && portions <= 3
          ? portions
          : 0;
      day.lunchItemStates = Array.isArray(payload.itemStates)
        ? payload.itemStates.filter(isLunchState)
        : [];
    }
  }
  return day;
}

function textSlot(slot: string, type: DayLogType, text: string): SlotWrite {
  return { slot, type, data: { text } };
}

function patchToSlots(patch: Partial<KidDayData>, existingLunch: KidDayData): SlotWrite[] {
  const slots: SlotWrite[] = [];
  if (patch.znüni !== undefined) slots.push(textSlot("znuni", "meal", patch.znüni));
  if (patch.zvieri !== undefined) slots.push(textSlot("zvieri", "meal", patch.zvieri));
  if (patch.schlaf !== undefined) slots.push(textSlot("nap", "nap", patch.schlaf));
  if (patch.activityMorning !== undefined) {
    slots.push(textSlot("activity_morning", "activity", patch.activityMorning));
  }
  if (patch.activityAfternoon !== undefined) {
    slots.push(textSlot("activity_afternoon", "activity", patch.activityAfternoon));
  }
  if (patch.infosForParents !== undefined) slots.push(textSlot("note", "note", patch.infosForParents));
  if (patch.lunchPortions !== undefined || patch.lunchItemStates !== undefined) {
    slots.push({
      slot: "lunch",
      type: "meal",
      data: {
        portions: patch.lunchPortions ?? existingLunch.lunchPortions,
        itemStates: patch.lunchItemStates ?? existingLunch.lunchItemStates,
      },
    });
  }
  return slots;
}

async function assertChildrenInOrg(childIds: string[], organizationId: string) {
  const unique = [...new Set(childIds)];
  if (unique.length === 0) return;
  const found = await prisma.child.findMany({
    where: { id: { in: unique }, group: { location: { organizationId } } },
    select: { id: true },
  });
  if (found.length !== unique.length) {
    throw new DayStoreError("child_not_in_organization", 404);
  }
}

function nullable(value: string | null | undefined, current: string | null): string | null {
  if (value === undefined) return current;
  return value;
}

export async function getDay(date: string, organizationId: string): Promise<DayBundle> {
  const day = assertKitaDate(date);
  const childScope = { group: { location: { organizationId } } };

  const [attendance, logs, plan] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: { date: day, child: childScope },
    }),
    prisma.dayLogEntry.findMany({
      where: { date: day, child: childScope },
      orderBy: { slot: "asc" },
    }),
    prisma.groupDayPlan.findUnique({
      where: { organizationId_date: { organizationId, date: day } },
    }),
  ]);

  const logsByChild = new Map<string, { slot: string; data: Prisma.JsonValue | null }[]>();
  for (const entry of logs) {
    const list = logsByChild.get(entry.childId) ?? [];
    list.push(entry);
    logsByChild.set(entry.childId, list);
  }

  const attendanceRows: AttendanceRow[] = attendance.map((row) => ({
    childId: row.childId,
    status: row.status ? assertPresenceStatus(row.status) : "expected",
    checkInTime: row.checkInTime,
    checkOutTime: row.checkOutTime,
    absenceReason: row.absenceReason,
    parentInfo: row.parentInfo,
    pickedUpBy: row.pickedUpBy,
    staffId: row.staffId,
  }));

  const childLogs: ChildDayLog[] = [...logsByChild.entries()].map(([childId, entries]) => ({
    childId,
    ...slotsToKidDayData(entries),
  }));

  const lunchItems = Array.isArray(plan?.lunchItems)
    ? plan.lunchItems.filter((item): item is string => typeof item === "string")
    : [];

  return {
    date: day,
    timeZone: KITA_TIME_ZONE,
    attendance: attendanceRows,
    logs: childLogs,
    plan: plan
      ? { znüni: plan.znuni, zvieri: plan.zvieri, lunchItems }
      : emptyDayPlan(),
  };
}

export async function saveAttendance(
  date: string,
  actor: Pick<DayActor, "staffId" | "organizationId">,
  write: AttendanceWrite
): Promise<AttendanceRow> {
  const day = assertKitaDate(date);
  const status = assertPresenceStatus(write.status);
  await assertChildrenInOrg([write.childId], actor.organizationId);

  const existing = await prisma.attendanceRecord.findUnique({
    where: { childId_date: { childId: write.childId, date: day } },
  });

  const data = {
    status,
    checkInTime: nullable(write.checkInTime, existing?.checkInTime ?? null),
    checkOutTime: nullable(write.checkOutTime, existing?.checkOutTime ?? null),
    absenceReason: nullable(write.absenceReason, existing?.absenceReason ?? null),
    parentInfo: nullable(write.parentInfo, existing?.parentInfo ?? null),
    pickedUpBy: nullable(write.pickedUpBy, existing?.pickedUpBy ?? null),
    staffId: actor.staffId,
  };

  const saved = await prisma.attendanceRecord.upsert({
    where: { childId_date: { childId: write.childId, date: day } },
    create: { childId: write.childId, date: day, ...data },
    update: data,
  });

  return {
    childId: saved.childId,
    status,
    checkInTime: saved.checkInTime,
    checkOutTime: saved.checkOutTime,
    absenceReason: saved.absenceReason,
    parentInfo: saved.parentInfo,
    pickedUpBy: saved.pickedUpBy,
    staffId: saved.staffId,
  };
}

export async function saveLogs(
  date: string,
  actor: Pick<DayActor, "staffId" | "organizationId">,
  entries: { childId: string; patch: Partial<KidDayData> }[]
): Promise<void> {
  const day = assertKitaDate(date);
  const meaningful = entries.filter((entry) => Object.keys(entry.patch).length > 0);
  await assertChildrenInOrg(
    meaningful.map((entry) => entry.childId),
    actor.organizationId
  );

  await prisma.$transaction(async (tx) => {
    for (const entry of meaningful) {
      const existingRows = await tx.dayLogEntry.findMany({
        where: { childId: entry.childId, date: day },
      });
      const existing = slotsToKidDayData(existingRows);
      const slots = patchToSlots(entry.patch, existing);
      for (const slot of slots) {
        await tx.dayLogEntry.upsert({
          where: { childId_date_slot: { childId: entry.childId, date: day, slot: slot.slot } },
          create: {
            childId: entry.childId,
            date: day,
            slot: slot.slot,
            type: slot.type,
            data: slot.data,
            staffId: actor.staffId,
          },
          update: { type: slot.type, data: slot.data, staffId: actor.staffId },
        });
      }
    }
  });
}

export async function savePlan(
  date: string,
  actor: Pick<DayActor, "staffId" | "organizationId">,
  plan: DayPlan
): Promise<DayPlan> {
  const day = assertKitaDate(date);
  const saved = await prisma.groupDayPlan.upsert({
    where: { organizationId_date: { organizationId: actor.organizationId, date: day } },
    create: {
      organizationId: actor.organizationId,
      date: day,
      znuni: plan.znüni,
      zvieri: plan.zvieri,
      lunchItems: plan.lunchItems,
      staffId: actor.staffId,
    },
    update: {
      znuni: plan.znüni,
      zvieri: plan.zvieri,
      lunchItems: plan.lunchItems,
      staffId: actor.staffId,
    },
  });
  return {
    znüni: saved.znuni,
    zvieri: saved.zvieri,
    lunchItems: plan.lunchItems,
  };
}
