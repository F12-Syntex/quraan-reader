'use client';

import { SURAHS } from '@/lib/quran/meta';
import { cn } from '@/lib/utils';

/**
 * Calligraphic surah name from the surah-names font: the zero-padded id ("002") is a ligature
 * for the name glyph (see src/lib/fonts/NOTES.md §3).
 */
export function SurahName({ id, className }: { id: number; className?: string }): React.JSX.Element {
  const meta = SURAHS[id - 1];
  return (
    <span
      className={cn('font-surah-names leading-none', className)}
      translate="no"
      role="img"
      aria-label={meta ? `Surah ${meta.name}` : `Surah ${id}`}
      title={meta?.name}
    >
      {String(id).padStart(3, '0')}
    </span>
  );
}
