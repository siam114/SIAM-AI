import { EventEmitter } from 'node:events';
import express, { Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import app from '../../app.js';
import { errorHandler } from '../../middlewares/errorHandler.middleware.js';
import { notFound } from '../../middlewares/notFound.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { AiService } from '../../modules/ai/ai.service.js';
import { createChatStreamController } from '../../modules/chat/chat.controller.js';
import { chatCompletionSchema } from '../../modules/chat/chat.validator.js';
import { ApiError } from '../../utils/ApiError.js';

const createIsolatedStreamApp = (service: Pick<AiService, 'streamCompletion'>) => {
  const testApp = express();
  testApp.use(express.json());
  testApp.post(
    '/api/v1/chat/stream',
    validate({ body: chatCompletionSchema }),
    createChatStreamController(service)
  );
  testApp.use(notFound);
  testApp.use(errorHandler);
  return testApp;
};

describe('POST /api/v1/chat/stream (SSE)', () => {
  it('streams start, chunk, and done SSE events', async () => {
    const testApp = createIsolatedStreamApp({
      streamCompletion: vi.fn(async (_input, onChunk) => {
        onChunk({ content: 'Hello', done: false });
        onChunk({ content: ' there!', done: false });
        onChunk({ content: '', done: true });
        return {
          provider: 'openai',
          model: 'gpt-4.1',
          content: 'Hello there!',
          finishReason: 'stop',
        };
      }),
    });

    const res = await request(testApp)
      .post('/api/v1/chat/stream')
      .send({
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hi' }],
      });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/event-stream');
    expect(res.text).toContain('event: start\ndata: {"model":"gpt-4.1"}\n\n');
    expect(res.text).toContain('event: chunk\ndata: {"content":"Hello"}\n\n');
    expect(res.text).toContain('event: chunk\ndata: {"content":" there!"}\n\n');
    expect(res.text).toContain('event: done\ndata: {"finishReason":"stop"}\n\n');
  });

  it('sends a single safe error SSE event on provider failure', async () => {
    const testApp = createIsolatedStreamApp({
      streamCompletion: vi
        .fn()
        .mockRejectedValueOnce(new ApiError(503, 'OpenAI provider is not configured')),
    });

    const res = await request(testApp)
      .post('/api/v1/chat/stream')
      .send({
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: 'Hi' }],
      });

    expect(res.status).toBe(200);
    expect(res.text).toContain('event: start\n');
    expect(res.text).toContain(
      'event: error\ndata: {"message":"OpenAI provider is not configured"}\n\n'
    );
    expect(res.text).not.toContain('event: done\n');
  });

  it('rejects unsupported models with HTTP 400 before starting SSE', async () => {
    const res = await request(app)
      .post('/api/v1/chat/stream')
      .send({
        model: 'unsupported-model',
        messages: [{ role: 'user', content: 'Hi' }],
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
  });

  it('aborts stream when client disconnects prematurely without sending terminal event', async () => {
    let capturedSignal: AbortSignal | undefined;
    const controller = createChatStreamController({
      streamCompletion: vi.fn(
        (_input, _onChunk, options) =>
          new Promise((_resolve, reject) => {
            capturedSignal = options?.signal;
            options?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
          })
      ),
    });

    const req = new EventEmitter() as unknown as Request;
    req.body = { model: 'gpt-4.1', messages: [{ role: 'user', content: 'Hi' }] };
    const written: string[] = [];
    const res = new EventEmitter() as unknown as Response & { writableEnded: boolean };
    res.writableEnded = false;
    res.status = vi.fn(() => res);
    res.setHeader = vi.fn(() => res);
    res.flushHeaders = vi.fn();
    res.write = vi.fn((chunk: string) => {
      written.push(chunk);
      return true;
    });
    res.end = vi.fn(() => {
      res.writableEnded = true;
      return res;
    });

    const pending = controller(req as never, res);
    await Promise.resolve();
    res.emit('close');
    await pending;

    expect(capturedSignal?.aborted).toBe(true);
    expect(written.join('')).toContain('event: start\n');
    expect(written.join('')).not.toContain('event: done\n');
    expect(written.join('')).not.toContain('event: error\n');
  });

  it('waits for drain when res.write returns false (backpressure)', async () => {
    let chunkResolved = false;
    const controller = createChatStreamController({
      streamCompletion: vi.fn(async (_input, onChunk) => {
        await onChunk({ content: 'First', done: false });
        chunkResolved = true;
        return {
          provider: 'openai',
          model: 'gpt-4.1',
          content: 'First',
          finishReason: 'stop',
        };
      }),
    });

    const req = new EventEmitter() as unknown as Request;
    req.body = { model: 'gpt-4.1', messages: [{ role: 'user', content: 'Hi' }] };
    const res = new EventEmitter() as unknown as Response & { writableEnded: boolean };
    res.writableEnded = false;
    res.status = vi.fn(() => res);
    res.setHeader = vi.fn(() => res);
    res.flushHeaders = vi.fn();
    res.write = vi.fn((chunk: string) => !chunk.includes('event: chunk'));
    res.end = vi.fn(() => {
      res.writableEnded = true;
      return res;
    });

    const pending = controller(req as never, res);
    await new Promise((r) => setTimeout(r, 15));
    expect(chunkResolved).toBe(false);

    res.emit('drain');
    await pending;
    expect(chunkResolved).toBe(true);
    expect(res.writableEnded).toBe(true);
  });
});
