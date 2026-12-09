import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { TOTAL_PAGES } from './meta';
import type { PageData, SurahData, VerseKey, Word } from './types';

export type Loadable<T> = { data?: T; error?: Error; loading: boolean; retry(): void };
export interface FullVerse { k: VerseKey; words: Word[]; tr: string }   // complete verse, incl. end marker

type Entry<T> = { data?: T; error?: Error; loading: boolean };
const PENDING: Entry<never> = { loading: true };

/**
 * A keyed static-JSON resource: in-memory LRU of loaded values, in-flight request dedupe, and a
 * per-key subscription so hooks re-render when their key changes state. Keys with live
 * subscribers are never evicted.
 */
class Resource<T> {
  private entries = new Map<number, Entry<T>>(); // insertion order = LRU order (oldest first)
  private inflight = new Map<number, Promise<T>>();
  private listeners = new Map<number, Set<() => void>>();

  constructor(
    private readonly url: (n: number) => string,
    private readonly validKey: (n: number) => boolean,
    private readonly max: number,
  ) {}

  get(n: number): Entry<T> {
    return this.entries.get(n) ?? PENDING;
  }

  subscribe(n: number, cb: () => void): () => void {
    let set = this.listeners.get(n);
    if (!set) this.listeners.set(n, (set = new Set()));
    set.add(cb);
    return () => {
      set.delete(cb);
      if (set.size === 0) this.listeners.delete(n);
    };
  }

  private emit(n: number): void {
    this.listeners.get(n)?.forEach((cb) => cb());
  }

  private setEntry(n: number, e: Entry<T>): void {
    this.entries.delete(n);
    this.entries.set(n, e);
    this.emit(n);
  }

  private evict(): void {
    for (const [k, e] of this.entries) {
      if (this.entries.size <= this.max) break;
      if (e.loading || this.listeners.has(k)) continue;
      this.entries.delete(k);
    }
  }

