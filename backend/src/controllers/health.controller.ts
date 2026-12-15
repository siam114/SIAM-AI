import { Request, Response } from 'express';

/**
 * Responds with the backend service health status without querying PostgreSQL.
 */
export const getHealth = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    message: 'SIAM AI Backend is running',
    data: {
      status: 'healthy',
      database: 'not_connected',
      timestamp: new Date().toISOString(),
    },
  });
};
