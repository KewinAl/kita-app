-- CreateEnum
CREATE TYPE "AppRole" AS ENUM ('technical_support', 'org_admin', 'kita_lead', 'general_staff', 'parent');

-- CreateEnum
CREATE TYPE "DaySchedule" AS ENUM ('full', 'morning', 'morning_lunch', 'afternoon', 'lunch_afternoon');

-- CreateEnum
CREATE TYPE "StaffRole" AS ENUM ('KL', 'GL', 'Miterzieher', 'Lernende', 'Praktikant');

-- CreateEnum
CREATE TYPE "DayLogType" AS ENUM ('meal', 'nap', 'activity', 'incident', 'photo', 'note');

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitaLocation" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "KitaLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitaGroup" (
    "id" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "KitaGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Child" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "dateOfBirth" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "daySchedule" "DaySchedule",
    "daysPresent" JSONB,
    "absentDates" JSONB,
    "extraPresence" JSONB,

    CONSTRAINT "Child_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChildProfile" (
    "childId" TEXT NOT NULL,
    "allergies" TEXT,
    "medicalInfo" TEXT,
    "emergencyContacts" JSONB,
    "parentName" TEXT,
    "emergencyNumber" TEXT,
    "sleepRoutine" TEXT,

    CONSTRAINT "ChildProfile_pkey" PRIMARY KEY ("childId")
);

