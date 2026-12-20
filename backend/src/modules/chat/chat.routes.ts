import { Router } from 'express';
import { chatLimiter } from '../../middlewares/rateLimit.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { createChatController, createChatStreamController } from './chat.controller.js';
import { chatCompletionSchema } from './chat.validator.js';

const chatRouter = Router();

chatRouter.post('/', chatLimiter, validate({ body: chatCompletionSchema }), createChatController());

chatRouter.post(
  '/stream',
  chatLimiter,
  validate({ body: chatCompletionSchema }),
  createChatStreamController()
);

export default chatRouter;
