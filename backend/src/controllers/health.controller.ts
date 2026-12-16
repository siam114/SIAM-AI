import { Request, Response } from 'express';
import { sendSuccess } from '../utils/apiResponse.js';

/**
 * Responds with the backend service health status without querying PostgreSQL.
 */
export const getHealth = (_req: Request, res: Response): void => {
  sendSuccess(res, {
    message: 'SIAM AI Backend is running',
    data: {
      status: 'healthy',
      database: 'not_connected',
      timestamp: new Date().toISOString(),
    },
  });
};
