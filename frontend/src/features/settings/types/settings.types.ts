export type SettingsSectionId = 'general' | 'appearance' | 'ai-preferences' | 'profile';

export interface SettingsSectionItem {
  id: SettingsSectionId;
  label: string;
  description: string;
}
