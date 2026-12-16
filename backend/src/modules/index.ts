export const BACKEND_MODULES = ['ai', 'chat', 'memory', 'files', 'users'] as const;

export type BackendModuleName = (typeof BACKEND_MODULES)[number];

export * from './ai/ai.types.js';
export * from './chat/chat.types.js';
export * from './memory/memory.types.js';
export * from './files/files.types.js';
export * from './users/users.types.js';
