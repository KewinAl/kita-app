import { PrismaClient } from "@prisma/client";
import { execSync } from "node:child_process";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.organization.count();
  if (existing > 0) {
    console.log("seed-if-empty: organisation already present, leaving day data alone");
    return;
  }
  execSync("npx --no-install tsx prisma/seed.ts", { stdio: "inherit", env: process.env });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
