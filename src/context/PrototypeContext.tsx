"use client";

import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import {
  mockChildren,
  mockStaffBreaks,
  mockTaskAssignments,
  mealPlansByDate as seededMealPlans,
  kidDayDataByDate as seededKidDayData,
  presenceByDate as seededPresence,
} from "@/lib/mock";
import { putAttendance, putLogs, putPlan } from "@/lib/day/dayClient";
import {
  emptyDayPlan,
  emptyKidDayData,
  type AttendanceDetail,
  type AttendanceWrite,
  type DayBundle,
  type DayPlan,
  type KidDayData,
  type LunchItemState,
  type PresenceStatus,
} from "@/lib/day/types";
import {
  PROTOTYPE_TODAY,
  getSeededDateKeys,
  isFutureDate,
  isPastDate,
} from "@/lib/prototypeCalendar";

export type { KidDayData, LunchItemState };
export type DailyPresenceStatus = PresenceStatus;

const TODAY = PROTOTYPE_TODAY;

export interface DailyTaskAssignmentState {
  taskId: string;
  taskName: string;
  staffId: string;
  staffName: string;
  done: boolean;
}

export interface DailyBreakState {
  staffId: string;
  startTime: string;
  endTime: string;
}

interface PrototypeState {
  plannedLunchItems: string[];
  plannedZnüni: string;
  plannedZvieri: string;
  kidDayData: Record<string, KidDayData>;
  dailyPresence: Record<string, DailyPresenceStatus>;
}

interface PrototypeContextValue extends PrototypeState {
  persistence: "memory" | "database";
  prepareDatabase: () => void;
  confirmDatabase: () => void;
  disableDatabase: () => void;
  hydrateDay: (date: string, bundle: DayBundle) => void;
  getPlannedZnüni: (date?: string) => string;
  getPlannedZvieri: (date?: string) => string;
  getPlannedLunchItems: (date?: string) => string[];
  setPlannedLunchItems: (items: string[]) => void;
  addLunchItem: (date?: string) => void;
  removeLunchItem: (index: number, date?: string) => void;
  updateLunchItem: (index: number, value: string, date?: string) => void;
  setPlannedZnüni: (v: string, date?: string) => void;
  setPlannedZvieri: (v: string, date?: string) => void;
  copyPlanToAllKids: (date?: string) => void;
  setKidData: (childId: string, data: Partial<KidDayData>, date?: string) => void;
  getKidData: (childId: string, date?: string) => KidDayData;
  cycleLunchPortions: (childId: string, date?: string) => number;
  cycleLunchItemState: (childId: string, itemIndex: number, date?: string) => LunchItemState;
  getDailyPresenceStatus: (childId: string, date?: string) => DailyPresenceStatus;
  getAttendanceDetail: (childId: string, date?: string) => AttendanceDetail | null;
  setDailyPresenceStatus: (
    childId: string,
    status: DailyPresenceStatus,
    date?: string,
    detail?: Partial<AttendanceDetail>
  ) => void;
  isCountedForToday: (childId: string, date?: string) => boolean;
  getTaskAssignments: (date?: string) => DailyTaskAssignmentState[];
  getBreaks: (date?: string) => DailyBreakState[];
}

const PrototypeContext = createContext<PrototypeContextValue | null>(null);

function dateKey(date?: string) {
  return date ?? TODAY;
}

function emptyPresenceForDate(): Record<string, DailyPresenceStatus> {
  return Object.fromEntries(mockChildren.map((child) => [child.id, "expected" as const]));
}

function emptyAttendanceDetail(): AttendanceDetail {
  return {
    checkInTime: null,
    checkOutTime: null,
    absenceReason: null,
    parentInfo: null,
    pickedUpBy: null,
    staffId: null,
  };
}

function initialPresenceMap(): Record<string, Record<string, DailyPresenceStatus>> {
  const dates = getSeededDateKeys();
  return Object.fromEntries(
    dates.map((d) => [d, { ...emptyPresenceForDate(), ...(seededPresence[d] ?? {}) }])
  );
}

function mergeDetail(
  current: AttendanceDetail | undefined,
  detail: Partial<AttendanceDetail> | undefined
): AttendanceDetail {
  const base = current ?? emptyAttendanceDetail();
  if (!detail) return base;
  return {
    checkInTime: detail.checkInTime !== undefined ? detail.checkInTime : base.checkInTime,
    checkOutTime: detail.checkOutTime !== undefined ? detail.checkOutTime : base.checkOutTime,
    absenceReason: detail.absenceReason !== undefined ? detail.absenceReason : base.absenceReason,
    parentInfo: detail.parentInfo !== undefined ? detail.parentInfo : base.parentInfo,
    pickedUpBy: detail.pickedUpBy !== undefined ? detail.pickedUpBy : base.pickedUpBy,
    staffId: detail.staffId !== undefined ? detail.staffId : base.staffId,
  };
}

