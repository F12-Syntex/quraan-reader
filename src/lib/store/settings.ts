import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Layout, Script } from '@/lib/quran/types';

export interface Settings {
  script: Script;                 // default 'uthmani'
  layout: Layout;                 // default 'mushaf'
  fontScale: number;              // 0.8..1.6 step 0.1, default 1
  showTranslation: boolean;       // default true  (verse view)
  showWordByWord: boolean;        // default false (verse view)
  mistakeOverlay: 'off' | 'subtle' | 'full';   // default 'full'
  lastPage: number;               // default 1
}

type SettingsStore = Settings & { set<K extends keyof Settings>(k: K, v: Settings[K]): void };

export const DEFAULT_SETTINGS: Settings = {
  script: 'uthmani',
  layout: 'mushaf',
  fontScale: 1,
  showTranslation: true,
  showWordByWord: false,
  mistakeOverlay: 'full',
  lastPage: 1,
};

const SCRIPTS: readonly Script[] = ['uthmani', 'tajweed', 'indopak'];
const LAYOUTS: readonly Layout[] = ['mushaf', 'verses'];
const OVERLAYS: readonly Settings['mistakeOverlay'][] = ['off', 'subtle', 'full'];

function oneOf<T>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

/** Coerces anything read from storage into valid settings (unknown keys dropped, bad values defaulted). */
export function sanitizeSettings(input: unknown): Settings {
  const s = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  const scale = typeof s.fontScale === 'number' && Number.isFinite(s.fontScale) ? s.fontScale : d.fontScale;
  const page = typeof s.lastPage === 'number' && Number.isFinite(s.lastPage) ? Math.trunc(s.lastPage) : d.lastPage;
  return {
    script: oneOf(s.script, SCRIPTS, d.script),
    layout: oneOf(s.layout, LAYOUTS, d.layout),
    fontScale: Math.round(Math.min(1.6, Math.max(0.8, scale)) * 10) / 10,
    showTranslation: typeof s.showTranslation === 'boolean' ? s.showTranslation : d.showTranslation,
    showWordByWord: typeof s.showWordByWord === 'boolean' ? s.showWordByWord : d.showWordByWord,
    mistakeOverlay: oneOf(s.mistakeOverlay, OVERLAYS, d.mistakeOverlay),
    lastPage: Math.min(604, Math.max(1, page)),
  };
}

export const useSettings: UseBoundStore<StoreApi<SettingsStore>> = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (k, v) => set((s) => sanitizeSettings({ ...pickSettings(s), [k]: v })),
    }),
    {
      name: 'hifz-settings',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => pickSettings(s),
      // v1 is the first version; future versions map older shapes here.
      migrate: (persisted) => sanitizeSettings(persisted),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
    },
  ),
);

function pickSettings(s: Settings): Settings {
  return {
    script: s.script,
    layout: s.layout,
    fontScale: s.fontScale,
    showTranslation: s.showTranslation,
    showWordByWord: s.showWordByWord,
    mistakeOverlay: s.mistakeOverlay,
    lastPage: s.lastPage,
  };
}
