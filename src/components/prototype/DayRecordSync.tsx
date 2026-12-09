"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { usePrototype } from "@/context/PrototypeContext";
import { fetchDay, fetchDayStatus } from "@/lib/day/dayClient";
import { clampToCalendarWindow, PROTOTYPE_TODAY } from "@/lib/prototypeCalendar";

/** Loads the selected Kita day from Postgres when DATABASE_URL is configured. */
export function DayRecordSync() {
  const searchParams = useSearchParams();
  const date = clampToCalendarWindow(searchParams.get("date") ?? PROTOTYPE_TODAY);
  const { prepareDatabase, confirmDatabase, disableDatabase, hydrateDay } = usePrototype();

  useEffect(() => {
    let cancelled = false;
    prepareDatabase();
    void (async () => {
      try {
        const status = await fetchDayStatus();
        if (cancelled) return;
        if (status.persistence !== "database") {
          disableDatabase();
          return;
        }
        confirmDatabase();
        const day = await fetchDay(date);
        if (cancelled || !day) return;
        hydrateDay(date, day);
      } catch (error) {
        console.error("Day load failed", error);
        if (!cancelled) disableDatabase();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [date, confirmDatabase, disableDatabase, hydrateDay, prepareDatabase]);

  return null;
}
