import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRouter from './routes/health.routes.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// Security and parsing middlewares
app.use(helmet());
app.use(
  cors({
    origin: CORS_ORIGIN,
  })
);
app.use(express.json());

// API routes
app.use('/api/v1/health', healthRouter);

// Start server
app.listen(PORT, () => {
  console.log(`SIAM AI backend server listening on port ${PORT}`);
});
