import { Router } from 'express';
import healthRouter from './health.routes.js';
import validationTestRouter from './validationTest.routes.js';

const apiV1Router = Router();

apiV1Router.use('/health', healthRouter);

// Temporary validation test routes (remove once real auth endpoints are implemented)
apiV1Router.use('/validation-test', validationTestRouter);

export default apiV1Router;
