import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  migrations: {
    seed: "tsx ./prisma/seed.ts",
  },
  // Migrate runs against the direct (non-pooled) connection so transactions
  // and DDL work cleanly. Runtime queries go through DATABASE_URL via the
  // pg adapter in src/lib/prisma.ts.
  datasource: {
    url: process.env.DIRECT_URL || process.env.DATABASE_URL!,
  },
});
