'use client';

import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useUi } from '@/lib/store/ui';
import { SettingsPanel } from './SettingsPanel';
import { useIsDesktop } from './useIsDesktop';

const TITLE = 'Reading settings';
const DESCRIPTION = 'Changes apply as you make them.';

/** The "Aa" sheet: bottom Drawer on phones, right Sheet from 768 px. Driven by useUi().settingsOpen. */
export function SettingsSheet(): React.JSX.Element {
  const open = useUi((s) => s.settingsOpen);
  const setOpen = useUi((s) => s.setSettingsOpen);
  const desktop = useIsDesktop();

  if (desktop) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 bg-card sm:max-w-sm" data-settings-sheet>
          <SheetHeader className="px-6 pt-6 pb-2">
            <SheetTitle className="text-base">{TITLE}</SheetTitle>
            <SheetDescription className="text-[0.8rem]">{DESCRIPTION}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-4 pb-10">
            <SettingsPanel />
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerContent className="bg-card data-[vaul-drawer-direction=bottom]:max-h-[88dvh]" data-settings-sheet>
        <DrawerHeader className="px-5 pt-3 pb-1 text-left!">
          <DrawerTitle className="text-base">{TITLE}</DrawerTitle>
          <DrawerDescription className="text-[0.8rem]">{DESCRIPTION}</DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          <SettingsPanel />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
