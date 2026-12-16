import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRouter from './routes/health.routes.js';
import validationTestRouter from './routes/validationTest.routes.js';
import { createCorsOptions, getTrustProxySetting } from './config/security.config.js';
import { apiLimiter } from './middlewares/rateLimit.middleware.js';
import { requestLogger } from './middlewares/requestLogger.middleware.js';
import { notFound } from './middlewares/notFound.middleware.js';
import { errorHandler } from './middlewares/errorHandler.middleware.js';

const app = express();

// Safe configurable proxy trust for accurate client IP behind known reverse proxies
app.set('trust proxy', getTrustProxySetting());

// Request ID and HTTP request logging (registered first so downstream middleware/errors have requestId)
app.use(requestLogger);

// Security and parsing middlewares
app.use(helmet());
app.use(cors(createCorsOptions()));
app.use(express.json({ limit: '100kb' }));

// General API rate limiter
app.use('/api/v1', apiLimiter);

// API routes
app.use('/api/v1/health', healthRouter);

// Temporary validation test routes (remove once real auth endpoints are implemented)
app.use('/api/v1/validation-test', validationTestRouter);

// Error handling middlewares (must be registered after all routes)
app.use(notFound);
app.use(errorHandler);

export default app;