  load(n: number): Promise<T> {
    if (!this.validKey(n)) return Promise.reject(new RangeError(`Invalid key ${n}`));
    const e = this.entries.get(n);
    if (e?.data !== undefined) {
      // touch (LRU) without notifying: the snapshot object is unchanged
      this.entries.delete(n);
      this.entries.set(n, e);
      return Promise.resolve(e.data);
    }
    const running = this.inflight.get(n);
    if (running) return running;
    if (e?.error || !e) this.setEntry(n, { loading: true });
    const p = (async () => {
      const res = await fetch(this.url(n));
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${this.url(n)}`);
      return (await res.json()) as T;
    })().then(
      (data) => {
        this.inflight.delete(n);
        this.setEntry(n, { data, loading: false });
        this.evict();
        return data;
      },
      (err: unknown) => {
        this.inflight.delete(n);
        const error = err instanceof Error ? err : new Error(String(err));
        this.setEntry(n, { error, loading: false });
        throw error;
      },
    );
    this.inflight.set(n, p);
    return p;
  }

  /** Starts a load and swallows the rejection (state is still recorded for subscribers). */
  ensure(n: number): void {
    if (!this.validKey(n)) return;
    const e = this.entries.get(n);
    if (e?.data !== undefined || e?.error || this.inflight.has(n)) return;
    this.load(n).catch(() => {});
  }

  retry(n: number): void {
    if (!this.validKey(n) || this.inflight.has(n)) return;
    const e = this.entries.get(n);
    if (e?.data !== undefined) return;
    this.load(n).catch(() => {});
  }
}

const pages = new Resource<PageData>(
  (p) => `/data/page/${p}.json`,
  (p) => Number.isInteger(p) && p >= 1 && p <= TOTAL_PAGES,
  12,
);
const surahs = new Resource<SurahData>(
  (s) => `/data/surah/${s}.json`,
  (s) => Number.isInteger(s) && s >= 1 && s <= 114,
  6,
);

export function fetchPage(p: number): Promise<PageData> {
  return pages.load(p);
}

export function fetchSurah(s: number): Promise<SurahData> {
  return surahs.load(s);
}

export function prefetchPage(p: number): void {
  pages.ensure(p);
}

const NONE: Entry<never> = { loading: false };

/** Subscribes to one key of a resource; `n === null` means "not needed" (not loading, no data). */
function useEntry<T>(res: Resource<T>, n: number | null): Entry<T> {
  const subscribe = useCallback((cb: () => void) => (n === null ? () => {} : res.subscribe(n, cb)), [res, n]);
  const snapshot = useCallback(() => (n === null ? (NONE as Entry<T>) : res.get(n)), [res, n]);
  const entry = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => {
    if (n !== null) res.ensure(n);
  }, [res, n]);
  return entry;
}

function useLoadable<T>(res: Resource<T>, n: number): Loadable<T> {
  const e = useEntry(res, n);
  const retry = useCallback(() => res.retry(n), [res, n]);
  return useMemo(() => ({ data: e.data, error: e.error, loading: e.loading, retry }), [e, retry]);
}

export function usePage(p: number): Loadable<PageData> {
  return useLoadable(pages, p);
}

export function useSurah(s: number): Loadable<SurahData> {
  return useLoadable(surahs, s);
}

/** Assembles complete verses for the given keys from consecutive loaded pages. */
function assemble(keys: VerseKey[], loaded: PageData[]): FullVerse[] {
  const map = new Map<VerseKey, FullVerse>();
  for (const pg of loaded) {
    for (const v of pg.verses) {
      if (!keys.includes(v.k)) continue;
      let fv = map.get(v.k);
      if (!fv) map.set(v.k, (fv = { k: v.k, words: [], tr: v.tr }));
      fv.words.push(...pg.words.slice(v.from, v.to));
    }
  }
  return keys.map((k) => map.get(k)).filter((v): v is FullVerse => v !== undefined);
}

/** Which verses page p contributes, and which neighbour pages are needed to complete them. */
function planPage(p: number, data: PageData | undefined): { keys: VerseKey[]; needPrev: boolean; needNext: boolean } {
  if (!data) return { keys: [], needPrev: false, needNext: false };
  const starts = data.verses.filter((v) => !v.cont);
  const covering = starts.length === 0 ? data.verses[0] : undefined;
  const last = covering ?? starts[starts.length - 1];
  return {
    keys: covering ? [covering.k] : starts.map((v) => v.k),
    needPrev: covering !== undefined && p > 1,
    needNext: last?.more === 1 && p < TOTAL_PAGES,
  };
}

/**
 * Verses whose first word is on page p (loading p+1 to complete a `more` verse). If none start
 * on p, returns the verse covering p (loading p-1 for its start). Never an empty array on success.
 */
export function usePageVerses(p: number): Loadable<FullVerse[]> {
  const cur = useEntry(pages, p);
  const { needPrev, needNext } = planPage(p, cur.data);
  const prevEntry = useEntry(pages, needPrev ? p - 1 : null);
  const nextEntry = useEntry(pages, needNext ? p + 1 : null);

  const retry = useCallback(() => {
    pages.retry(p);
    if (needPrev) pages.retry(p - 1);
    if (needNext) pages.retry(p + 1);
  }, [p, needPrev, needNext]);

  return useMemo(() => {
    const parts = [cur, prevEntry, nextEntry];
    const error = parts.find((e) => e.error)?.error;
    if (error) return { error, loading: false, retry };
    if (parts.some((e) => e.loading) || !cur.data) return { loading: true, retry };
    const { keys } = planPage(p, cur.data);
    const loaded = [prevEntry.data, cur.data, nextEntry.data].filter((x): x is PageData => x !== undefined);
    const verses = assemble(keys, loaded);
    if (verses.length === 0) return { error: new Error(`No verses on page ${p}`), loading: false, retry };
    return { data: verses, loading: false, retry };
  }, [cur, prevEntry, nextEntry, retry, p]);
}
