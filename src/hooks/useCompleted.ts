"use client";

/* Progress lives in localStorage, so it is only read after mount. */
import { useEffect, useState } from "react";
import { readAllProgress } from "@/lib/progress";

const EVENTS = ["brainsoma:learning-updated", "focus", "pageshow"];

/** Ids of every question the student has answered, kept up to date as they study or sync. */
export function useCompleted(): Set<string> {
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  useEffect(() => {
    const refresh = () => setCompleted(readAllProgress().completed);
    refresh();
    EVENTS.forEach((name) => window.addEventListener(name, refresh));
    return () => EVENTS.forEach((name) => window.removeEventListener(name, refresh));
  }, []);
  return completed;
}
