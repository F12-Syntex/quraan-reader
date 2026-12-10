'use client';

/*
 * The jump palette (LAYOUT_PLAN §1.6, §3.9) on the system GlassPalette. Phone: bottom-anchored,
 * the field last next to the thumb and keyboard, a detached close circle. Tablet and desktop:
 * centred 560 at 18vh with key hints. Grammar, groups and keys are unchanged (F160-F168); new on
 * an empty query is one row of grammar chips that fill the field (F163 +).
 *
 * Opened by ⌘K / Ctrl+K (toggle), "/", the reader's title capsule and the tabs' search controls.
 */

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Activity, BookOpen, CornerDownRight, MessageSquareWarning, Moon, Play, Rows3, ScrollText } from 'lucide-react';
import { Chip } from '@/components/system/FilterRow';
import { GlassPalette, PaletteGroup, PaletteItem } from '@/components/system/Palette';
import { useMediaQuery } from '@/components/system/Sheet';
import { readerHref } from '@/lib/nav';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import { searchJump, type JumpGroup, type JumpResult } from './jump-query';

const GROUP_ORDER: JumpGroup[] = ['Go to', 'Actions', 'Pages', 'Surahs'];
const TEXT_ORDER: JumpGroup[] = ['Go to', 'Surahs', 'Pages', 'Actions'];
const CHIPS = ['2:255', 'p 50', 'j 30', 'yaseen', 'amma'] as const;

function isEditable(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  if (t.isContentEditable) return true;
  const tag = t.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function iconFor(r: JumpResult): React.ReactNode {
  switch (r.id) {
    case 'action-start':
      return <Play />;
    case 'action-theme':
      return <Moon />;
    case 'action-layout':
      return <Rows3 />;
    case 'screen-progress':
      return <Activity />;
    case 'screen-mistakes':
      return <MessageSquareWarning />;
    case 'screen-sessions':
      return <ScrollText />;
  }
  return r.group === 'Surahs' ? <BookOpen /> : <CornerDownRight />;
}

/** ⌘K / Ctrl+K / "/" jump palette (surah, verse key, page, juz, screens, actions). */
export function JumpPalette(): React.JSX.Element {
  const open = useUi((s) => s.jumpOpen);
  const setOpen = useUi((s) => s.setJumpOpen);
  const setStartSessionOpen = useUi((s) => s.setStartSessionOpen);
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const wide = useMediaQuery('(min-width: 768px)');

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  // The query resets every time the palette opens (F166).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery('');
      setSelected('');
    }
  }

  const results = useMemo(() => searchJump(query), [query]);
  const order = query.trim() ? TEXT_ORDER : GROUP_ORDER;
  const groups = order.map((g) => ({ group: g, items: results.filter((r) => r.group === g) })).filter((g) => g.items.length > 0);
  // keep Enter's target equal to what is drawn first
  const firstDrawn = groups[0]?.items[0]?.id ?? '';
  const value = results.some((r) => r.id === selected) ? selected : firstDrawn;

  const onQuery = (v: string) => {
    setQuery(v);
    setSelected('');
  };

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

  // One row of grammar chips; on a narrow phone the row scrolls sideways instead of wrapping.
  const chips = query.trim() ? undefined : (
    <div className="-mx-4 flex w-[calc(100%+2rem)] gap-1.5 overflow-x-auto overscroll-x-contain px-4 py-0.5 [scrollbar-width:none]" role="group" aria-label="Examples">
      {CHIPS.map((c) => (
        <Chip key={c} data-jump-chip={c} onClick={() => onQuery(c)} aria-label={`Fill the search with ${c}`}>
          {c}
        </Chip>
      ))}
    </div>
  );

  return (
    <GlassPalette
      open={open}
      onOpenChange={setOpen}
      title="Jump to"
      placeholder="Surah, 2:255, p 50, j 30…"
      query={query}
      onQueryChange={onQuery}
      value={value}
      onValueChange={setSelected}
      chips={chips}
      empty={<span data-jump-empty>Nothing matches “{query.trim()}”.</span>}
    >
      <div data-jump-palette className={groups.length ? undefined : 'h-px'}>
        {groups.map(({ group, items }) => (
          <PaletteGroup key={group} heading={group}>
            {items.map((r) => (
              <PaletteItem
                key={r.id}
                value={r.id}
                onSelect={() => run(r)}
                icon={iconFor(r)}
                // wide: the hint trails the title on one line; phones put it on a second line.
                // `data-jump-item` (F163) rides on the title, since PaletteItem takes no data hooks.
                title={
                  wide || !r.hint ? (
                    <span data-jump-item={r.id}>{r.label}</span>
                  ) : (
                    <span data-jump-item={r.id} className="block">
                      <span className="block truncate">{r.label}</span>
                      <span className="block truncate text-footnote text-label-secondary">{r.hint}</span>
                    </span>
                  )
                }
                detail={wide ? r.hint : undefined}
                hint={
                  r.arabic ? (
                    <span dir="rtl" lang="ar" translate="no" className="font-uthmani text-title-3 leading-none">
                      {r.arabic}
                    </span>
                  ) : undefined
                }
              />
            ))}
          </PaletteGroup>
        ))}
      </div>
    </GlassPalette>
  );
}
