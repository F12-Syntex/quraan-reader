import { useUi } from '@/lib/store/ui';

/**
 * Where the settings sheet opens (LAYOUT_PLAN §1.8): Aa on the reader opens it at Reading (the
 * top); the gear on the other tabs opens it scrolled to Data (backup and persistence), because off
 * the reader that is what you came for. `useUi().setSettingsOpen(true)` still opens it at the top.
 */
export type SettingsSection = 'reading' | 'data';

let pending: SettingsSection = 'reading';

export function openSettings(section: SettingsSection = 'reading'): void {
  pending = section;
  useUi.getState().setSettingsOpen(true);
}

/** Read once by the sheet as it opens; resets to Reading so the next plain open starts at the top. */
export function takeSettingsSection(): SettingsSection {
  const s = pending;
  pending = 'reading';
  return s;
}
