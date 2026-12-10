'use client';

import { SurahName } from '@/components/quran/SurahName';
import { SURAHS } from '@/lib/quran/meta';
import { cn } from '@/lib/utils';

export const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';

/**
 * A surah's opening in the verse column (F061, LAYOUT_PLAN §3.2): the calligraphic name in a quiet
 * frame, one meta line, then the basmala (not for Al-Fatihah, where it is verse 1, nor for
 * At-Tawbah) in Uthmanic Hafs. A hairline separates surahs; verses within a surah have none.
 */
export function SurahHeading({ surah, first }: { surah: number; first: boolean }): React.JSX.Element {
  const meta = SURAHS[surah - 1];
  return (
    <header className={cn('flex flex-col items-center pb-3 text-center', first ? 'pt-3' : 'mt-6 border-t border-separator pt-9')} data-surah-heading={surah}>
      <div className="flex h-14 min-w-44 items-center justify-center rounded-[var(--radius-lg)] px-6 shadow-[inset_0_0_0_0.5px_var(--separator),inset_0_0_0_3px_var(--paper),inset_0_0_0_3.5px_var(--separator)]">
        <SurahName id={surah} className="text-[2.5rem] text-label" />
      </div>
      <p className="mt-2.5 text-caption-1 font-semibold tracking-[0.08em] text-label-secondary uppercase">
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
          className="mt-4 font-uthmani leading-[2] text-label"
          style={{ fontSize: 'calc(clamp(1.45rem, 4.6vw, 1.9rem) * var(--verse-scale, 1))' }}
        >
          {BASMALA}
        </p>
      )}
    </header>
  );
}
