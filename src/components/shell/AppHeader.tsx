'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Menu, Rows3, Search } from 'lucide-react';
import { SurahName } from '@/components/quran/SurahName';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useActiveSession } from '@/lib/db/hooks';
import { useReaderLocation } from '@/lib/nav';
import { juzOfPage, surahsOfPage } from '@/lib/quran/meta';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Reader' },
  { href: '/progress', label: 'Progress' },
  { href: '/mistakes', label: 'Mistakes' },
  { href: '/sessions', label: 'Sessions' },
] as const;

function ReaderTitle(): React.JSX.Element {
  const { page } = useReaderLocation();
  const setJumpOpen = useUi((s) => s.setJumpOpen);
  // The mushaf prints its folio under the page, so the header names the page only in verse view.
  const showPage = useSettings((s) => s.layout) !== 'mushaf';
  const surah = surahsOfPage(page)[0];
  return (
    <button
      type="button"
      onClick={() => setJumpOpen(true)}
      className="flex min-h-10 min-w-0 items-center gap-2.5 rounded-lg px-2.5 text-foreground/90 transition-colors hover:bg-muted"
      aria-label={`Juz ${juzOfPage(page)}, page ${page}. Jump to…`}
      data-header-title
    >
      {surah !== undefined && <SurahName id={surah} className="text-[1.45rem] translate-y-[0.06em]" />}
      <span className="text-xs tabular-nums text-muted-foreground whitespace-nowrap">
        Juz {juzOfPage(page)}
        {showPage && ` · Page ${page}`}
      </span>
    </button>
  );
}

/** Off the reader, while a session runs: the way back to it (the reader reopens the last page). */
function LiveSessionLink(): React.JSX.Element | null {
  const active = useActiveSession();
  if (!active) return null;
  return (
    <Link
      href="/"
      className="flex h-10 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-sm text-foreground transition-colors hover:bg-muted"
      data-live-session-link
    >
      <span className="size-2 rounded-full bg-foreground/70" aria-hidden />
      Continue recitation
    </Link>
  );
}

/** 48px top bar on every route: nav menu, reader title (reader only), layout/settings/search. */
export function AppHeader(): React.JSX.Element | null {
  const pathname = usePathname();
  const isReader = pathname === '/';
  const layout = useSettings((s) => s.layout);
  const setSetting = useSettings((s) => s.set);
  const setSettingsOpen = useUi((s) => s.setSettingsOpen);
  const setJumpOpen = useUi((s) => s.setJumpOpen);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The design-system showcase (/showcase, unlinked) draws its own chrome.
  if (pathname?.replace(/\/$/, '') === '/showcase') return null;

  const current = NAV.find((n) => n.href === pathname)?.label ?? 'Reader';

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-sm transition-colors duration-200',
        scrolled ? 'border-border' : 'border-transparent',
      )}
    >
      <div className="mx-auto grid h-12 max-w-5xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-4">
        <div className="flex items-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-10 gap-2 px-2.5 text-muted-foreground" aria-label="Navigate">
                <Menu className="size-4" />
                <span className="hidden text-sm sm:inline">{current}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-40">
              {NAV.map((n) => (
                <DropdownMenuItem key={n.href} asChild>
                  <Link href={n.href} aria-current={n.href === pathname ? 'page' : undefined}>
                    {n.label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex min-w-0 justify-center">{isReader ? <ReaderTitle /> : <LiveSessionLink />}</div>

        <div className="flex items-center justify-end gap-0.5">
          {isReader && (
            <div className="mr-1 hidden items-center rounded-lg sm:flex" role="group" aria-label="Layout">
              <Button
                variant="ghost"
                size="icon"
                className={cn('size-10', layout === 'mushaf' ? 'text-foreground' : 'text-muted-foreground')}
                aria-pressed={layout === 'mushaf'}
                aria-label="Mushaf layout"
                onClick={() => setSetting('layout', 'mushaf')}
              >
                <BookOpen className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={cn('size-10', layout === 'verses' ? 'text-foreground' : 'text-muted-foreground')}
                aria-pressed={layout === 'verses'}
                aria-label="Verse by verse layout"
                onClick={() => setSetting('layout', 'verses')}
              >
                <Rows3 className="size-4" />
              </Button>
            </div>
          )}
          {isReader && (
            <Button
              variant="ghost"
              size="icon"
              className="size-10 text-muted-foreground sm:hidden"
              aria-label={layout === 'mushaf' ? 'Switch to verse by verse' : 'Switch to mushaf'}
              onClick={() => setSetting('layout', layout === 'mushaf' ? 'verses' : 'mushaf')}
            >
              {layout === 'mushaf' ? <Rows3 className="size-4" /> : <BookOpen className="size-4" />}
            </Button>
          )}
          <Button
            variant="ghost"
            className="h-10 min-w-10 px-2.5 text-[0.95rem] font-medium text-muted-foreground"
            aria-label="Reading settings"
            onClick={() => setSettingsOpen(true)}
          >
            Aa
          </Button>
          <Button
            variant="ghost"
            className="h-10 min-w-10 gap-1.5 px-2.5 text-muted-foreground"
            aria-label="Jump to surah, verse or page"
            onClick={() => setJumpOpen(true)}
          >
            <Search className="size-4" />
            <kbd className="hidden rounded border border-border px-1 font-sans text-[0.65rem] leading-4 text-muted-foreground lg:inline">
              ⌘K
            </kbd>
          </Button>
        </div>
      </div>
    </header>
  );
}
