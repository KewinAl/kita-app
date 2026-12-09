import { execSync } from "node:child_process";

const env = { ...process.env };
if (!env.DATABASE_URL?.trim()) {
  env.DATABASE_URL = "postgresql://localhost:5432/kita";
}
if (!env.DIRECT_URL?.trim()) {
  env.DIRECT_URL = env.DATABASE_URL_UNPOOLED?.trim() || env.DATABASE_URL;
}

execSync("npx --no-install prisma generate", { stdio: "inherit", env });
