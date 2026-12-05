"use client";

import { formatDate } from "@/features/administration/demo-data";
import { usePreferences } from "./local-preferences";

export function WorkspaceLabel() {
  return <span>{usePreferences().general.workspaceLabel}</span>;
}

export function PreferredDate({ value, withTime = false }: { value: string; withTime?: boolean }) {
  const { general } = usePreferences();
  return <time dateTime={value}>{formatDate(value, withTime, general.dateStyle)}</time>;
}
