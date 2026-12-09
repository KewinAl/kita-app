import { PrismaClient, StaffRole, DaySchedule, type DayLogType, type Prisma } from "@prisma/client";
import { DEMO_DAY, DEMO_ORG_ID, DEMO_PROFILE_ID, DEMO_STAFF_ID } from "../src/lib/day/constants";

const prisma = new PrismaClient();

async function main() {
  await prisma.organization.upsert({
    where: { id: "org1" },
    create: { id: "org1", name: "Demo Org", slug: "demo" },
    update: {},
  });

  await prisma.kitaLocation.upsert({
    where: { id: "loc1" },
    create: { id: "loc1", organizationId: "org1", name: "Kita Sonnenschein" },
    update: {},
  });

  const groups = [
    { id: "g1", name: "Schmetterlinge", sortOrder: 1 },
    { id: "g2", name: "Bären", sortOrder: 2 },
    { id: "g3", name: "Igel", sortOrder: 3 },
  ];
  for (const g of groups) {
    await prisma.kitaGroup.upsert({
      where: { id: g.id },
      create: { id: g.id, locationId: "loc1", name: g.name, sortOrder: g.sortOrder },
      update: { name: g.name, sortOrder: g.sortOrder },
    });
  }

  /** Mirrors src/lib/mock/children.ts as of opening day 2026-08-03. */
  const children: Array<{
    id: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    groupId: string;
    daySchedule: DaySchedule;
  }> = [
    { id: "c1", firstName: "Anna", lastName: "Müller", dateOfBirth: "2021-03-15", groupId: "g1", daySchedule: "full" },
    { id: "c2", firstName: "Ben", lastName: "Keller", dateOfBirth: "2021-07-22", groupId: "g1", daySchedule: "morning_lunch" },
    { id: "c3", firstName: "Clara", lastName: "Schmidt", dateOfBirth: "2022-01-08", groupId: "g1", daySchedule: "morning" },
    { id: "c4", firstName: "David", lastName: "Roth", dateOfBirth: "2021-11-30", groupId: "g1", daySchedule: "full" },
    { id: "c5", firstName: "Emma", lastName: "Fischer", dateOfBirth: "2024-01-15", groupId: "g1", daySchedule: "lunch_afternoon" },
    { id: "c11", firstName: "Lina", lastName: "Hoffmann", dateOfBirth: "2022-03-01", groupId: "g1", daySchedule: "full" },
    { id: "c12", firstName: "Max", lastName: "Koch", dateOfBirth: "2021-08-17", groupId: "g1", daySchedule: "lunch_afternoon" },
    { id: "c13", firstName: "Nora", lastName: "Richter", dateOfBirth: "2021-06-25", groupId: "g1", daySchedule: "morning_lunch" },
    { id: "c14", firstName: "Oscar", lastName: "Klein", dateOfBirth: "2022-01-12", groupId: "g1", daySchedule: "full" },
    { id: "c15", firstName: "Pia", lastName: "Steiner", dateOfBirth: "2022-06-10", groupId: "g1", daySchedule: "full" },
    { id: "c16", firstName: "Quinn", lastName: "Baumann", dateOfBirth: "2021-10-08", groupId: "g1", daySchedule: "morning_lunch" },
    { id: "c6", firstName: "Finn", lastName: "Weber", dateOfBirth: "2021-05-12", groupId: "g2", daySchedule: "full" },
    { id: "c7", firstName: "Greta", lastName: "Meyer", dateOfBirth: "2022-02-14", groupId: "g2", daySchedule: "morning_lunch" },
    { id: "c8", firstName: "Hugo", lastName: "Wagner", dateOfBirth: "2021-09-03", groupId: "g2", daySchedule: "afternoon" },
    { id: "c9", firstName: "Ida", lastName: "Becker", dateOfBirth: "2021-12-20", groupId: "g2", daySchedule: "full" },
    { id: "c10", firstName: "Jonas", lastName: "Schulz", dateOfBirth: "2021-04-05", groupId: "g2", daySchedule: "morning" },
    { id: "c17", firstName: "Ruben", lastName: "Graf", dateOfBirth: "2022-04-20", groupId: "g2", daySchedule: "full" },
    { id: "c18", firstName: "Sofia", lastName: "Brunner", dateOfBirth: "2021-02-28", groupId: "g2", daySchedule: "morning_lunch" },
    { id: "c19", firstName: "Theo", lastName: "Knecht", dateOfBirth: "2025-06-15", groupId: "g2", daySchedule: "full" },
    { id: "c20", firstName: "Uma", lastName: "Vogel", dateOfBirth: "2025-04-01", groupId: "g2", daySchedule: "morning_lunch" },
    { id: "c21", firstName: "Viktor", lastName: "Ammann", dateOfBirth: "2025-08-20", groupId: "g2", daySchedule: "full" },
    { id: "c22", firstName: "Willow", lastName: "Meier", dateOfBirth: "2025-03-12", groupId: "g3", daySchedule: "full" },
    { id: "c23", firstName: "Xaver", lastName: "Suter", dateOfBirth: "2025-05-05", groupId: "g3", daySchedule: "full" },
    { id: "c24", firstName: "Yara", lastName: "Frei", dateOfBirth: "2025-07-18", groupId: "g3", daySchedule: "morning_lunch" },
    { id: "c25", firstName: "Zoe", lastName: "Brun", dateOfBirth: "2025-09-02", groupId: "g3", daySchedule: "full" },
    { id: "c26", firstName: "Arthur", lastName: "Gross", dateOfBirth: "2025-10-22", groupId: "g3", daySchedule: "full" },
    { id: "c27", firstName: "Bianca", lastName: "Hofstetter", dateOfBirth: "2025-11-30", groupId: "g3", daySchedule: "morning_lunch" },
    { id: "c28", firstName: "Cedric", lastName: "Jenni", dateOfBirth: "2025-12-15", groupId: "g3", daySchedule: "full" },
    { id: "c29", firstName: "Daria", lastName: "Kaufmann", dateOfBirth: "2026-01-20", groupId: "g3", daySchedule: "full" },
    { id: "c30", firstName: "Elio", lastName: "Lang", dateOfBirth: "2026-02-10", groupId: "g3", daySchedule: "morning_lunch" },
  ];

  for (const c of children) {
    await prisma.child.upsert({
      where: { id: c.id },
      create: {
        id: c.id,
        firstName: c.firstName,
        lastName: c.lastName,
        dateOfBirth: c.dateOfBirth,
        groupId: c.groupId,
        daySchedule: c.daySchedule,
      },
      update: {
        firstName: c.firstName,
        lastName: c.lastName,
        dateOfBirth: c.dateOfBirth,
        groupId: c.groupId,
        daySchedule: c.daySchedule,
      },
    });
  }

  const staff: Array<{
    id: string;
    name: string;
    role: StaffRole;
    locationId: string;
    primaryGroupId?: string;
  }> = [
    { id: "s0", name: "Nina L.", role: "KL", locationId: "loc1" },
    { id: "s4", name: "Noah B.", role: "Miterzieher", locationId: "loc1" },
    { id: "s6", name: "Tim R.", role: "Praktikant", locationId: "loc1" },
    { id: "s12", name: "Lara F.", role: "Miterzieher", locationId: "loc1" },
    { id: "s1", name: "Maria S.", role: "GL", locationId: "loc1", primaryGroupId: "g1" },
    { id: "s13", name: "Elena W.", role: "Miterzieher", locationId: "loc1", primaryGroupId: "g1" },
    { id: "s5", name: "Lea P.", role: "Lernende", locationId: "loc1", primaryGroupId: "g1" },
    { id: "s2", name: "Thomas K.", role: "GL", locationId: "loc1", primaryGroupId: "g2" },
    { id: "s14", name: "Jonas H.", role: "Miterzieher", locationId: "loc1", primaryGroupId: "g2" },
    { id: "s8", name: "Milo A.", role: "Lernende", locationId: "loc1", primaryGroupId: "g2" },
    { id: "s3", name: "Lisa M.", role: "GL", locationId: "loc1", primaryGroupId: "g3" },
    { id: "s15", name: "Sophie R.", role: "Miterzieher", locationId: "loc1", primaryGroupId: "g3" },
    { id: "s16", name: "Marc D.", role: "Miterzieher", locationId: "loc1", primaryGroupId: "g3" },
    { id: "s11", name: "Nino C.", role: "Lernende", locationId: "loc1", primaryGroupId: "g3" },
  ];

  for (const s of staff) {
    await prisma.staff.upsert({
      where: { id: s.id },
      create: {
        id: s.id,
        name: s.name,
        role: s.role,
        locationId: s.locationId,
        primaryGroupId: s.primaryGroupId,
      },
      update: {
        name: s.name,
        role: s.role,
        locationId: s.locationId,
        primaryGroupId: s.primaryGroupId,
      },
    });
  }

  const profileId = demoProfileId();
  await prisma.profile.upsert({
    where: { id: profileId },
    create: {
      id: profileId,
      email: "maria.s@demo.kita",
      role: "general_staff",
      organizationId: DEMO_ORG_ID,
    },
    update: {
      email: "maria.s@demo.kita",
      role: "general_staff",
      organizationId: DEMO_ORG_ID,
    },
  });
  await prisma.staff.update({
    where: { id: DEMO_STAFF_ID },
    data: { userId: profileId },
  });

  await seedChildProfiles();
  await seedDemoDay(profileId);

  console.log("Seed completed: org, location, groups, children (30), staff (14).");
  console.log(`Demo login profile ${profileId} is linked to staff ${DEMO_STAFF_ID} (Maria S.).`);
  console.log(`Demo day ${DEMO_DAY}: c1 and c2 checked in, c3 absent, meal plan and day logs saved.`);
}

