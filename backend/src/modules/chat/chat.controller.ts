import { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { aiService, AiService } from '../ai/ai.service.js';
import { ChatCompletionBody } from './chat.validator.js';

export const createChatController = (
  service: Pick<AiService, 'generateCompletion'> = aiService
) => {
  return async (
    req: Request<Record<string, never>, unknown, ChatCompletionBody>,
    res: Response
  ): Promise<void> => {
    const abortController = new AbortController();
    const onClose = (): void => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    };

    res.on('close', onClose);

    try {
      const result = await service.generateCompletion(req.body, {
        signal: abortController.signal,
      });

      sendSuccess(res, {
        statusCode: 200,
        message: 'Chat completion generated',
        data: result,
      });
    } finally {
      res.off('close', onClose);
    }
  };
};

const writeSseEvent = async (
  res: Response,
  event: string,
  data: unknown,
  signal: AbortSignal
): Promise<void> => {
  if (signal.aborted || res.writableEnded || res.destroyed) {
    return;
  }

  const canContinue = res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  if (canContinue || signal.aborted || res.writableEnded || res.destroyed) {
    return;
  }

  await new Promise<void>((resolve) => {
    const cleanup = (): void => {
      res.off('drain', onDrain);
      res.off('close', onClose);
      signal.removeEventListener('abort', onAbort);
    };
    const onDrain = (): void => {
      cleanup();
      resolve();
    };
    const onClose = (): void => {
      cleanup();
      resolve();
    };
    const onAbort = (): void => {
      cleanup();
      resolve();
    };

    res.once('drain', onDrain);
    res.once('close', onClose);
    signal.addEventListener('abort', onAbort, { once: true });
  });
};

export const createChatStreamController = (
  service: Pick<AiService, 'streamCompletion'> = aiService
) => {
  return async (
    req: Request<Record<string, never>, unknown, ChatCompletionBody>,
    res: Response
  ): Promise<void> => {
    const abortController = new AbortController();

    const onClose = (): void => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    };

    res.on('close', onClose);

    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders();
    }

    await writeSseEvent(res, 'start', { model: req.body.model }, abortController.signal);

    try {
      const result = await service.streamCompletion(
        req.body,
        async (chunk) => {
          if (!chunk.done && chunk.content) {
            await writeSseEvent(res, 'chunk', { content: chunk.content }, abortController.signal);
          }
        },
        { signal: abortController.signal }
      );

      if (!abortController.signal.aborted && !res.writableEnded) {
        await writeSseEvent(
          res,
          'done',
          { finishReason: result.finishReason },
          abortController.signal
        );
      }
    } catch (error) {
      if (!abortController.signal.aborted && !res.writableEnded) {
        const safeMessage =
          error instanceof ApiError ? error.message : 'AI provider temporarily unavailable';
        await writeSseEvent(res, 'error', { message: safeMessage }, abortController.signal);
      }
    } finally {
      res.off('close', onClose);
      if (!res.writableEnded) {
        res.end();
      }
    }
  };
};
