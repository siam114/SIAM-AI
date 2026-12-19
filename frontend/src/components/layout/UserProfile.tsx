'use client';

import { ChevronUp, HelpCircle, LogOut, Settings, User } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useProfileStore } from '@/stores/useProfileStore';

interface UserProfileProps {
  isCollapsed?: boolean;
}

const MENU_ITEMS = [
  { label: 'Profile', icon: User },
  { label: 'Settings', icon: Settings },
  { label: 'Help', icon: HelpCircle },
  { label: 'Sign out', icon: LogOut },
] as const;

export function UserProfile({ isCollapsed = false }: UserProfileProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { fullName, avatarUrl, accountType, initProfile } = useProfileStore();

  useEffect(() => {
    initProfile();
  }, [initProfile]);

  const initial = fullName.trim().charAt(0).toUpperCase() || 'S';

  return (
    <div className="relative border-t border-border p-3">
      {isMenuOpen && (
        <div
          role="menu"
          aria-label="User menu"
          className={`surface-elevated absolute bottom-full mb-2 w-48 p-1 ${
            isCollapsed ? 'left-2' : 'right-3 left-3 w-auto'
          }`}
        >
          {MENU_ITEMS.map(({ label, icon: Icon }) =>
            label === 'Settings' ? (
              <Link
                key={label}
                href="/settings"
                role="menuitem"
                onClick={() => setIsMenuOpen(false)}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-foreground transition-colors hover:bg-accent"
              >
                <Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            ) : (
              <button
                key={label}
                type="button"
                role="menuitem"
                onClick={() => setIsMenuOpen(false)}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-foreground transition-colors hover:bg-accent"
              >
                <Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span>{label}</span>
              </button>
            )
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsMenuOpen((prev) => !prev)}
        aria-expanded={isMenuOpen}
        aria-haspopup="menu"
        aria-label="User profile menu"
        className={`flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-accent ${
          isCollapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 text-xs font-semibold text-primary">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={`${fullName} avatar`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initial}</span>
            )}
          </div>
          {!isCollapsed && (
            <div className="truncate">
              <p className="truncate text-xs font-medium text-foreground">{fullName}</p>
              <p className="truncate text-[11px] text-muted-foreground">{accountType}</p>
            </div>
          )}
        </div>
        {!isCollapsed && (
          <ChevronUp
            className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform ${
              isMenuOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        )}
      </button>
    </div>
  );
}
