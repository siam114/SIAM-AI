import { SettingsSectionItem } from '@/features/settings/types/settings.types';

export const SETTINGS_SECTIONS: SettingsSectionItem[] = [
  {
    id: 'general',
    label: 'General',
    description: 'Manage general workspace and application preferences.',
  },
  {
    id: 'appearance',
    label: 'Appearance',
    description: 'Customize theme and visual presentation.',
  },
  {
    id: 'ai-preferences',
    label: 'AI Preferences',
    description: 'Configure default AI models and response behavior.',
  },
  {
    id: 'profile',
    label: 'Profile',
    description: 'View account details and workspace identity.',
  },
];