-- CreateTable
CREATE TABLE "Staff" (
    "id" TEXT NOT NULL,
    "userId" UUID,
    "locationId" TEXT NOT NULL,
    "primaryGroupId" TEXT,
    "name" TEXT NOT NULL,
    "role" "StaffRole" NOT NULL,

    CONSTRAINT "Staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Profile" (
    "id" UUID NOT NULL,
    "email" TEXT,
    "role" "AppRole" NOT NULL DEFAULT 'general_staff',
    "organizationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParentChildLink" (
    "id" TEXT NOT NULL,
    "profileId" UUID NOT NULL,
    "childId" TEXT NOT NULL,

    CONSTRAINT "ParentChildLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceRecord" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "checkInTime" TEXT,
    "checkOutTime" TEXT,
    "pickedUpBy" TEXT,
    "absenceReason" TEXT,
    "parentInfo" TEXT,
    "status" TEXT,
    "staffId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DayLogEntry" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "staffId" TEXT,
    "date" TEXT NOT NULL,
    "type" "DayLogType" NOT NULL,
    "slot" TEXT NOT NULL,
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DayLogEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogPhoto" (
    "id" TEXT NOT NULL,
    "dayLogEntryId" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GroupDayPlan" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "znuni" TEXT NOT NULL DEFAULT '',
    "zvieri" TEXT NOT NULL DEFAULT '',
    "lunchItems" JSONB NOT NULL,
    "staffId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GroupDayPlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE INDEX "KitaLocation_organizationId_idx" ON "KitaLocation"("organizationId");

-- CreateIndex
CREATE INDEX "KitaGroup_locationId_idx" ON "KitaGroup"("locationId");

-- CreateIndex
CREATE INDEX "Child_groupId_idx" ON "Child"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "Staff_userId_key" ON "Staff"("userId");

-- CreateIndex
CREATE INDEX "Staff_locationId_idx" ON "Staff"("locationId");

-- CreateIndex
CREATE INDEX "Profile_organizationId_idx" ON "Profile"("organizationId");

-- CreateIndex
CREATE INDEX "ParentChildLink_childId_idx" ON "ParentChildLink"("childId");

-- CreateIndex
CREATE UNIQUE INDEX "ParentChildLink_profileId_childId_key" ON "ParentChildLink"("profileId", "childId");

-- CreateIndex
CREATE INDEX "AttendanceRecord_date_idx" ON "AttendanceRecord"("date");

-- CreateIndex
CREATE INDEX "AttendanceRecord_staffId_idx" ON "AttendanceRecord"("staffId");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceRecord_childId_date_key" ON "AttendanceRecord"("childId", "date");

-- CreateIndex
CREATE INDEX "DayLogEntry_date_idx" ON "DayLogEntry"("date");

-- CreateIndex
CREATE INDEX "DayLogEntry_staffId_idx" ON "DayLogEntry"("staffId");

-- CreateIndex
CREATE UNIQUE INDEX "DayLogEntry_childId_date_slot_key" ON "DayLogEntry"("childId", "date", "slot");

-- CreateIndex
CREATE UNIQUE INDEX "LogPhoto_dayLogEntryId_key" ON "LogPhoto"("dayLogEntryId");

-- CreateIndex
CREATE INDEX "GroupDayPlan_staffId_idx" ON "GroupDayPlan"("staffId");

-- CreateIndex
CREATE UNIQUE INDEX "GroupDayPlan_organizationId_date_key" ON "GroupDayPlan"("organizationId", "date");

-- AddForeignKey
ALTER TABLE "KitaLocation" ADD CONSTRAINT "KitaLocation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitaGroup" ADD CONSTRAINT "KitaGroup_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "KitaLocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Child" ADD CONSTRAINT "Child_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "KitaGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChildProfile" ADD CONSTRAINT "ChildProfile_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Staff" ADD CONSTRAINT "Staff_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "KitaLocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParentChildLink" ADD CONSTRAINT "ParentChildLink_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParentChildLink" ADD CONSTRAINT "ParentChildLink_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DayLogEntry" ADD CONSTRAINT "DayLogEntry_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DayLogEntry" ADD CONSTRAINT "DayLogEntry_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogPhoto" ADD CONSTRAINT "LogPhoto_dayLogEntryId_fkey" FOREIGN KEY ("dayLogEntryId") REFERENCES "DayLogEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupDayPlan" ADD CONSTRAINT "GroupDayPlan_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupDayPlan" ADD CONSTRAINT "GroupDayPlan_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Row level security for Supabase Auth (authenticated role).
-- The table owner and the Prisma connection bypass RLS. Policies apply when a
-- signed-in user hits PostgREST with the anon/authenticated key.
-- Plain Postgres (local CI without the stub, and the published app database)
-- has no auth.uid(); skip the policies there so migrate deploy still succeeds.
-- Supabase, and CI after scripts/ensure-auth-stub.ts, install them.
-- Do not run the auth stub on Supabase.

DO $rls$
BEGIN
  IF to_regprocedure('auth.uid()') IS NULL
     OR NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    RAISE NOTICE 'auth.uid() or role authenticated is missing; skipping row level security policies';
    RETURN;
  END IF;

  EXECUTE 'ALTER TABLE "Organization" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "KitaLocation" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "KitaGroup" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "Child" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "ChildProfile" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "Staff" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "Profile" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "ParentChildLink" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "AttendanceRecord" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "DayLogEntry" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "LogPhoto" ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE "GroupDayPlan" ENABLE ROW LEVEL SECURITY';

  EXECUTE $sql$
    CREATE OR REPLACE FUNCTION public.current_organization_id()
    RETURNS text
    LANGUAGE sql
    STABLE
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
      SELECT p."organizationId" FROM public."Profile" p WHERE p.id = auth.uid()
    $fn$
  $sql$;

  EXECUTE $sql$
    CREATE OR REPLACE FUNCTION public.group_in_current_org(group_id text)
    RETURNS boolean
    LANGUAGE sql
    STABLE
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
      SELECT EXISTS (
        SELECT 1
        FROM public."KitaGroup" g
        JOIN public."KitaLocation" l ON l.id = g."locationId"
        WHERE g.id = group_id
          AND l."organizationId" = public.current_organization_id()
      )
    $fn$
  $sql$;

  EXECUTE $sql$
    CREATE OR REPLACE FUNCTION public.child_in_current_org(child_id text)
    RETURNS boolean
    LANGUAGE sql
    STABLE
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
      SELECT EXISTS (
        SELECT 1 FROM public."Child" c
        WHERE c.id = child_id AND public.group_in_current_org(c."groupId")
      )
    $fn$
  $sql$;

  EXECUTE $sql$
    CREATE OR REPLACE FUNCTION public.location_in_current_org(location_id text)
    RETURNS boolean
    LANGUAGE sql
    STABLE
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
      SELECT EXISTS (
        SELECT 1 FROM public."KitaLocation" l
        WHERE l.id = location_id AND l."organizationId" = public.current_organization_id()
      )
    $fn$
  $sql$;

  EXECUTE $sql$
    CREATE OR REPLACE FUNCTION public.day_log_in_current_org(entry_id text)
    RETURNS boolean
    LANGUAGE sql
    STABLE
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
      SELECT EXISTS (
        SELECT 1 FROM public."DayLogEntry" e
        WHERE e.id = entry_id AND public.child_in_current_org(e."childId")
      )
    $fn$
  $sql$;

  EXECUTE 'REVOKE ALL ON FUNCTION public.current_organization_id() FROM PUBLIC';
  EXECUTE 'REVOKE ALL ON FUNCTION public.group_in_current_org(text) FROM PUBLIC';
  EXECUTE 'REVOKE ALL ON FUNCTION public.child_in_current_org(text) FROM PUBLIC';
  EXECUTE 'REVOKE ALL ON FUNCTION public.location_in_current_org(text) FROM PUBLIC';
  EXECUTE 'REVOKE ALL ON FUNCTION public.day_log_in_current_org(text) FROM PUBLIC';

  EXECUTE 'DROP POLICY IF EXISTS organization_org ON public."Organization"';
  EXECUTE 'CREATE POLICY organization_org ON public."Organization" FOR ALL TO authenticated USING (id = public.current_organization_id()) WITH CHECK (id = public.current_organization_id())';
  EXECUTE 'DROP POLICY IF EXISTS location_org ON public."KitaLocation"';
  EXECUTE 'CREATE POLICY location_org ON public."KitaLocation" FOR ALL TO authenticated USING ("organizationId" = public.current_organization_id()) WITH CHECK ("organizationId" = public.current_organization_id())';
  EXECUTE 'DROP POLICY IF EXISTS group_org ON public."KitaGroup"';
  EXECUTE 'CREATE POLICY group_org ON public."KitaGroup" FOR ALL TO authenticated USING (public.location_in_current_org("locationId")) WITH CHECK (public.location_in_current_org("locationId"))';
  EXECUTE 'DROP POLICY IF EXISTS child_org ON public."Child"';
  EXECUTE 'CREATE POLICY child_org ON public."Child" FOR ALL TO authenticated USING (public.group_in_current_org("groupId")) WITH CHECK (public.group_in_current_org("groupId"))';
  EXECUTE 'DROP POLICY IF EXISTS child_profile_org ON public."ChildProfile"';
  EXECUTE 'CREATE POLICY child_profile_org ON public."ChildProfile" FOR ALL TO authenticated USING (public.child_in_current_org("childId")) WITH CHECK (public.child_in_current_org("childId"))';
  EXECUTE 'DROP POLICY IF EXISTS staff_org ON public."Staff"';
  EXECUTE 'CREATE POLICY staff_org ON public."Staff" FOR ALL TO authenticated USING (public.location_in_current_org("locationId")) WITH CHECK (public.location_in_current_org("locationId"))';
  EXECUTE 'DROP POLICY IF EXISTS profile_org ON public."Profile"';
  EXECUTE $sql$
    CREATE POLICY profile_org ON public."Profile"
      FOR ALL TO authenticated
      USING (id = auth.uid() OR "organizationId" = public.current_organization_id())
      WITH CHECK (
        id = auth.uid()
        AND ("organizationId" IS NULL OR "organizationId" = public.current_organization_id())
      )
  $sql$;
  EXECUTE 'DROP POLICY IF EXISTS parent_link_org ON public."ParentChildLink"';
  EXECUTE $sql$
    CREATE POLICY parent_link_org ON public."ParentChildLink"
      FOR ALL TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public."Profile" p
          WHERE p.id = "profileId" AND p."organizationId" = public.current_organization_id()
        )
        AND public.child_in_current_org("childId")
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public."Profile" p
          WHERE p.id = "profileId" AND p."organizationId" = public.current_organization_id()
        )
        AND public.child_in_current_org("childId")
      )
  $sql$;
  EXECUTE 'DROP POLICY IF EXISTS attendance_org ON public."AttendanceRecord"';
  EXECUTE 'CREATE POLICY attendance_org ON public."AttendanceRecord" FOR ALL TO authenticated USING (public.child_in_current_org("childId")) WITH CHECK (public.child_in_current_org("childId"))';
  EXECUTE 'DROP POLICY IF EXISTS day_log_org ON public."DayLogEntry"';
  EXECUTE 'CREATE POLICY day_log_org ON public."DayLogEntry" FOR ALL TO authenticated USING (public.child_in_current_org("childId")) WITH CHECK (public.child_in_current_org("childId"))';
  EXECUTE 'DROP POLICY IF EXISTS log_photo_org ON public."LogPhoto"';
  EXECUTE 'CREATE POLICY log_photo_org ON public."LogPhoto" FOR ALL TO authenticated USING (public.day_log_in_current_org("dayLogEntryId")) WITH CHECK (public.day_log_in_current_org("dayLogEntryId"))';
  EXECUTE 'DROP POLICY IF EXISTS group_day_plan_org ON public."GroupDayPlan"';
  EXECUTE 'CREATE POLICY group_day_plan_org ON public."GroupDayPlan" FOR ALL TO authenticated USING ("organizationId" = public.current_organization_id()) WITH CHECK ("organizationId" = public.current_organization_id())';

  EXECUTE 'GRANT USAGE ON SCHEMA public TO authenticated';
  EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.current_organization_id() TO authenticated';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.group_in_current_org(text) TO authenticated';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.child_in_current_org(text) TO authenticated';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.location_in_current_org(text) TO authenticated';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.day_log_in_current_org(text) TO authenticated';

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon';
  END IF;
END
$rls$;
