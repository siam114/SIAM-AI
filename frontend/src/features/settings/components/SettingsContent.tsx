import { SETTINGS_SECTIONS } from '@/features/settings/data/settingsSections';
import { SettingsSectionId } from '@/features/settings/types/settings.types';
import { AIPreferencesSettings } from './AIPreferencesSettings';
import { AppearanceSettings } from './AppearanceSettings';
import { ProfileSettings } from './ProfileSettings';

interface SettingsContentProps {
  activeSection: SettingsSectionId;
}

export function SettingsContent({ activeSection }: SettingsContentProps) {
  const section =
    SETTINGS_SECTIONS.find((item) => item.id === activeSection) ?? SETTINGS_SECTIONS[0];

  return (
    <section aria-label={section.label} className="surface-card flex-1 p-6">
      <h2 className="text-base font-semibold text-foreground">
        {section.id === 'general' ? 'General Settings' : section.label}
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">{section.description}</p>

      {section.id === 'appearance' ? (
        <AppearanceSettings />
      ) : section.id === 'ai-preferences' ? (
        <AIPreferencesSettings />
      ) : section.id === 'profile' ? (
        <ProfileSettings />
      ) : (
        <div className="mt-6 rounded-lg border border-dashed border-border bg-background/50 p-5">
          <p className="text-xs text-muted-foreground">
            {section.id === 'general'
              ? 'General preferences will be available here.'
              : `${section.label} controls will be implemented in an upcoming step.`}
          </p>
        </div>
      )}
    </section>
  );
}
