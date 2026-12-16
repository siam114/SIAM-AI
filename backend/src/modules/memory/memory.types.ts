export type MemoryScope = 'session' | 'ephemeral';

export interface MemoryEntry {
  id: string;
  sessionId: string;
  scope: MemoryScope;
  content: string;
  createdAt: string;
}
