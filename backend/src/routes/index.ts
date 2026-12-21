import { Router } from 'express';
import aiRouter from '../modules/ai/ai.routes.js';
import chatRouter from '../modules/chat/chat.routes.js';
import healthRouter from './health.routes.js';
import validationTestRouter from './validationTest.routes.js';

const apiV1Router = Router();

apiV1Router.use('/health', healthRouter);
apiV1Router.use('/ai', aiRouter);
apiV1Router.use('/chat', chatRouter);

// Temporary validation test routes (remove once real auth endpoints are implemented)
apiV1Router.use('/validation-test', validationTestRouter);

export default apiV1Router;
