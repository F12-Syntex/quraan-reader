'use client';

import { SurahName } from '@/components/quran/SurahName';
import { SURAHS } from '@/lib/quran/meta';
import { cn } from '@/lib/utils';

export const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';

/**
 * Quiet surah header: a hairline above and below, the calligraphic name centred between them.
 * Sized in `em` of the surrounding Arabic so it scales with the page.
 */
export function SurahHeader({ surah, className }: { surah: number; className?: string }): React.JSX.Element {
  const meta = SURAHS[surah - 1];
  return (
    <div
      className={cn('relative flex w-full items-center justify-center', className)}
      data-slot="surah"
      data-surah={surah}
      dir="rtl"
    >
      <span aria-hidden className="absolute inset-x-0 top-[0.12em] h-px bg-foreground/[0.18]" />
      <span aria-hidden className="absolute inset-x-0 bottom-[0.12em] h-px bg-foreground/[0.18]" />
      <SurahName id={surah} className="relative block text-[1.32em] leading-none text-foreground/90" />
      {meta && <span className="sr-only">{`${meta.name}, ${meta.verses} verses`}</span>}
    </div>
  );
}

/** The basmala before a surah, set in Uthmanic Hafs (never a page glyph font). */
export function BasmalaLine({ className }: { className?: string }): React.JSX.Element {
  return (
    <div className={cn('flex w-full items-center justify-center font-uthmani', className)} data-slot="basmala" dir="rtl" lang="ar">
      <span className="whitespace-nowrap leading-none">{BASMALA}</span>
    </div>
  );
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** 50 -> "٥٠" (the mushaf page number in the footer). */
export function toArabicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}
