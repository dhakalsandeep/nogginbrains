import { defineConfig } from 'vitest/config';

// Set env BEFORE config.ts is imported, since config.ts validates env
// at module load and exits the process on missing values.
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'x'.repeat(32);
process.env.QUESTION_SIGNING_SECRET = process.env.QUESTION_SIGNING_SECRET ?? 'y'.repeat(32);
process.env.DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://localhost/none';

export default defineConfig({
  test: {
    environment: 'node',
    testTimeout: 20_000,
    hookTimeout: 30_000,
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
  },
});
