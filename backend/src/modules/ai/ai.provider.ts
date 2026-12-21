import { AiCompletionRequest, AiCompletionResponse, AiProviderName } from './ai.types.js';

export interface AiStreamChunk {
  content: string;
  done: boolean;
}

export interface AiProviderRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

/**
 * Provider-agnostic contract for AI completion and streaming implementations.
 */
export interface AiProvider {
  readonly provider: AiProviderName;
  readonly supportedModels: readonly string[];
  generateCompletion(
    request: AiCompletionRequest,
    options?: AiProviderRequestOptions
  ): Promise<AiCompletionResponse>;
  streamCompletion(
    request: AiCompletionRequest,
    onChunk: (chunk: AiStreamChunk) => void | Promise<void>,
    options?: AiProviderRequestOptions
  ): Promise<AiCompletionResponse>;
}
