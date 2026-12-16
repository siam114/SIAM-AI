import { Server } from 'node:http';
import { Express } from 'express';
import { logger } from './logger.js';

export const DEFAULT_SHUTDOWN_TIMEOUT_MS = 10_000;

/**
 * Creates a guarded graceful-shutdown handler for SIGTERM/SIGINT signals.
 */
export const createShutdownHandler = (
  server: Pick<Server, 'close'>,
  timeoutMs = DEFAULT_SHUTDOWN_TIMEOUT_MS
): ((signal: NodeJS.Signals) => void) => {
  let isShuttingDown = false;

  return (signal: NodeJS.Signals): void => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;

    logger.info({ signal }, 'Graceful shutdown initiated');

    const forceExitTimer = setTimeout(() => {
      logger.error({ signal }, 'Graceful shutdown timed out; forcing exit');
      process.exit(1);
    }, timeoutMs);
    forceExitTimer.unref();

    server.close((err) => {
      clearTimeout(forceExitTimer);
      if (err) {
        logger.error({ err, signal }, 'Error while closing HTTP server');
        process.exit(1);
        return;
      }

      logger.info({ signal }, 'HTTP server closed cleanly');
      process.exit(0);
    });
  };
};

/**
 * Starts the HTTP server on the validated port and registers error and shutdown handlers.
 */
export const startServer = (appInstance: Express, port: number, nodeEnv: string): Server => {
  const server = appInstance.listen(port, () => {
    logger.info({ port, env: nodeEnv }, `SIAM AI backend server listening on port ${port}`);
  });

  server.on('error', (err) => {
    logger.error({ err }, 'HTTP server failed to start');
    process.exit(1);
  });

  const shutdown = createShutdownHandler(server);
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));

  return server;
};
