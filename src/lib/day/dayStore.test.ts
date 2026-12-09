import assert from "node:assert/strict";
import { after, test } from "node:test";
import { prisma } from "@/lib/db/prisma";
import { DEMO_ORG_ID, DEMO_STAFF_ID, KITA_TIME_ZONE } from "./constants";
import { getDay, saveAttendance, saveLogs, savePlan } from "./dayStore";
import { DayStoreError } from "./errors";

const date = "2099-01-05";
const actor = { staffId: DEMO_STAFF_ID, organizationId: DEMO_ORG_ID };
const hasDb = Boolean(process.env.DATABASE_URL?.trim() && process.env.DIRECT_URL?.trim());

test(
  "check-in and day log roundtrip",
  { skip: hasDb ? false : "DATABASE_URL and DIRECT_URL are not set" },
  async () => {
    await saveAttendance(date, actor, {
      childId: "c1",
      status: "present",
      checkInTime: "09:15",
      checkOutTime: null,
      parentInfo: "Müde angekommen",
      absenceReason: null,
    });
    await saveLogs(date, actor, [
      {
        childId: "c1",
        patch: {
          znüni: "Obstteller",
          lunchPortions: 2,
          lunchItemStates: ["default", "exclude"],
          infosForParents: "Alles in Ordnung",
        },
      },
    ]);
    await saveLogs(date, actor, [{ childId: "c1", patch: { lunchPortions: 3 } }]);
    await savePlan(date, actor, {
      znüni: "Obstteller",
      zvieri: "Joghurt",
      lunchItems: ["Spaghetti", "Salat"],
    });

    const day = await getDay(date, DEMO_ORG_ID);
    const attendance = day.attendance.find((row) => row.childId === "c1");
    assert.ok(attendance);
    assert.equal(attendance.status, "present");
    assert.equal(attendance.checkInTime, "09:15");
    assert.equal(attendance.parentInfo, "Müde angekommen");
    assert.equal(attendance.staffId, DEMO_STAFF_ID);
    assert.equal(day.timeZone, KITA_TIME_ZONE);

    const log = day.logs.find((row) => row.childId === "c1");
    assert.ok(log);
    assert.equal(log.znüni, "Obstteller");
    assert.equal(log.lunchPortions, 3);
    assert.deepEqual(log.lunchItemStates, ["default", "exclude"]);
    assert.equal(log.infosForParents, "Alles in Ordnung");
    assert.deepEqual(day.plan, {
      znüni: "Obstteller",
      zvieri: "Joghurt",
      lunchItems: ["Spaghetti", "Salat"],
    });

    await assert.rejects(
      () => saveAttendance(date, actor, { childId: "missing-child", status: "present" }),
      (error: unknown) => error instanceof DayStoreError && error.status === 404
    );

    const auth = await prisma.$queryRaw<{ ok: boolean }[]>`
      SELECT to_regprocedure('auth.uid()') IS NOT NULL AS ok
    `;
    if (auth[0]?.ok) {
      const policies = await prisma.$queryRaw<{ count: number }[]>`
        SELECT COUNT(*)::int AS count FROM pg_policies WHERE schemaname = 'public'
      `;
      assert.ok(Number(policies[0]?.count ?? 0) >= 12);
    }
  }
);

after(async () => {
  if (!hasDb) return;
  await prisma.dayLogEntry.deleteMany({ where: { date } });
  await prisma.attendanceRecord.deleteMany({ where: { date } });
  await prisma.groupDayPlan.deleteMany({ where: { date } });
  await prisma.$disconnect();
});
