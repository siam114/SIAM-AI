import { CorsOptions } from 'cors';
import { ApiError } from '../utils/ApiError.js';
import { env } from './env.config.js';

/**
 * Returns the validated CORS origin allowlist.
 */
export const getAllowedOrigins = (): string[] => env.CORS_ORIGIN;

/**
 * Builds CORS options enforcing an explicit origin allowlist for browser requests
 * while permitting non-browser clients without an Origin header.
 */
export const createCorsOptions = (): CorsOptions => {
  const allowedOrigins = getAllowedOrigins();

  return {
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new ApiError(403, 'CORS policy: Origin not allowed'));
    },
  };
};

/**
 * Returns the validated Express `trust proxy` setting.
 */
export const getTrustProxySetting = (): boolean | number | string => env.TRUST_PROXY;
