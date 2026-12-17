export type ConversationGroup = 'Today' | 'Yesterday' | 'Previous 7 Days';

export interface ConversationItem {
  id: string;
  title: string;
  group: ConversationGroup;
}
