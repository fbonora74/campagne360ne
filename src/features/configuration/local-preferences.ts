"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parsePreferences } from "./preferences";
import type { Preferences } from "./preferences";

const key = "campagne360ne.preferences.v1";
const changed = "campagne360ne:preferences";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(changed, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(changed, listener);
  };
}

function snapshot() {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function serverSnapshot() {
  return null;
}

export function usePreferences() {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return useMemo(() => parsePreferences(raw), [raw]);
}

export function savePreferences(update: (current: Preferences) => Preferences) {
  try {
    const next = update(parsePreferences(snapshot()));
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(changed));
    return true;
  } catch {
    return false;
  }
}
