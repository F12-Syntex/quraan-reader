'use client';

import { useState } from 'react';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import type { VerseKey } from '@/lib/quran/types';
import { useUi } from '@/lib/store/ui';
import { AyahSheetBody } from './AyahSheetBody';
import { useMediaQuery } from './useMediaQuery';

/**
 * Meaning of one ayah, driven by `useUi().ayahSheet`: a bottom drawer on phones, a right sheet
 * from 768 px. The last verse stays rendered while the sheet animates closed.
 */
export function AyahSheet(): React.JSX.Element {
  const current = useUi((s) => s.ayahSheet);
  const closeAyah = useUi((s) => s.closeAyah);
  const [shown, setShown] = useState<VerseKey | null>(current);
  if (current !== null && current !== shown) setShown(current);
  const desktop = useMediaQuery('(min-width: 768px)');
  const open = current !== null;
  const onOpenChange = (o: boolean) => {
    if (!o) closeAyah();
  };

  if (desktop) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[30rem]" data-ayah-sheet>
          {shown && (
            <AyahSheetBody verseKey={shown} Title={SheetTitle} Description={SheetDescription} onDone={closeAyah} closeInset />
          )}
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[88dvh]" data-ayah-sheet>
        {shown && <AyahSheetBody verseKey={shown} Title={DrawerTitle} Description={DrawerDescription} onDone={closeAyah} />}
      </DrawerContent>
    </Drawer>
  );
}
