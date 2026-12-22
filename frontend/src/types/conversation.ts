import { ChatMessage } from './chat';

export type ConversationGroup = 'Today' | 'Yesterday' | 'Previous 7 Days' | 'Older';

export interface Conversation {
  id: string;
  title: string;
  isTitleManual?: boolean;
  messages: ChatMessage[];
  modelId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationItem {
  id: string;
  title: string;
  group: ConversationGroup;
}