function demoProfileId() {
  const fromEnv = process.env.DEMO_AUTH_USER_ID?.trim();
  if (!fromEnv) return DEMO_PROFILE_ID;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(fromEnv)) {
    return fromEnv;
  }
  console.warn("DEMO_AUTH_USER_ID is not a UUID; using the built-in demo profile id.");
  return DEMO_PROFILE_ID;
}

async function seedChildProfiles() {
  const profiles: Prisma.ChildProfileUncheckedCreateInput[] = [
    {
      childId: "c1",
      allergies: "Keine bekannt",
      medicalInfo: null,
      parentName: "Maria Müller",
      emergencyNumber: "+41 79 111 22 33",
      sleepRoutine: "Mittagsschlaf ca. 13:00–15:00 Uhr, Schnuffeltuch.",
      emergencyContacts: {
        backupContactName: "Thomas Müller",
        backupContactPhone: "+41 79 222 33 44",
      },
    },
    {
      childId: "c2",
      allergies: "Erdnüsse",
      medicalInfo: "Notfallmedikation bei Betreuerin",
      parentName: "Sam Keller",
      emergencyNumber: "+41 78 333 44 55",
      sleepRoutine: null,
      emergencyContacts: { backupContactName: null, backupContactPhone: null },
    },
  ];
  for (const profile of profiles) {
    await prisma.childProfile.upsert({
      where: { childId: profile.childId },
      create: profile,
      update: profile,
    });
  }
}

