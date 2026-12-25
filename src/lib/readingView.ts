"use client";

import { useSyncExternalStore } from "react";
import { READING_ATTRIBUTE, READING_VIEW_KEY } from "@/lib/readingViewScript";

/*
 * The dyslexia-friendly view is an attribute on <html> that globals.css responds to. The choice stays on
 * this device: it is never uploaded, and it survives signing out so the sign-in page stays readable.
 */
const EVENT = "brainsoma:reading-view";

const isOn = () => document.documentElement.getAttribute(READING_ATTRIBUTE) === "on";

function apply(on: boolean) {
  if (on) document.documentElement.setAttribute(READING_ATTRIBUTE, "on");
  else document.documentElement.removeAttribute(READING_ATTRIBUTE);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  // Another tab switched it, or cleared all storage (key is null).
  const onStorage = (event: StorageEvent) => {
    if (event.key === READING_VIEW_KEY || event.key === null) apply(event.newValue === "on");
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function setReadingView(on: boolean) {
  try {
    if (on) localStorage.setItem(READING_VIEW_KEY, "on");
    else localStorage.removeItem(READING_VIEW_KEY);
  } catch { /* storage unavailable: it still applies until the page is reloaded */ }
  apply(on);
}

export const useReadingView = () => useSyncExternalStore(subscribe, isOn, () => false);
