import axios, { AxiosError } from 'axios';
import { frontendEnv } from '@/config/env';

export interface ApiSuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
}

interface ApiErrorEnvelope {
  success?: false;
  message?: string;
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly isCancelled: boolean;
  public readonly isTimeout: boolean;
  public readonly isNetworkError: boolean;

  constructor(
    message: string,
    options: {
      statusCode?: number;
      isCancelled?: boolean;
      isTimeout?: boolean;
      isNetworkError?: boolean;
    } = {}
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = options.statusCode ?? 0;
    this.isCancelled = options.isCancelled ?? false;
    this.isTimeout = options.isTimeout ?? false;
    this.isNetworkError = options.isNetworkError ?? false;
  }
}

export const normalizeApiError = (error: unknown): ApiClientError => {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isCancel(error)) {
    return new ApiClientError('Request was cancelled.', { isCancelled: true });
  }

  if (error instanceof AxiosError) {
    if (error.code === 'ECONNABORTED') {
      return new ApiClientError('Request timed out. Please try again.', {
        statusCode: 504,
        isTimeout: true,
      });
    }

    if (!error.response) {
      return new ApiClientError(
        'Unable to reach the SIAM AI backend. Please ensure the server is running.',
        { isNetworkError: true }
      );
    }

    const status = error.response.status;
    const body = error.response.data as ApiErrorEnvelope | undefined;
    const serverMessage = typeof body?.message === 'string' ? body.message : undefined;

    if (status === 429) {
      return new ApiClientError('Too many requests. Please wait a moment and try again.', {
        statusCode: 429,
      });
    }

    if (status === 503) {
      return new ApiClientError(serverMessage || 'AI service is temporarily unavailable.', {
        statusCode: 503,
      });
    }

    if (status === 400 || status === 404 || status === 413) {
      return new ApiClientError(serverMessage || 'Invalid request.', { statusCode: status });
    }

    return new ApiClientError('Something went wrong on the server. Please try again.', {
      statusCode: status,
    });
  }

  return new ApiClientError('An unexpected error occurred. Please try again.');
};

export const apiClient = axios.create({
  baseURL: frontendEnv.apiBaseUrl,
  timeout: 35_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeApiError(error))
);
