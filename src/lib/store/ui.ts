import { create, type StoreApi, type UseBoundStore } from 'zustand';
import type { VerseKey, WordKey } from '@/lib/quran/types';

/** Transient UI state shared across features (not persisted). */
export interface UiState {
  ayahSheet: VerseKey | null; openAyah(k: VerseKey): void; closeAyah(): void;
  settingsOpen: boolean; setSettingsOpen(v: boolean): void;
  jumpOpen: boolean; setJumpOpen(v: boolean): void;
  startSessionOpen: boolean; setStartSessionOpen(v: boolean): void;
  rangeAnchor: WordKey | null; setRangeAnchor(k: WordKey | null): void;
}

export const useUi: UseBoundStore<StoreApi<UiState>> = create<UiState>()((set) => ({
  ayahSheet: null,
  openAyah: (k) => set({ ayahSheet: k }),
  closeAyah: () => set({ ayahSheet: null }),
  settingsOpen: false,
  setSettingsOpen: (v) => set({ settingsOpen: v }),
  jumpOpen: false,
  setJumpOpen: (v) => set({ jumpOpen: v }),
  startSessionOpen: false,
  setStartSessionOpen: (v) => set({ startSessionOpen: v }),
  rangeAnchor: null,
  setRangeAnchor: (k) => set({ rangeAnchor: k }),
}));
