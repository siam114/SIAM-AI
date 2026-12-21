import { Router } from 'express';
import { createGetModelsController } from './ai.controller.js';

const aiRouter = Router();

aiRouter.get('/models', createGetModelsController());

export default aiRouter;
