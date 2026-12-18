'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { SettingsSectionId } from '@/features/settings/types/settings.types';
import { SettingsContent } from './SettingsContent';
import { SettingsNavigation } from './SettingsNavigation';

export function SettingsLayout() {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('general');

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 border-b border-border pb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to SIAM AI</span>
          </Link>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Configure your SIAM AI workspace, appearance, and preferences.
          </p>
        </div>

        <div className="flex flex-col gap-6 md:flex-row md:items-start">
          <SettingsNavigation activeSection={activeSection} onSelectSection={setActiveSection} />
          <SettingsContent activeSection={activeSection} />
        </div>
      </div>
    </div>
  );
}
