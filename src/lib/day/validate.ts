import { DayStoreError } from "./errors";
import {
  LUNCH_ITEM_STATES,
  PRESENCE_STATUSES,
  type DayPlan,
  type KidDayData,
  type LunchItemState,
  type PresenceStatus,
} from "./types";

export function assertKitaDate(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new DayStoreError("invalid_date", 400);
  }
  const [year, month, day] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== (month ?? 1) - 1 ||
    utc.getUTCDate() !== day
  ) {
    throw new DayStoreError("invalid_date", 400);
  }
  return date;
}

export function assertClockTime(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new DayStoreError("invalid_time", 400);
  }
  return value;
}

export function assertPresenceStatus(value: unknown): PresenceStatus {
  if (typeof value !== "string" || !(PRESENCE_STATUSES as readonly string[]).includes(value)) {
    throw new DayStoreError("invalid_status", 400);
  }
  return value as PresenceStatus;
}

export function assertOptionalText(value: unknown, field: string): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") throw new DayStoreError(`invalid_${field}`, 400);
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function assertLunchState(value: unknown): LunchItemState {
  if (typeof value !== "string" || !(LUNCH_ITEM_STATES as readonly string[]).includes(value)) {
    throw new DayStoreError("invalid_lunch_item_state", 400);
  }
  return value as LunchItemState;
}

export function assertKidDayPatch(value: unknown): Partial<KidDayData> {
  if (!value || typeof value !== "object") throw new DayStoreError("invalid_log", 400);
  const raw = value as Record<string, unknown>;
  const patch: Partial<KidDayData> = {};
  const textFields = [
    "znüni",
    "schlaf",
    "activityMorning",
    "activityAfternoon",
    "zvieri",
    "infosForParents",
  ] as const;
  for (const field of textFields) {
    if (raw[field] !== undefined) {
      if (typeof raw[field] !== "string") throw new DayStoreError("invalid_log", 400);
      patch[field] = raw[field];
    }
  }
  if (raw.lunchPortions !== undefined) {
    if (
      typeof raw.lunchPortions !== "number" ||
      !Number.isInteger(raw.lunchPortions) ||
      raw.lunchPortions < 0 ||
      raw.lunchPortions > 3
    ) {
      throw new DayStoreError("invalid_lunch_portions", 400);
    }
    patch.lunchPortions = raw.lunchPortions;
  }
  if (raw.lunchItemStates !== undefined) {
    if (!Array.isArray(raw.lunchItemStates)) throw new DayStoreError("invalid_lunch_item_state", 400);
    patch.lunchItemStates = raw.lunchItemStates.map(assertLunchState);
  }
  return patch;
}

export function assertDayPlan(value: unknown): DayPlan {
  if (!value || typeof value !== "object") throw new DayStoreError("invalid_plan", 400);
  const raw = value as Record<string, unknown>;
  if (typeof raw.znüni !== "string" || typeof raw.zvieri !== "string" || !Array.isArray(raw.lunchItems)) {
    throw new DayStoreError("invalid_plan", 400);
  }
  if (!raw.lunchItems.every((item) => typeof item === "string")) {
    throw new DayStoreError("invalid_plan", 400);
  }
  return { znüni: raw.znüni, zvieri: raw.zvieri, lunchItems: raw.lunchItems };
}
