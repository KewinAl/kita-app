import { execSync } from "node:child_process";

const url = process.env.DATABASE_URL?.trim() ?? "";
if (url === "") {
  console.log("prepare-database: DATABASE_URL unset, skipping migrate and seed");
  process.exit(0);
}

const env = { ...process.env };
env.DIRECT_URL = env.DIRECT_URL?.trim() || env.DATABASE_URL_UNPOOLED?.trim() || url;

execSync("npx --no-install prisma migrate deploy", { stdio: "inherit", env });
execSync("npx --no-install tsx scripts/seed-if-empty.ts", { stdio: "inherit", env });
