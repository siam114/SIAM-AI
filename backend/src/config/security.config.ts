import { CorsOptions } from 'cors';
import { ApiError } from '../utils/ApiError.js';

/**
 * Parses comma-separated CORS origins from CORS_ORIGIN, defaulting to local dev origin.
 */
export const getAllowedOrigins = (): string[] => {
  const raw = process.env.CORS_ORIGIN || 'http://localhost:3000';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== '*');
};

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
 * Resolves a safe Express `trust proxy` setting from TRUST_PROXY.
 * Avoids blindly enabling `trust proxy = true` to prevent IP spoofing.
 */
export const getTrustProxySetting = (): boolean | number | string => {
  const raw = process.env.TRUST_PROXY?.trim();
  if (!raw || raw.toLowerCase() === 'false') {
    return false;
  }

  const hops = Number(raw);
  if (Number.isInteger(hops) && hops >= 0) {
    return hops;
  }

  if (raw === 'loopback' || raw === 'uniquelocal') {
    return raw;
  }

  return false;
};
