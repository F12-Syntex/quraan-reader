'use client';

import { SurahName } from '@/components/quran/SurahName';
import { SURAHS } from '@/lib/quran/meta';

export const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';

/**
 * Quiet surah opening before a surah's first verse: the calligraphic name between two hairlines,
 * a one-line English caption, then the basmala (not for Al-Fatihah, where it is verse 1, nor for
 * At-Tawbah) in Uthmanic Hafs.
 */
export function SurahHeading({ surah, first }: { surah: number; first: boolean }): React.JSX.Element {
  const meta = SURAHS[surah - 1];
  return (
    <header className={first ? 'pt-2 pb-4' : 'pt-14 pb-4'} data-surah-heading={surah}>
      <div className="flex items-center justify-center border-y border-border py-3 sm:py-4">
        <SurahName id={surah} className="text-[2.6rem] text-foreground sm:text-[3rem]" />
      </div>
      <p className="mt-3 text-center text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
        {meta.name}
        <span className="px-1.5" aria-hidden="true">
          ·
        </span>
        {meta.meaning}
        <span className="px-1.5" aria-hidden="true">
          ·
        </span>
        <span className="tabular-nums">{meta.verses}</span> verses
      </p>
      {meta.basmala && (
        <p
          dir="rtl"
          lang="ar"
          translate="no"
          className="mt-8 text-center font-uthmani leading-[2]"
          style={{ fontSize: 'calc(clamp(1.45rem, 4.6vw, 2rem) * var(--verse-scale, 1))' }}
        >
          {BASMALA}
        </p>
      )}
    </header>
  );
}
