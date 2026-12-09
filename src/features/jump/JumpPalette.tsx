'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Command, CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { readerHref } from '@/lib/nav';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import { searchJump, type JumpGroup, type JumpResult } from './jump-query';

const GROUP_ORDER: JumpGroup[] = ['Go to', 'Actions', 'Pages', 'Surahs'];
const TEXT_ORDER: JumpGroup[] = ['Go to', 'Surahs', 'Pages', 'Actions'];

function isEditable(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  if (t.isContentEditable) return true;
  const tag = t.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/** Palette contents. Mounted only while the dialog is open, so the query resets on every close. */
function PaletteBody({ onRun }: { onRun(r: JumpResult): void }): React.JSX.Element {
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchJump(query), [query]);
  const [selected, setSelected] = useState(() => results[0]?.id ?? '');

  const onQuery = (v: string) => {
    setQuery(v);
    setSelected(searchJump(v)[0]?.id ?? '');
  };

  const order = query.trim() ? TEXT_ORDER : GROUP_ORDER;
  const groups = order
    .map((g) => ({ group: g, items: results.filter((r) => r.group === g) }))
    .filter((g) => g.items.length > 0);
  // keep Enter's target equal to what is drawn first
  const firstDrawn = groups[0]?.items[0]?.id ?? '';
  const value = results.some((r) => r.id === selected) ? selected : firstDrawn;

  return (
    // vimBindings off: cmdk would otherwise eat Ctrl+K (and Ctrl+J/N/P) as list navigation
    <Command shouldFilter={false} vimBindings={false} value={value} onValueChange={setSelected} loop className="bg-card" data-jump-palette>
      <CommandInput
        value={query}
        onValueChange={onQuery}
        placeholder="Surah, 2:255, p 50, j 30…"
        aria-label="Jump to"
        className="h-10 text-[0.95rem]"
      />
      <CommandList className="max-h-[min(24rem,60dvh)] px-1 pb-1">
        {groups.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground" data-jump-empty>
            Nothing matches “{query.trim()}”.
          </p>
        )}
        {groups.map(({ group, items }) => (
          <CommandGroup key={group} heading={group}>
            {items.map((r) => (
              <CommandItem
                key={r.id}
                value={r.id}
                onSelect={() => onRun(r)}
                className="min-h-10 gap-3 rounded-md px-2.5 [&>svg:last-child]:hidden"
                data-jump-item={r.id}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm">{r.label}</span>
                  {r.hint && <span className="truncate text-[0.75rem] text-muted-foreground">{r.hint}</span>}
                </span>
                {r.arabic && (
                  <span dir="rtl" lang="ar" translate="no" className="shrink-0 font-uthmani text-lg leading-none text-muted-foreground">
                    {r.arabic}
                  </span>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </Command>
  );
}

/** ⌘K / Ctrl+K / "/" jump palette (surah, verse key, page, juz, screens, actions). */
export function JumpPalette(): React.JSX.Element {
  const open = useUi((s) => s.jumpOpen);
  const setOpen = useUi((s) => s.setJumpOpen);
  const setStartSessionOpen = useUi((s) => s.setStartSessionOpen);
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();

  // Global shortcuts. Ctrl/⌘+K toggles; "/" opens unless typing somewhere or another dialog is up.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const ui = useUi.getState();
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ui.setJumpOpen(!ui.jumpOpen);
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !ui.jumpOpen && !isEditable(e.target)) {
        if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
        e.preventDefault();
        ui.setJumpOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const run = (r: JumpResult) => {
    setOpen(false);
    if ('href' in r.run) {
      router.push(r.run.href);
      return;
    }
    switch (r.run.action) {
      case 'start':
        setStartSessionOpen(true);
        break;
      case 'theme':
        setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
        break;
      case 'layout': {
        const s = useSettings.getState();
        s.set('layout', s.layout === 'mushaf' ? 'verses' : 'mushaf');
        if (pathname !== '/') router.push(readerHref({ page: s.lastPage }));
        break;
      }
    }
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Jump to"
      description="Search a surah, a verse like 2:255, a page like p 50, or a juz like j 30."
      className="top-[12vh] max-w-[calc(100%-1.5rem)] bg-card sm:top-[18vh] sm:max-w-lg"
    >
      <PaletteBody onRun={run} />
    </CommandDialog>
  );
}
