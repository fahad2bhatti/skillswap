import "dotenv/config";

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

const isProd = process.env.NODE_ENV === "production";

export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL", "postgres://postgres:postgres@localhost:5432/skillswap"),
  dbSsl: process.env.DB_SSL === "true",
  dbSync: process.env.DB_SYNC !== "false",
  jwtSecret: isProd ? required("JWT_SECRET") : required("JWT_SECRET", "dev-only-secret"),
  clientOrigins: (process.env.CLIENT_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  groqApiKey: process.env.GROQ_API_KEY ?? "",
  groqModel: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
  isProd,
};

if (isProd && config.jwtSecret === "change-me") {
  throw new Error("Set a real JWT_SECRET in production");
}
