'use client';

import { createContext, useContext } from 'react';
import { useActiveSession, useSessionWordKeys } from '@/lib/db/hooks';
import type { WordKey } from '@/lib/quran/types';

const EMPTY: Set<WordKey> = new Set();
const ActiveSessionWordsContext = createContext<Set<WordKey>>(EMPTY);

/** Provides the set of words marked in the active session (drives WordToken `data-s`). */
export function ActiveSessionWords({ children }: { children: React.ReactNode }): React.JSX.Element {
  const active = useActiveSession();
  const keys = useSessionWordKeys(active?.id ?? null);
  return <ActiveSessionWordsContext.Provider value={keys}>{children}</ActiveSessionWordsContext.Provider>;
}

/** Words marked in the active session; empty outside a session or outside the provider. */
export function useActiveSessionWords(): Set<WordKey> {
  return useContext(ActiveSessionWordsContext);
}