async function seedDemoDay(staffUserId: string) {
  const staff = await prisma.staff.findUnique({ where: { userId: staffUserId } });
  const staffId = staff?.id ?? DEMO_STAFF_ID;
  const date = DEMO_DAY;

  await prisma.groupDayPlan.upsert({
    where: { organizationId_date: { organizationId: DEMO_ORG_ID, date } },
    create: {
      organizationId: DEMO_ORG_ID,
      date,
      znuni: "Obstteller, Vollkornbrot",
      zvieri: "Naturjoghurt, Apfelstücke",
      lunchItems: ["Spaghetti", "Tomatensauce", "Salat", "Gemüse"],
      staffId,
    },
    update: {
      znuni: "Obstteller, Vollkornbrot",
      zvieri: "Naturjoghurt, Apfelstücke",
      lunchItems: ["Spaghetti", "Tomatensauce", "Salat", "Gemüse"],
      staffId,
    },
  });

  const attendance: Prisma.AttendanceRecordUncheckedCreateInput[] = [
    {
      id: "att-demo-c1",
      childId: "c1",
      date,
      status: "present",
      checkInTime: "08:05",
      parentInfo: "Hat gut geschlafen",
      staffId,
    },
    {
      id: "att-demo-c2",
      childId: "c2",
      date,
      status: "present",
      checkInTime: "08:22",
      parentInfo: "Erdnuss-Notfallset im Rucksack",
      staffId,
    },
    {
      id: "att-demo-c3",
      childId: "c3",
      date,
      status: "absent_today",
      absenceReason: "Krank",
      staffId,
    },
  ];
  for (const row of attendance) {
    await prisma.attendanceRecord.upsert({
      where: { childId_date: { childId: row.childId, date } },
      create: row,
      update: {
        status: row.status,
        checkInTime: row.checkInTime ?? null,
        parentInfo: row.parentInfo ?? null,
        absenceReason: row.absenceReason ?? null,
        staffId,
      },
    });
  }

  const logs: { childId: string; slot: string; type: DayLogType; data: Prisma.InputJsonValue }[] = [
    { childId: "c1", slot: "znuni", type: "meal", data: { text: "Obstteller, Vollkornbrot" } },
    {
      childId: "c1",
      slot: "lunch",
      type: "meal",
      data: { portions: 2, itemStates: ["default", "default", "default", "default"] },
    },
    { childId: "c1", slot: "zvieri", type: "meal", data: { text: "Naturjoghurt, Apfelstücke" } },
    { childId: "c1", slot: "nap", type: "nap", data: { text: "13:05–14:40, ruhig" } },
    { childId: "c1", slot: "activity_morning", type: "activity", data: { text: "Kreise malen" } },
    { childId: "c1", slot: "activity_afternoon", type: "activity", data: { text: "Garten" } },
    { childId: "c1", slot: "note", type: "note", data: { text: "Hat gut geschlafen" } },
    { childId: "c2", slot: "znuni", type: "meal", data: { text: "Obstteller, Vollkornbrot" } },
    {
      childId: "c2",
      slot: "lunch",
      type: "meal",
      data: { portions: 1, itemStates: ["default", "exclude", "default", "default"] },
    },
    { childId: "c2", slot: "note", type: "note", data: { text: "Erdnuss-Notfallset im Rucksack" } },
  ];
  for (const log of logs) {
    await prisma.dayLogEntry.upsert({
      where: { childId_date_slot: { childId: log.childId, date, slot: log.slot } },
      create: { ...log, date, staffId },
      update: { type: log.type, data: log.data, staffId },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
