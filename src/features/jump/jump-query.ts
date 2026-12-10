import { readerHref } from '@/lib/nav';
import { isVerseKey, JUZS, parseVerseKey, SURAHS, TOTAL_PAGES } from '@/lib/quran/meta';
import type { VerseKey } from '@/lib/quran/types';

export type JumpAction = 'start' | 'theme' | 'layout';
export type JumpGroup = 'Go to' | 'Surahs' | 'Pages' | 'Actions';

export interface JumpResult {
  id: string;                 // unique cmdk value
  group: JumpGroup;
  label: string;
  hint?: string;
  arabic?: string;            // plain Arabic surah name (Unicode text, not the glyph font)
  run: { href: string } | { action: JumpAction };
}

const ARTICLE = /^(al|an|ash|at|az|ad|adh|ar|as|ath)-/i;

/** Lower-case, strip diacritics (Latin and Arabic), unify Arabic letter variants, drop punctuation/spaces. */
export function normalize(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[ـ]/g, '')            // tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

interface SurahIndex { id: number; name: string; bare: string; meaning: string[]; meaningAll: string; arabic: string }

const INDEX: SurahIndex[] = SURAHS.map((s) => ({
  id: s.id,
  name: normalize(s.name),
  bare: normalize(s.name.replace(ARTICLE, '')),
  meaning: s.meaning.split(/\s+/).map(normalize).filter(Boolean),
  meaningAll: normalize(s.meaning),
  arabic: normalize(s.nameAr).replace(/^ال/, ''),
}));

function surahResult(id: number, label?: string): JumpResult {
  const s = SURAHS[id - 1];
  return {
    id: `surah-${id}`,
    group: 'Surahs',
    label: label ?? `${id}. ${s.name}`,
    hint: `${s.meaning} · p. ${s.page}`,
    arabic: s.nameAr,
    // the surah's first verse, not its first page: most surahs start mid-page (F8)
    run: { href: readerHref({ verse: `${id}:1` }) },
  };
}

/** Common transliterations the names in the data do not match (normalised spellings). */
const SURAH_ALIASES: Record<string, number> = {
  yaseen: 36, yasin: 36, yaasin: 36, yaaseen: 36, yasien: 36,
  fatiha: 1, fatihah: 1, baqara: 2, imran: 3, aleimran: 3, nisa: 4, maida: 5, maidah: 5, anam: 6, araf: 7,
  tawba: 9, taubah: 9, tauba: 9, kahaf: 18, maryam: 19, taha: 20, nur: 24, noor: 24, furqan: 25,
  sajda: 32, sajdah: 32, rahman: 55, rehman: 55, waqia: 56, waqiah: 56, waqiya: 56, hadid: 57,
  mulk: 67, tabarak: 67, muzzammil: 73, muzammil: 73, muddathir: 74, naba: 78, ikhlas: 112,
  falaq: 113, nas: 114, naas: 114,
};
const JUZ_ALIASES: Record<string, number> = { amma: 30, juzamma: 30, tabarakjuz: 29, juztabarak: 29, qadsami: 28, juzqadsami: 28 };

function scoreSurah(e: SurahIndex, q: string): number {
  if (!q) return 0;
  if (SURAH_ALIASES[q] === e.id) return 90;
  if (e.bare === q || e.name === q) return 100;
  if (e.bare.startsWith(q) || e.name.startsWith(q)) return 80;
  const qa = q.replace(/^ال/, '');
  if (qa && e.arabic === qa) return 95;
  if (qa && e.arabic.startsWith(qa)) return 75;
  if (e.name.includes(q)) return 60;
  if (qa && e.arabic.includes(qa)) return 55;
  if (e.meaning.some((w) => w === q)) return 50;
  if (e.meaning.some((w) => w.startsWith(q))) return 40;
  if (q.length >= 3 && e.meaningAll.includes(q)) return 30;
  return 0;
}

const SCREENS: JumpResult[] = [
  { id: 'screen-progress', group: 'Pages', label: 'Progress', hint: 'Streak, calendar and recent sessions', run: { href: '/progress' } },
  { id: 'screen-mistakes', group: 'Pages', label: 'Mistakes', hint: 'Every word you missed, and the map', run: { href: '/mistakes' } },
  { id: 'screen-sessions', group: 'Pages', label: 'Sessions', hint: 'Recitation history', run: { href: '/sessions' } },
];

