import { Request, Response } from 'express';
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
