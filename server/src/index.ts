/**
 * Server entry point. Boots Express, listens on PORT.
 * Run with: pnpm --filter @nogginbrains/server dev
 */

import { buildApp } from './app.js';
import { config } from './lib/config.js';

const app = buildApp();

const server = app.listen(config.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[nogginbrains] API listening on http://localhost:${config.PORT} (${config.NODE_ENV})`);
});

// Graceful shutdown
function shutdown(signal: string) {
  // eslint-disable-next-line no-console
  console.log(`[nogginbrains] ${signal} received, draining...`);
  server.close((err) => {
    if (err) {
      // eslint-disable-next-line no-console
      console.error('[nogginbrains] error during shutdown', err);
      process.exit(1);
    }
    process.exit(0);
  });
  // Hard timeout: 10s.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
