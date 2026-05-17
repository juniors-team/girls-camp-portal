import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = global as unknown as { prisma?: PrismaClient };

function buildPrisma(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Add it to .env.local.");
  }
  const adapter = new PrismaPg({ connectionString: url });
  return new PrismaClient({ adapter });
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
    const instance = getPrisma() as unknown as Record<string | symbol, unknown>;
    const value = instance[prop];
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(instance)
      : value;
  },
});
