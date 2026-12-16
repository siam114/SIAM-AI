import { Response } from 'express';

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data?: T;
}

interface SendSuccessOptions<T> {
  statusCode?: number;
  message: string;
  data?: T;
}

/**
 * Sends a standardized JSON success response across all API modules.
 */
export const sendSuccess = <T>(
  res: Response,
  { statusCode = 200, message, data }: SendSuccessOptions<T>
): void => {
  const body: ApiSuccessResponse<T> = {
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
  };

  res.status(statusCode).json(body);
};
