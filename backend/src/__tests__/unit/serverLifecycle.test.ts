import { EventEmitter } from 'node:events';
import { Server } from 'node:http';
import { Express } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from '../../utils/logger.js';
import { createShutdownHandler, startServer } from '../../utils/serverLifecycle.js';

describe('serverLifecycle', () => {
  afterEach(() => {
    vi.useRealTimers();
    process.removeAllListeners('SIGTERM');
    process.removeAllListeners('SIGINT');
  });

  it('starts server on validated port, logs startup, and handles server error', () => {
    const fakeServer = new EventEmitter() as unknown as Server;
    const listenMock = vi.fn((_port: number, cb?: () => void) => {
      cb?.();
      return fakeServer;
    });
    const fakeApp = { listen: listenMock } as unknown as Express;

    const infoSpy = vi.spyOn(logger, 'info');
    const errorSpy = vi.spyOn(logger, 'error');
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);

    const server = startServer(fakeApp, 5050, 'test');

    expect(server).toBe(fakeServer);
    expect(listenMock).toHaveBeenCalledWith(5050, expect.any(Function));
    expect(infoSpy).toHaveBeenCalledWith(
      { port: 5050, env: 'test' },
      'SIAM AI backend server listening on port 5050'
    );

    fakeServer.emit('error', new Error('EADDRINUSE'));
    expect(errorSpy).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      'HTTP server failed to start'
    );
    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  it('closes server cleanly on SIGTERM and ignores duplicate signals', () => {
    const closeMock = vi.fn((cb?: (err?: Error) => void) => cb?.());
    const infoSpy = vi.spyOn(logger, 'info');
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);

    const shutdown = createShutdownHandler({ close: closeMock });

    shutdown('SIGTERM');
    shutdown('SIGINT');

    expect(closeMock).toHaveBeenCalledTimes(1);
    expect(infoSpy).toHaveBeenCalledWith({ signal: 'SIGTERM' }, 'Graceful shutdown initiated');
    expect(infoSpy).toHaveBeenCalledWith({ signal: 'SIGTERM' }, 'HTTP server closed cleanly');
    expect(exitSpy).toHaveBeenCalledWith(0);
  });

  it('logs error and exits with 1 if server.close fails', () => {
    const closeMock = vi.fn((cb?: (err?: Error) => void) => cb?.(new Error('close failure')));
    const errorSpy = vi.spyOn(logger, 'error');
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);

    const shutdown = createShutdownHandler({ close: closeMock });
    shutdown('SIGINT');

    expect(errorSpy).toHaveBeenCalledWith(
      { err: expect.any(Error), signal: 'SIGINT' },
      'Error while closing HTTP server'
    );
    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  it('forces exit with 1 if graceful shutdown times out', () => {
    vi.useFakeTimers();
    const closeMock = vi.fn();
    const errorSpy = vi.spyOn(logger, 'error');
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);

    const shutdown = createShutdownHandler({ close: closeMock }, 5000);
    shutdown('SIGTERM');

    vi.advanceTimersByTime(5000);

    expect(errorSpy).toHaveBeenCalledWith(
      { signal: 'SIGTERM' },
      'Graceful shutdown timed out; forcing exit'
    );
    expect(exitSpy).toHaveBeenCalledWith(1);
  });
});
