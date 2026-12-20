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

const writeSseEvent = (res: Response, event: string, data: unknown): void => {
  if (res.writableEnded || res.destroyed) {
    return;
  }
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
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

    writeSseEvent(res, 'start', { model: req.body.model });

    try {
      const result = await service.streamCompletion(
        req.body,
        (chunk) => {
          if (!chunk.done && chunk.content) {
            writeSseEvent(res, 'chunk', { content: chunk.content });
          }
        },
        { signal: abortController.signal }
      );

      if (!abortController.signal.aborted) {
        writeSseEvent(res, 'done', { finishReason: result.finishReason });
      }
    } catch (error) {
      if (!abortController.signal.aborted) {
        const safeMessage =
          error instanceof ApiError ? error.message : 'AI provider temporarily unavailable';
        writeSseEvent(res, 'error', { message: safeMessage });
      }
    } finally {
      res.off('close', onClose);
      if (!res.writableEnded) {
        res.end();
      }
    }
  };
};
