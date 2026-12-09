export const PRESENCE_STATUSES = [
  "expected",
  "present",
  "absent_today",
  "planned_absence",
  "checked_out",
] as const;

export type PresenceStatus = (typeof PRESENCE_STATUSES)[number];

export const LUNCH_ITEM_STATES = ["default", "exclude", "only"] as const;
export type LunchItemState = (typeof LUNCH_ITEM_STATES)[number];

/** Shape Ablauf and Abgeben already edit. Slot rows in DayLogEntry store the same fields. */
export interface KidDayData {
  znüni: string;
  lunchPortions: number;
  lunchItemStates: LunchItemState[];
  schlaf: string;
  activityMorning: string;
  activityAfternoon: string;
  zvieri: string;
  infosForParents: string;
}

export interface DayPlan {
  znüni: string;
  zvieri: string;
  lunchItems: string[];
}

export interface AttendanceWrite {
  childId: string;
  status: PresenceStatus;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  absenceReason?: string | null;
  parentInfo?: string | null;
  pickedUpBy?: string | null;
}

export interface AttendanceRow extends AttendanceWrite {
  staffId: string | null;
}

export type AttendanceDetail = Omit<AttendanceRow, "childId" | "status">;

export interface ChildDayLog extends KidDayData {
  childId: string;
}

export interface DayBundle {
  date: string;
  timeZone: string;
  attendance: AttendanceRow[];
  logs: ChildDayLog[];
  plan: DayPlan;
}

export interface DayActor {
  staffId: string;
  staffName: string;
  organizationId: string;
  profileId: string;
}

export function emptyKidDayData(): KidDayData {
  return {
    znüni: "",
    lunchPortions: 0,
    lunchItemStates: [],
    schlaf: "",
    activityMorning: "",
    activityAfternoon: "",
    zvieri: "",
    infosForParents: "",
  };
}

export function emptyDayPlan(): DayPlan {
  return { znüni: "", zvieri: "", lunchItems: [] };
}
