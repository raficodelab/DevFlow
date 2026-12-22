import { randomBytes } from "node:crypto";
let loading;
async function init() {
  process.env.DATABASE_URL ||= process.env.POSTGRES_URL || "";
  if (!process.env.DATABASE_URL) throw new Error("PostgreSQL required");
  if (!process.env.JWT_SECRET) {
    const { prisma } = await import("./apps/api/src/config/prisma.js");
    await prisma.$executeRawUnsafe(
      "CREATE TABLE IF NOT EXISTS devflow_signing_key (id integer PRIMARY KEY CHECK(id=1), secret text NOT NULL)",
    );
    await prisma.$executeRaw`INSERT INTO devflow_signing_key(id,secret) VALUES(1,${randomBytes(48).toString("hex")}) ON CONFLICT DO NOTHING`;
    const [row] =
      await prisma.$queryRaw`SELECT secret FROM devflow_signing_key WHERE id=1`;
    process.env.JWT_SECRET = row.secret;
  }
  return (await import("./apps/api/src/app.js")).default;
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    const app = await (loading ||= init());
    return app(req, res);
  } catch (error) {
    loading = null;
    console.error("DevFlow startup failed", error.code || error.name);
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        success: false,
        message: "Database unavailable. Please try again later.",
      }),
    );
  }
}
