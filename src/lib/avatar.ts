"use client";

import { useMemo, useSyncExternalStore } from "react";
import { DEFAULT_AVATAR, decodeAvatar, encodeAvatar, type AvatarChoice } from "@/lib/avatarOptions";
import { AVATAR_KEY } from "@/lib/syncMerge";
import { markDirty } from "@/lib/sync";

/** Also fired by the sync layer when another device's data arrives or the student signs out. */
const EVENT = "brainsoma:learning-updated";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readRaw(): string | null {
  try { return localStorage.getItem(AVATAR_KEY); } catch { return null; }
}

function parse(raw: string | null): AvatarChoice | null {
  if (raw === null) return null;
  try { return decodeAvatar(JSON.parse(raw)); } catch { return null; }
}

export function saveAvatar(choice: AvatarChoice) {
  try {
    localStorage.setItem(AVATAR_KEY, JSON.stringify(encodeAvatar(choice)));
    markDirty(AVATAR_KEY);
    window.dispatchEvent(new Event(EVENT));
  } catch { /* storage unavailable */ }
}

/** The student's avatar, kept in step everywhere it is shown. `chosen` is false while it is the default. */
export function useAvatar(): { avatar: AvatarChoice; chosen: boolean } {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return useMemo(() => {
    const saved = parse(raw);
    return { avatar: saved ?? DEFAULT_AVATAR, chosen: saved !== null };
  }, [raw]);
}
