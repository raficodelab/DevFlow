import { execFileSync } from "node:child_process";
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const run = (cwd, args, env) =>
  execFileSync("npm", args, {
    stdio: "inherit",
    cwd,
    env: { ...process.env, ...env },
  });
run("apps/api", ["run", "db:generate"], {
  DATABASE_URL: url || "postgresql://localhost/devflow",
});
run("apps/web", ["run", "build"], { VITE_API_URL: "/api" });
if (url && process.env.VERCEL_ENV !== "preview") {
  run("apps/api", ["exec", "--", "prisma", "migrate", "deploy"], {
    DATABASE_URL:
      process.env.DATABASE_URL_UNPOOLED ||
      process.env.POSTGRES_URL_NON_POOLING ||
      url,
  });
} else
  console.warn(
    "No production migration. API requires a configured PostgreSQL database.",
  );
