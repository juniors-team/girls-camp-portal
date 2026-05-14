import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const globalForPrisma = global as unknown as { prisma?: PrismaClient };

function buildPrisma(): PrismaClient {
  if (process.env.TURSO_DATABASE_URL) {
    const adapter = new PrismaLibSql({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    return new PrismaClient({ adapter });
  }
  return new PrismaClient({
    datasourceUrl: process.env.DATABASE_URL ?? "file:./dev.db",
  });
}

function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = buildPrisma();
  }
  return globalForPrisma.prisma;
}

// Lazy proxy: defers PrismaClient construction until first property access.
// Avoids Next.js build-time module-evaluation errors when env vars are not
// yet available during page data collection.
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_, prop) {
    const instance = getPrisma() as Record<string | symbol, unknown>;
    const value = instance[prop];
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(instance)
      : value;
  },
});