const ACTIONS: (JumpResult & { keywords: string[] })[] = [
  { id: 'action-start', group: 'Actions', label: 'Start recitation', hint: 'Choose a surah, pages or juz', run: { action: 'start' }, keywords: ['session', 'memorise', 'memorize', 'hifz', 'begin'] },
  { id: 'action-theme', group: 'Actions', label: 'Toggle theme', hint: 'Light / dark', run: { action: 'theme' }, keywords: ['dark', 'light', 'night', 'mode'] },
  { id: 'action-layout', group: 'Actions', label: 'Switch layout', hint: 'Mushaf / verse by verse', run: { action: 'layout' }, keywords: ['mushaf', 'verses', 'verse by verse', 'translation', 'view'] },
];

function matchesText(q: string, ...texts: string[]): boolean {
  return texts.some((t) => normalize(t).includes(q));
}

function pageResult(p: number): JumpResult {
  return { id: `page-${p}`, group: 'Go to', label: `Go to page ${p}`, run: { href: readerHref({ page: p }) } };
}

function juzResult(j: number): JumpResult {
  const juz = JUZS[j - 1];
  return {
    id: `juz-${j}`,
    group: 'Go to',
    label: `Juz ${j}`,
    hint: `Starts at ${juz.verse} · p. ${juz.page}`,
    run: { href: readerHref({ verse: juz.verse }) },
  };
}

function verseResult(k: VerseKey): JumpResult {
  const { surah } = parseVerseKey(k);
  return {
    id: `verse-${k}`,
    group: 'Go to',
    label: `Go to verse ${k}`,
    hint: SURAHS[surah - 1].name,
    run: { href: readerHref({ verse: k }) },
  };
}

/**
 * Results for the jump palette, in display order (the first one is what Enter runs).
 *  - "2:255" → verse;  "p 50" / "page 50" → page;  "j 30" / "juz 30" → juz
 *  - bare number → page N, then surah N
 *  - text → surahs ranked by name / Arabic name / meaning, plus matching screens and actions
 *  - empty → every surah, the screens and the actions
 */
export function searchJump(raw: string): JumpResult[] {
  const query = raw.trim();
  if (!query) return [...ACTIONS, ...SCREENS, ...SURAHS.map((s) => surahResult(s.id))];

  const verse = /^(\d{1,3})\s*[:.]\s*(\d{1,3})$/.exec(query);
  if (verse) {
    const k = `${Number(verse[1])}:${Number(verse[2])}`;
    return isVerseKey(k) ? [verseResult(k)] : [];
  }

  const page = /^(?:p|pg|page)\.?\s*(\d{1,4})$/i.exec(query);
  if (page) {
    const p = Number(page[1]);
    return p >= 1 && p <= TOTAL_PAGES ? [pageResult(p)] : [];
  }

  const juz = /^(?:j|juz|para)\.?\s*(\d{1,3})$/i.exec(query);
  if (juz) {
    const j = Number(juz[1]);
    return j >= 1 && j <= JUZS.length ? [juzResult(j)] : [];
  }

  if (/^\d{1,4}$/.test(query)) {
    const n = Number(query);
    const out: JumpResult[] = [];
    if (n >= 1 && n <= TOTAL_PAGES) out.push(pageResult(n));
    if (n >= 1 && n <= SURAHS.length) out.push(surahResult(n, `Surah ${n} · ${SURAHS[n - 1].name}`));
    return out;
  }

  const q = normalize(query);
  if (!q) return [];
  const juzAlias = JUZ_ALIASES[q];
  if (juzAlias) return [juzResult(juzAlias)];
  const surahs = INDEX.map((e) => ({ e, score: scoreSurah(e, q) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.e.id - b.e.id)
    .map((x) => surahResult(x.e.id));
  const screens = SCREENS.filter((r) => matchesText(q, r.label));
  const actions = ACTIONS.filter((r) => matchesText(q, r.label, ...r.keywords));
  return [...surahs, ...screens, ...actions];
}
