/**
 * Local Postgres and CI have no Supabase auth schema.
 * Create a no-op auth.uid() plus the authenticated/anon roles so the staff-day
 * migration can install row level security policies.
 *
 * Do not run this against a Supabase project. It would replace the real auth.uid().
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe("CREATE SCHEMA IF NOT EXISTS auth");
  await prisma.$executeRawUnsafe(
    "CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULL::uuid $$"
  );
  await prisma.$executeRawUnsafe(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        CREATE ROLE authenticated NOLOGIN;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        CREATE ROLE anon NOLOGIN;
      END IF;
    END
    $$;
  `);
  console.log("Auth stub ready (auth.uid, authenticated, anon).");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
