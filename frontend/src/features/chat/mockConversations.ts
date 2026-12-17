import { ConversationItem } from '@/types/conversation';

export const MOCK_CONVERSATIONS: ConversationItem[] = [
  {
    id: 'conv-1',
    title: 'Design system tokens & dark theme',
    group: 'Today',
  },
  {
    id: 'conv-2',
    title: 'Express 5 error handling review',
    group: 'Today',
  },
  {
    id: 'conv-3',
    title: 'AI provider abstraction notes',
    group: 'Yesterday',
  },
  {
    id: 'conv-4',
    title: 'Streaming SSE architecture plan',
    group: 'Yesterday',
  },
  {
    id: 'conv-5',
    title: 'PostgreSQL schema roadmap',
    group: 'Previous 7 Days',
  },
  {
    id: 'conv-6',
    title: 'Next.js App Router folder layout',
    group: 'Previous 7 Days',
  },
];
