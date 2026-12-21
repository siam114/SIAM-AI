import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse.js';
import { getAllRegisteredModels, RegisteredModelConfig } from './ai.registry.js';

export interface PublicAiModelInfo {
  id: string;
  provider: string;
  displayName: string;
  capabilities: {
    chat: boolean;
    streaming: boolean;
  };
  available: boolean;
}

export const createGetModelsController = (
  getModels: () => RegisteredModelConfig[] = getAllRegisteredModels
) => {
  return (_req: Request, res: Response): void => {
    const models: PublicAiModelInfo[] = getModels().map((model) => ({
      id: model.id,
      provider: model.provider,
      displayName: model.displayName,
      capabilities: {
        chat: model.capabilities.chat,
        streaming: model.capabilities.streaming,
      },
      available: model.available,
    }));

    sendSuccess(res, {
      statusCode: 200,
      message: 'AI models retrieved',
      data: { models },
    });
  };
};
