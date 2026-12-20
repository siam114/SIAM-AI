import { ApiError } from '../../../utils/ApiError.js';

export interface ProviderAbortContext {
  signal: AbortSignal;
  wasTimedOut: () => boolean;
  wasAbortedByCaller: () => boolean;
  cleanup: () => void;
}

/**
 * Combines an optional caller AbortSignal with a request timeout,
 * distinguishing timeout expiration from caller cancellation.
 */
export const createProviderAbortContext = (
  timeoutMs: number,
  externalSignal?: AbortSignal
): ProviderAbortContext => {
  const controller = new AbortController();
  let timedOut = false;
  let abortedByCaller = false;

  const onExternalAbort = (): void => {
    abortedByCaller = true;
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      abortedByCaller = true;
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    if (!controller.signal.aborted) {
      timedOut = true;
      controller.abort();
    }
  }, timeoutMs);

  return {
    signal: controller.signal,
    wasTimedOut: () => timedOut,
    wasAbortedByCaller: () => abortedByCaller,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
};

const extractErrorStatus = (err: unknown): number | undefined => {
  if (typeof err !== 'object' || err === null) {
    return undefined;
  }
  if ('status' in err && typeof (err as { status?: unknown }).status === 'number') {
    return (err as { status: number }).status;
  }
  if ('statusCode' in err && typeof (err as { statusCode?: unknown }).statusCode === 'number') {
    return (err as { statusCode: number }).statusCode;
  }
  return undefined;
};

/**
 * Normalizes provider SDK errors into safe ApiError instances without leaking secrets or raw payloads.
 */
export const normalizeProviderError = (
  err: unknown,
  abortContext: Pick<ProviderAbortContext, 'wasTimedOut' | 'wasAbortedByCaller'>
): ApiError => {
  if (err instanceof ApiError) {
    return err;
  }

  if (abortContext.wasTimedOut()) {
    return new ApiError(504, 'AI provider request timed out');
  }

  if (abortContext.wasAbortedByCaller() || (err instanceof Error && err.name === 'AbortError')) {
    return new ApiError(499, 'AI request was cancelled');
  }

  const status = extractErrorStatus(err);

  if (status === 401 || status === 403) {
    return new ApiError(502, 'AI provider authentication failed');
  }

  if (status === 429) {
    return new ApiError(429, 'AI provider rate limit exceeded');
  }

  if (status === 400 || status === 422) {
    return new ApiError(400, 'Invalid AI request');
  }

  if (status !== undefined && status >= 500) {
    return new ApiError(503, 'AI provider is temporarily unavailable');
  }

  return new ApiError(502, 'AI provider request failed');
};