export function PrototypeProvider({ children }: { children: React.ReactNode }) {
  const dates = getSeededDateKeys();
  const serverModeRef = useRef(false);
  const dirtyDatesRef = useRef(new Set<string>());

  const [persistence, setPersistence] = useState<"memory" | "database">("memory");
  const [plannedLunchItemsByDate, setPlannedLunchItemsByDate] = useState<Record<string, string[]>>(
    () =>
      Object.fromEntries(dates.map((d) => [d, [...(seededMealPlans[d]?.lunchItems ?? [])]]))
  );
  const [plannedZnüniByDate, setPlannedZnüniByDate] = useState<Record<string, string>>(() =>
    Object.fromEntries(dates.map((d) => [d, seededMealPlans[d]?.znüni ?? ""]))
  );
  const [plannedZvieriByDate, setPlannedZvieriByDate] = useState<Record<string, string>>(() =>
    Object.fromEntries(dates.map((d) => [d, seededMealPlans[d]?.zvieri ?? ""]))
  );
  const [kidDayDataByDate, setKidDayDataByDate] = useState<
    Record<string, Record<string, KidDayData>>
  >(() =>
    Object.fromEntries(
      dates.map((d) => {
        const seeded = seededKidDayData[d] ?? {};
        return [
          d,
          Object.fromEntries(
            Object.entries(seeded).map(([childId, data]) => [
              childId,
              { ...emptyKidDayData(), ...data },
            ])
          ),
        ];
      })
    )
  );
  const [dailyPresenceByDate, setDailyPresenceByDate] = useState(initialPresenceMap);
  const [attendanceByDate, setAttendanceByDate] = useState<
    Record<string, Record<string, AttendanceDetail>>
  >({});

  const plannedLunchItems = plannedLunchItemsByDate[TODAY] ?? [];
  const plannedZnüni = plannedZnüniByDate[TODAY] ?? "";
  const plannedZvieri = plannedZvieriByDate[TODAY] ?? "";
  const kidDayData = kidDayDataByDate[TODAY] ?? {};
  const dailyPresence = dailyPresenceByDate[TODAY] ?? {};

  const prepareDatabase = useCallback(() => {
    serverModeRef.current = true;
  }, []);
  const confirmDatabase = useCallback(() => {
    serverModeRef.current = true;
    setPersistence("database");
  }, []);
  const disableDatabase = useCallback(() => {
    serverModeRef.current = false;
    setPersistence("memory");
  }, []);

  const persistAttendance = useCallback((date: string, write: AttendanceWrite) => {
    if (!serverModeRef.current) return;
    dirtyDatesRef.current.add(date);
    void putAttendance(date, write).catch((error) => {
      console.error("Attendance save failed", error);
    });
  }, []);

  const persistLogs = useCallback(
    (date: string, entries: { childId: string; patch: Partial<KidDayData> }[]) => {
      if (!serverModeRef.current || entries.length === 0) return;
      dirtyDatesRef.current.add(date);
      void putLogs(date, entries).catch((error) => {
        console.error("Day log save failed", error);
      });
    },
    []
  );

  const persistPlan = useCallback((date: string, plan: DayPlan) => {
    if (!serverModeRef.current) return;
    dirtyDatesRef.current.add(date);
    void putPlan(date, plan).catch((error) => {
      console.error("Meal plan save failed", error);
    });
  }, []);

  const hydrateDay = useCallback((date: string, bundle: DayBundle) => {
    if (dirtyDatesRef.current.has(date)) return;
    const presence = emptyPresenceForDate();
    const details: Record<string, AttendanceDetail> = {};
    for (const row of bundle.attendance) {
      presence[row.childId] = row.status;
      details[row.childId] = {
        checkInTime: row.checkInTime ?? null,
        checkOutTime: row.checkOutTime ?? null,
        absenceReason: row.absenceReason ?? null,
        parentInfo: row.parentInfo ?? null,
        pickedUpBy: row.pickedUpBy ?? null,
        staffId: row.staffId,
      };
    }
    const logs = Object.fromEntries(
      bundle.logs.map((log) => [
        log.childId,
        {
          ...emptyKidDayData(),
          znüni: log.znüni,
          lunchPortions: log.lunchPortions,
          lunchItemStates: log.lunchItemStates,
          schlaf: log.schlaf,
          activityMorning: log.activityMorning,
          activityAfternoon: log.activityAfternoon,
          zvieri: log.zvieri,
          infosForParents: log.infosForParents,
        },
      ])
    );
    setDailyPresenceByDate((prev) => ({ ...prev, [date]: presence }));
    setAttendanceByDate((prev) => ({ ...prev, [date]: details }));
    setKidDayDataByDate((prev) => ({ ...prev, [date]: logs }));
    setPlannedZnüniByDate((prev) => ({ ...prev, [date]: bundle.plan?.znüni ?? "" }));
    setPlannedZvieriByDate((prev) => ({ ...prev, [date]: bundle.plan?.zvieri ?? "" }));
    setPlannedLunchItemsByDate((prev) => ({
      ...prev,
      [date]: [...(bundle.plan?.lunchItems ?? emptyDayPlan().lunchItems)],
    }));
  }, []);

  const getPlannedZnüni = useCallback(
    (date?: string) => plannedZnüniByDate[dateKey(date)] ?? "",
    [plannedZnüniByDate]
  );
  const getPlannedZvieri = useCallback(
    (date?: string) => plannedZvieriByDate[dateKey(date)] ?? "",
    [plannedZvieriByDate]
  );
  const getPlannedLunchItems = useCallback(
    (date?: string) => plannedLunchItemsByDate[dateKey(date)] ?? [],
    [plannedLunchItemsByDate]
  );

  const setPlannedLunchItems = useCallback(
    (items: string[]) => {
      setPlannedLunchItemsByDate((prev) => ({ ...prev, [TODAY]: items }));
      persistPlan(TODAY, {
        znüni: plannedZnüniByDate[TODAY] ?? "",
        zvieri: plannedZvieriByDate[TODAY] ?? "",
        lunchItems: items,
      });
    },
    [persistPlan, plannedZnüniByDate, plannedZvieriByDate]
  );

  const addLunchItem = useCallback(
    (date?: string) => {
      const d = dateKey(date);
      const items = [...(plannedLunchItemsByDate[d] ?? []), ""];
      setPlannedLunchItemsByDate((prev) => ({ ...prev, [d]: items }));
      persistPlan(d, {
        znüni: plannedZnüniByDate[d] ?? "",
        zvieri: plannedZvieriByDate[d] ?? "",
        lunchItems: items,
      });
    },
    [persistPlan, plannedLunchItemsByDate, plannedZnüniByDate, plannedZvieriByDate]
  );

  const removeLunchItem = useCallback(
    (index: number, date?: string) => {
      const d = dateKey(date);
      const items = (plannedLunchItemsByDate[d] ?? []).filter((_, i) => i !== index);
      setPlannedLunchItemsByDate((prev) => ({ ...prev, [d]: items }));
      persistPlan(d, {
        znüni: plannedZnüniByDate[d] ?? "",
        zvieri: plannedZvieriByDate[d] ?? "",
        lunchItems: items,
      });
    },
    [persistPlan, plannedLunchItemsByDate, plannedZnüniByDate, plannedZvieriByDate]
  );

  const updateLunchItem = useCallback(
    (index: number, value: string, date?: string) => {
      const d = dateKey(date);
      const items = [...(plannedLunchItemsByDate[d] ?? [])];
      items[index] = value;
      setPlannedLunchItemsByDate((prev) => ({ ...prev, [d]: items }));
      persistPlan(d, {
        znüni: plannedZnüniByDate[d] ?? "",
        zvieri: plannedZvieriByDate[d] ?? "",
        lunchItems: items,
      });
    },
    [persistPlan, plannedLunchItemsByDate, plannedZnüniByDate, plannedZvieriByDate]
  );

  const setPlannedZnüni = useCallback(
    (v: string, date?: string) => {
      const d = dateKey(date);
      setPlannedZnüniByDate((prev) => ({ ...prev, [d]: v }));
      persistPlan(d, {
        znüni: v,
        zvieri: plannedZvieriByDate[d] ?? "",
        lunchItems: plannedLunchItemsByDate[d] ?? [],
      });
    },
    [persistPlan, plannedLunchItemsByDate, plannedZvieriByDate]
  );

  const setPlannedZvieri = useCallback(
    (v: string, date?: string) => {
      const d = dateKey(date);
      setPlannedZvieriByDate((prev) => ({ ...prev, [d]: v }));
      persistPlan(d, {
        znüni: plannedZnüniByDate[d] ?? "",
        zvieri: v,
        lunchItems: plannedLunchItemsByDate[d] ?? [],
      });
    },
    [persistPlan, plannedLunchItemsByDate, plannedZnüniByDate]
  );

  const copyPlanToAllKids = useCallback(
    (date?: string) => {
      const d = dateKey(date);
      const znüni = plannedZnüniByDate[d] ?? "";
      const zvieri = plannedZvieriByDate[d] ?? "";
      const lunchItems = plannedLunchItemsByDate[d] ?? [];
      const prev = kidDayDataByDate[d] ?? {};
      const entries = mockChildren.map((child) => {
        const current = prev[child.id] ?? emptyKidDayData();
        const patch: Partial<KidDayData> = {
          znüni: znüni || current.znüni,
          lunchPortions: current.lunchPortions ?? 0,
          lunchItemStates: lunchItems.map(() => "default" as LunchItemState),
          zvieri: zvieri || current.zvieri,
        };
        return { childId: child.id, patch, next: { ...current, ...patch } };
      });
      setKidDayDataByDate((prevByDate) => ({
        ...prevByDate,
        [d]: {
          ...(prevByDate[d] ?? {}),
          ...Object.fromEntries(entries.map((entry) => [entry.childId, entry.next])),
        },
      }));
      persistPlan(d, { znüni, zvieri, lunchItems });
      persistLogs(
        d,
        entries.map(({ childId, patch }) => ({ childId, patch }))
      );
    },
    [
      kidDayDataByDate,
      persistLogs,
      persistPlan,
      plannedLunchItemsByDate,
      plannedZnüniByDate,
      plannedZvieriByDate,
    ]
  );

  const setKidData = useCallback(
    (childId: string, data: Partial<KidDayData>, date?: string) => {
      const d = dateKey(date);
      setKidDayDataByDate((prevByDate) => {
        const prev = prevByDate[d] ?? {};
        return {
          ...prevByDate,
          [d]: {
            ...prev,
            [childId]: { ...emptyKidDayData(), ...prev[childId], ...data },
          },
        };
      });
      persistLogs(d, [{ childId, patch: data }]);
    },
    [persistLogs]
  );

  const getKidData = useCallback(
    (childId: string, date?: string): KidDayData => {
      const d = dateKey(date);
      const base = kidDayDataByDate[d]?.[childId] ?? emptyKidDayData();
      const lunchItems = plannedLunchItemsByDate[d] ?? [];
      const states = base.lunchItemStates ?? lunchItems.map(() => "default" as LunchItemState);
      return {
        ...base,
        lunchItemStates: lunchItems.map((_, i) => states[i] ?? "default"),
      };
    },
    [kidDayDataByDate, plannedLunchItemsByDate]
  );

  const cycleLunchPortions = useCallback(
    (childId: string, date?: string): number => {
      const d = dateKey(date);
      const current = kidDayDataByDate[d]?.[childId] ?? emptyKidDayData();
      const nextVal = ((current.lunchPortions ?? 0) + 1) % 4;
      setKidDayDataByDate((prevByDate) => {
        const prev = prevByDate[d] ?? {};
        const row = prev[childId] ?? emptyKidDayData();
        return {
          ...prevByDate,
          [d]: { ...prev, [childId]: { ...row, lunchPortions: nextVal } },
        };
      });
      persistLogs(d, [{ childId, patch: { lunchPortions: nextVal } }]);
      return nextVal;
    },
    [kidDayDataByDate, persistLogs]
  );

  const cycleLunchItemState = useCallback(
    (childId: string, itemIndex: number, date?: string): LunchItemState => {
      const d = dateKey(date);
      const order: LunchItemState[] = ["default", "exclude", "only"];
      const lunchItems = plannedLunchItemsByDate[d] ?? [];
      const current = kidDayDataByDate[d]?.[childId] ?? emptyKidDayData();
      const states = [...(current.lunchItemStates ?? lunchItems.map(() => "default" as const))];
      const idx = order.indexOf(states[itemIndex] ?? "default");
      const nextVal = order[(idx + 1) % 3];
      if (nextVal === "only") {
        for (let i = 0; i < lunchItems.length; i += 1) {
          states[i] = i === itemIndex ? "only" : "exclude";
        }
      } else if ((states[itemIndex] ?? "default") === "only" && nextVal === "default") {
        for (let i = 0; i < lunchItems.length; i += 1) {
          states[i] = "default";
        }
      } else {
        states[itemIndex] = nextVal;
      }
      setKidDayDataByDate((prevByDate) => {
        const prev = prevByDate[d] ?? {};
        const row = prev[childId] ?? emptyKidDayData();
        return {
          ...prevByDate,
          [d]: { ...prev, [childId]: { ...row, lunchItemStates: states } },
        };
      });
      persistLogs(d, [{ childId, patch: { lunchItemStates: states } }]);
      return nextVal;
    },
    [kidDayDataByDate, persistLogs, plannedLunchItemsByDate]
  );

  const getDailyPresenceStatus = useCallback(
    (childId: string, date?: string): DailyPresenceStatus =>
      (dailyPresenceByDate[dateKey(date)] ?? {})[childId] ?? "expected",
    [dailyPresenceByDate]
  );

  const getAttendanceDetail = useCallback(
    (childId: string, date?: string): AttendanceDetail | null =>
      attendanceByDate[dateKey(date)]?.[childId] ?? null,
    [attendanceByDate]
  );

  const setDailyPresenceStatus = useCallback(
    (
      childId: string,
      status: DailyPresenceStatus,
      date?: string,
      detail?: Partial<AttendanceDetail>
    ) => {
      const d = dateKey(date);
      const nextDetail = mergeDetail(attendanceByDate[d]?.[childId], detail);
      setDailyPresenceByDate((prevByDate) => ({
        ...prevByDate,
        [d]: { ...(prevByDate[d] ?? emptyPresenceForDate()), [childId]: status },
      }));
      setAttendanceByDate((prev) => ({
        ...prev,
        [d]: { ...(prev[d] ?? {}), [childId]: nextDetail },
      }));
      persistAttendance(d, {
        childId,
        status,
        checkInTime: nextDetail.checkInTime,
        checkOutTime: nextDetail.checkOutTime,
        absenceReason: nextDetail.absenceReason,
        parentInfo: nextDetail.parentInfo,
        pickedUpBy: nextDetail.pickedUpBy,
      });
    },
    [attendanceByDate, persistAttendance]
  );

  const isCountedForToday = useCallback(
    (childId: string, date?: string) => {
      const status = (dailyPresenceByDate[dateKey(date)] ?? {})[childId] ?? "expected";
      return status === "expected" || status === "present" || status === "checked_out";
    },
    [dailyPresenceByDate]
  );

  const getTaskAssignments = useCallback((date?: string): DailyTaskAssignmentState[] => {
    const d = dateKey(date);
    if (isFutureDate(d)) return [];
    return mockTaskAssignments
      .filter((t) => t.date === d)
      .map((t) => ({
        taskId: t.taskId,
        taskName: t.taskName,
        staffId: t.staffId,
        staffName: t.staffName,
        done: isPastDate(d) || d === TODAY ? true : t.done,
      }));
  }, []);

  const getBreaks = useCallback((date?: string): DailyBreakState[] => {
    const d = dateKey(date);
    if (isFutureDate(d)) return [];
    return mockStaffBreaks
      .filter((b) => b.date === d)
      .map((b) => ({ staffId: b.staffId, startTime: b.startTime, endTime: b.endTime }));
  }, []);

  const value: PrototypeContextValue = {
    plannedLunchItems,
    plannedZnüni,
    plannedZvieri,
    kidDayData,
    dailyPresence,
    persistence,
    prepareDatabase,
    confirmDatabase,
    disableDatabase,
    hydrateDay,
    getPlannedZnüni,
    getPlannedZvieri,
    getPlannedLunchItems,
    setPlannedLunchItems,
    addLunchItem,
    removeLunchItem,
    updateLunchItem,
    setPlannedZnüni,
    setPlannedZvieri,
    copyPlanToAllKids,
    setKidData,
    getKidData,
    cycleLunchPortions,
    cycleLunchItemState,
    getDailyPresenceStatus,
    getAttendanceDetail,
    setDailyPresenceStatus,
    isCountedForToday,
    getTaskAssignments,
    getBreaks,
  };

  return <PrototypeContext.Provider value={value}>{children}</PrototypeContext.Provider>;
}

export function usePrototype() {
  const ctx = useContext(PrototypeContext);
  if (!ctx) throw new Error("usePrototype must be used within PrototypeProvider");
  return ctx;
}
