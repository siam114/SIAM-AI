import { z } from 'zod';
import { isSupportedModel } from '../ai/ai.registry.js';

const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant'], {
    error: 'Message role must be user or assistant',
  }),
  content: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? 'Message content is required'
          : 'Message content must be a string',
    })
    .trim()
    .min(1, 'Message content cannot be empty')
    .max(16_000, 'Message content exceeds maximum length'),
});

export const chatCompletionSchema = z.object({
  model: z
    .string({
      error: (issue) =>
        issue.input === undefined ? 'Model is required' : 'Model must be a string',
    })
    .trim()
    .min(1, 'Model is required')
    .refine((value) => isSupportedModel(value), 'Unsupported AI model'),
  messages: z
    .array(chatMessageSchema, {
      error: 'Messages must be an array',
    })
    .min(1, 'At least one message is required')
    .max(50, 'Too many messages in request'),
  temperature: z.number().min(0).max(1).optional(),
  maxTokens: z.number().int().min(1).max(8192).optional(),
});

export type ChatCompletionBody = z.infer<typeof chatCompletionSchema>;
