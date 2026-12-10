'use client';

import { useState } from 'react';
import { Sheet } from '@/components/system';
import { juzOfPage, pageOfVerse, parseVerseKey, SURAHS } from '@/lib/quran/meta';
import type { VerseKey } from '@/lib/quran/types';
import { useUi } from '@/lib/store/ui';
import { AyahSheetBody, AyahSheetFooter } from './AyahSheetBody';

/**
 * Meaning of one ayah (F090-F095, LAYOUT_PLAN §3.4), driven by `useUi().ayahSheet`: the system
 * Sheet, an inset bottom sheet on phones and a 360 px right inspector from 768 px that starts under
 * the top band (non-modal there, so the page stays readable beside it). Its header names the surah,
 * the key, the meaning, the juz and the page; the footer pins Go to verse and Copy translation. The
 * last verse stays rendered while the sheet animates closed.
 *
 * The phone sheet fits its content (up to 88 % of the screen) rather than opening at a medium
 * detent: a detent would push the pinned footer below the screen edge.
 */
export function AyahSheet(): React.JSX.Element {
  const current = useUi((s) => s.ayahSheet);
  const closeAyah = useUi((s) => s.closeAyah);
  const [shown, setShown] = useState<VerseKey | null>(current);
  if (current !== null && current !== shown) setShown(current);
  const open = current !== null;
  const { surah } = shown ? parseVerseKey(shown) : { surah: 1 };
  const meta = SURAHS[surah - 1];
  const page = shown ? pageOfVerse(shown) : 1;

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) closeAyah();
      }}
      title={shown ? `${meta.name} ${shown}` : 'Verse'}
      subtitle={shown ? `${meta.meaning} · Juz ${juzOfPage(page)} · Page ${page}` : undefined}
      description={shown ? `Meaning and words of verse ${shown}` : undefined}
      desktop="inspector"
      data={{ 'data-ayah-sheet': true }}
      footer={shown ? <AyahSheetFooter verseKey={shown} onDone={closeAyah} /> : undefined}
    >
      {shown && <AyahSheetBody verseKey={shown} />}
    </Sheet>
  );
}
