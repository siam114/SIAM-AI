'use client';

import { Cpu, Palette, SlidersHorizontal, User } from 'lucide-react';
import { SETTINGS_SECTIONS } from '@/features/settings/data/settingsSections';
import { SettingsSectionId } from '@/features/settings/types/settings.types';

interface SettingsNavigationProps {
  activeSection: SettingsSectionId;
  onSelectSection: (id: SettingsSectionId) => void;
}

const SECTION_ICONS = {
  general: SlidersHorizontal,
  appearance: Palette,
  'ai-preferences': Cpu,
  profile: User,
} as const;

export function SettingsNavigation({ activeSection, onSelectSection }: SettingsNavigationProps) {
  return (
    <nav aria-label="Settings sections" className="w-full shrink-0 md:w-60">
      <ul className="flex flex-wrap gap-1.5 md:flex-col md:gap-1">
        {SETTINGS_SECTIONS.map((section) => {
          const Icon = SECTION_ICONS[section.id];
          const isActive = section.id === activeSection;

          return (
            <li key={section.id}>
              <button
                type="button"
                onClick={() => onSelectSection(section.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors md:w-full ${
                  isActive
                    ? 'bg-accent text-foreground'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-primary' : 'text-muted-foreground'}`}
                  aria-hidden="true"
                />
                <span>{section.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
