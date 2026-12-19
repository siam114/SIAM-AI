'use client';

import { Camera, Pencil } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { useProfileStore } from '@/stores/useProfileStore';

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

export function ProfileSettings() {
  const { fullName, email, avatarUrl, accountType, memberSince, initProfile, updateProfile } =
    useProfileStore();

  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(fullName);
  const [draftAvatar, setDraftAvatar] = useState<string | null>(avatarUrl);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    initProfile();
  }, [initProfile]);

  const startEditing = () => {
    setDraftName(fullName);
    setDraftAvatar(avatarUrl);
    setError(null);
    setNotice(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraftName(fullName);
    setDraftAvatar(avatarUrl);
    setError(null);
    setIsEditing(false);
  };

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Please select a PNG, JPEG, or WebP image.');
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setError('Avatar image must be 2 MB or smaller.');
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) {
      setError('Display name is required.');
      return;
    }

    const result = updateProfile({ fullName: trimmed, avatarUrl: draftAvatar });
    setError(null);
    setNotice(result.notice ?? null);
    setIsEditing(false);
  };

  const displayedAvatar = isEditing ? draftAvatar : avatarUrl;
  const displayedInitial = (isEditing ? draftName : fullName).trim().charAt(0).toUpperCase() || 'S';

  return (
    <div className="mt-6 space-y-6">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-background/40 p-4">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/15 text-base font-semibold text-primary">
              {displayedAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayedAvatar}
                  alt={`${fullName} avatar`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{displayedInitial}</span>
              )}
            </div>

            <div>
              <p className="text-sm font-semibold text-foreground">{fullName}</p>
              <p className="text-xs text-muted-foreground">{email}</p>
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              <Pencil className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {notice && (
          <p role="status" className="text-xs text-warning">
            {notice}
          </p>
        )}

        {isEditing && (
          <div className="space-y-4 rounded-lg border border-border bg-background/40 p-4">
            <div className="space-y-1.5">
              <label htmlFor="profile-full-name" className="text-xs font-medium text-foreground">
                Full Name
              </label>
              <input
                id="profile-full-name"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={60}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-xs text-foreground focus:border-ring focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-foreground">Avatar Image</span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  aria-label="Upload avatar image"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <Camera className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Choose Image</span>
                </button>
                {draftAvatar && (
                  <button
                    type="button"
                    onClick={() => setDraftAvatar(null)}
                    className="rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    Remove
                  </button>
                )}
                <span className="text-[11px] text-muted-foreground">
                  PNG, JPEG, WebP · Max 2 MB
                </span>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={cancelEditing}
                className="rounded-lg border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Account Information */}
      <div className="space-y-3 border-t border-border pt-5">
        <h3 className="text-xs font-semibold text-foreground">Account Information</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-background/40 p-3.5">
            <p className="text-[11px] text-muted-foreground">Account Type</p>
            <p className="mt-1 text-xs font-semibold text-foreground">{accountType}</p>
          </div>
          <div className="rounded-lg border border-border bg-background/40 p-3.5">
            <p className="text-[11px] text-muted-foreground">Member Since</p>
            <p className="mt-1 text-xs font-semibold text-foreground">{memberSince}</p>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Account information is currently local demo data and is not synced to a backend.
        </p>
      </div>
    </div>
  );
}
