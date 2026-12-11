'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ChevronLeft, Ellipsis, Play, RotateCcw, SearchX, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { SurahName } from '@/components/quran/SurahName';
import { TabHeader } from '@/components/shell/TabHeader';
import { GlassButton } from '@/components/system/GlassButton';
import { ListGroup } from '@/components/system/GroupedList';
import { SectionHeader } from '@/components/system/SectionHeader';
import { EditableTitle } from '@/components/system/LargeTitle';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/system/Menu';
import { useMediaQuery } from '@/components/system/Sheet';
import { EmptyState, Skeleton } from '@/components/system/States';
import { StatTile } from '@/components/system/Stats';
import { deleteSession, renameSession, startSession } from '@/lib/db/actions';
import { sessionMinutes } from '@/lib/db/derive';
import { useActiveSession, useSession, useWordStats } from '@/lib/db/hooks';
import type { MistakeEvent, Session } from '@/lib/db/schema';
import { firstPageOfRange } from '@/lib/db/validate';
import { readerHref } from '@/lib/nav';
import { useSurah } from '@/lib/quran/data';
import { SURAHS } from '@/lib/quran/meta';
import { DeleteSessionDialog } from './DeleteSessionDialog';
import { formatMinutes, pageRuns, rangeText } from './format';
import { SessionMistakeRow, type SessionWord } from './SessionMistakeRow';
import { useScreenReady } from './useScreenReady';

function SurahBlock({
  surah,
  words,
  now,
  onSettled,
}: {
  surah: number;
  words: SessionWord[];
  now: number;
  onSettled(surah: number): void;
}): React.JSX.Element {
  const { data, error, retry } = useSurah(surah);
  const status = data ? 'ready' : error ? 'error' : 'loading';
  useEffect(() => {
    if (status !== 'loading') onSettled(surah);
  }, [status, surah, onSettled]);
  return (
    <section aria-label={SURAHS[surah - 1]?.name}>
      <h3 className="flex min-h-10 items-center gap-2 px-4">
        <span className="text-footnote text-label-secondary tabular-nums">{surah}</span>
        <span className="text-headline text-label">{SURAHS[surah - 1]?.name}</span>
        <SurahName id={surah} className="text-[1.3rem] text-label-secondary" />
      </h3>
      <ListGroup>
        {words.map((w) => (
          <SessionMistakeRow key={w.wordKey} w={w} words={data?.verses[w.ayah - 1]?.w} status={status} now={now} />
        ))}
      </ListGroup>
      {error && (
        <GlassButton variant="plain" size="sm" onClick={retry} className="mt-1.5 ml-1">
          Could not load the text of this surah. Retry
        </GlassButton>
      )}
    </section>
  );
}

function wordsOf(mistakes: MistakeEvent[], stats: ReturnType<typeof useWordStats>): Map<number, SessionWord[]> {
  const bySurah = new Map<number, SessionWord[]>();
  const seen = new Map<string, SessionWord>();
  for (const e of mistakes) {
    const prev = seen.get(e.wordKey);
    if (prev) {
      prev.inSession++;
      if (!stats?.get(e.wordKey)) prev.count = prev.inSession;
      continue;
    }
    const st = stats?.get(e.wordKey);
    const w: SessionWord = {
      wordKey: e.wordKey,
      verseKey: e.verseKey,
      surah: e.surah,
      ayah: e.ayah,
      word: e.word,
      inSession: 1,
      count: st?.count ?? 1,
      level: st?.level ?? 1,
      lastAt: st?.lastAt ?? e.at,
    };
    seen.set(e.wordKey, w);
    let list = bySurah.get(e.surah);
    if (!list) bySurah.set(e.surah, (list = []));
    list.push(w);
  }
  return bySurah;
}

/**
 * Back into recitation from a session (F208): "Continue recitation" while it, or another session, is
 * live (the reader reopens the last page read); "Recite again" for a finished one (a new session,
 * same range and label, opened at the range's first page). The one filled action on the screen.
 */
function SessionAction({ session, size, className }: { session: Session; size: 'md' | 'lg'; className?: string }): React.JSX.Element | null {
  const router = useRouter();
  const active = useActiveSession();
  const [busy, setBusy] = useState(false);
  if (active === undefined) return null;
  if (session.endedAt === null || active) {
    return (
      <GlassButton asChild variant="filled" size={size} className={className}>
        <Link href="/" data-continue-session>
          <Play className="fill-current" aria-hidden />
          Continue recitation
        </Link>
      </GlassButton>
    );
  }
  const again = async () => {
    setBusy(true);
    try {
      await startSession({ range: session.range, label: session.label });
      const page = session.range ? firstPageOfRange(session.range) : session.pages[0];
      router.push(page !== undefined ? readerHref({ page }) : '/');
    } catch {
      setBusy(false);
      toast.error('Could not start the session');
    }
  };
  return (
    <GlassButton variant="filled" size={size} className={className} onClick={again} loading={busy} data-recite-again>
      <RotateCcw aria-hidden />
      Recite again
    </GlassButton>
  );
}

/**
 * One session (F263, F264, LAYOUT_PLAN §3.14). The label is the large title, edited in place (F206);
 * unlabelled, the placeholder is the session's scope with a pencil. Stat tiles, then its mistakes in
 * reading order. Recite again / Continue is pinned above the tab bar on phones and trails the title
 * from 768 px; delete lives in the ⋯ menu (F207). `inSplit`: the right pane of the desktop split,
 * where the list pane's header already carries the back capsule.
 */
export function SessionDetail({ id, inSplit = false, onReady }: { id: string; inSplit?: boolean; onReady(ready: boolean): void }): React.JSX.Element {
  const router = useRouter();
  const session = useSession(id);
  const stats = useWordStats();
  const wide = useMediaQuery('(min-width: 768px)');
  const [now] = useState(() => Date.now());
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // The delete dialog opens from the ⋯ menu, which has closed by then: focus returns to its trigger.
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const groups = useMemo(() => (session ? [...wordsOf(session.mistakes, stats)] : []), [session, stats]);
  const [settled, setSettled] = useState<ReadonlySet<number>>(() => new Set());
  const onSettled = useCallback((s: number) => setSettled((prev) => (prev.has(s) ? prev : new Set(prev).add(s))), []);
  const ready = useScreenReady(session !== undefined && !deleting && groups.every(([s]) => settled.has(s)));
  useEffect(() => onReady(ready), [ready, onReady]);

  // In the split the list pane's header owns the band's back capsule: an empty node here keeps
  // TabHeader from portalling a second one.
  const leading = inSplit ? <></> : undefined;

  const onDelete = async (deleteMistakes: boolean) => {
    setDeleting(true);
    try {
      await deleteSession(id, { deleteMistakes });
      toast(deleteMistakes ? 'Session and its mistakes deleted' : 'Session deleted · mistakes kept');
      router.replace('/sessions');
    } catch {
      setDeleting(false);
      toast.error('Could not delete the session');
    }
  };

  if (session === undefined || deleting) {
    return (
      <div aria-busy="true">
        <TabHeader title="Session" leading={leading} titleSlot={<Skeleton className="h-10 w-2/3" />} />
        <div className="flex flex-col gap-3 px-4 md:px-0">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[4.5rem] rounded-[var(--radius-2xl)]" />
            ))}
          </div>
          <Skeleton className="h-16 w-full rounded-[var(--radius-xl)]" />
        </div>
      </div>
    );
  }

  if (session === null) {
    return (
      <div>
        <TabHeader title="Session" leading={leading} />
        <EmptyState
          className="mx-4 mt-2 md:mx-0"
          icon={<SearchX aria-hidden />}
          message={<span data-not-found>This session no longer exists.</span>}
          action={
            <GlassButton asChild variant="tinted">
              <Link href="/sessions">
                <ChevronLeft aria-hidden />
                Sessions
              </Link>
            </GlassButton>
          }
        />
      </div>
    );
  }

  const minutes = sessionMinutes(session, now);
  const range = rangeText(session);
  const scope = range ?? 'Free recitation';
  const label = session.label?.trim() ?? '';
  const facts: { key: string; label: string; value: string }[] = [
    { key: 'duration', label: 'Duration', value: formatMinutes(minutes) },
    { key: 'mistakes', label: 'Mistakes', value: String(session.mistakes.length) },
    // A count; the pages themselves are listed in full under the tiles (GATE4 D5).
    { key: 'pages', label: 'Pages', value: String(session.pages.length) },
    { key: 'range', label: 'Range', value: range ?? 'Free' },
  ];
  const when = `${format(session.startedAt, 'EEE d MMM yyyy · HH:mm')}${session.endedAt !== null ? `–${format(session.endedAt, 'HH:mm')}` : ''}`;

  const menu = (
    <Menu modal={false}>
      <MenuTrigger asChild>
        <GlassButton ref={menuTrigger} variant="glass" shape="circle" className="glass-thick" aria-label="More actions" data-session-menu>
          <Ellipsis className="size-5" aria-hidden />
        </GlassButton>
      </MenuTrigger>
      <MenuContent>
        <MenuItem destructive onSelect={() => setConfirmOpen(true)} data-delete-session>
          <Trash2 className="size-4" aria-hidden />
          Delete session…
        </MenuItem>
      </MenuContent>
    </Menu>
  );

  return (
    <div data-session-detail={session.id} className="pb-20 md:pb-0">
      <TabHeader
        title={label || scope}
        leading={leading}
        titleSlot={
          <EditableTitle
            key={session.id}
            value={label}
            placeholder={scope}
            onCommit={(next) => {
              renameSession(session.id, next).catch(() => toast.error('Could not rename the session'));
            }}
            aria-label="Session label"
            data-session-label
            // The scope placeholder ("Free recitation") in the secondary label colour, not tertiary:
            // tertiary measured 3.82:1 and read as disabled (GATE4 polish). The pencil beside it keeps
            // it reading as a placeholder you can edit.
            className="[&_input::placeholder]:text-label-secondary"
          />
        }
        subtitle={
          <span className="tabular-nums">
            {when}
            {session.endedAt === null && (
              <span className="ml-2 inline-flex items-center gap-1.5 text-tint">
                <span className="size-2 rounded-full bg-tint" aria-hidden />
                live
              </span>
            )}
          </span>
        }
        actions={
          wide ? (
            <>
              <SessionAction session={session} size="md" />
              {menu}
            </>
          ) : (
            menu
          )
        }
      />

      <div className="flex flex-col gap-6 px-4 md:px-0">
        <section aria-label="Session totals" className="flex flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {facts.map((f) => (
              <StatTile
                key={f.key}
                label={f.label}
                // values wrap rather than truncate ("Al-Mumtahanah", "Pages 500–502" at 340)
                value={<span className="block text-title-2 break-words">{f.value}</span>}
                data-stat={f.key}
              />
            ))}
          </div>
          {session.pages.length > 0 && (
            <p data-session-pages className="px-4 text-subhead text-label-secondary">
              {session.pages.length === 1 ? 'Read on page ' : 'Read on pages '}
              {pageRuns(session.pages).map((run, i) => (
                <span key={run.from} className="whitespace-nowrap">
                  {i > 0 && ', '}
                  <Link
                    href={readerHref({ page: run.from })}
                    prefetch={false}
                    aria-label={run.from === run.to ? `Open page ${run.from}` : `Open pages ${run.from} to ${run.to}`}
                    className="focus-ring rounded-sm font-semibold text-tint tabular-nums outline-none hover:underline"
                  >
                    {run.from === run.to ? run.from : `${run.from}–${run.to}`}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </section>

        <section aria-labelledby="session-mistakes">
          <SectionHeader id="session-mistakes">Mistakes in reading order</SectionHeader>
          {groups.length === 0 ? (
            <p className="px-4 py-2 text-subhead text-label-secondary">
              No mistakes in this session.{' '}
              {session.pages[0] !== undefined && (
                <Link href={readerHref({ page: session.pages[0] })} className="focus-ring rounded-sm font-semibold text-tint outline-none hover:underline">
                  Open page {session.pages[0]}
                </Link>
              )}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {groups.map(([surah, words]) => (
                <SurahBlock key={surah} surah={surah} words={words} now={now} onSettled={onSettled} />
              ))}
            </div>
          )}
        </section>
      </div>

      {!wide && (
        <div className="fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4rem)] z-30">
          <SessionAction session={session} size="lg" className="w-full shadow-float" />
        </div>
      )}

      <DeleteSessionDialog open={confirmOpen} onOpenChange={setConfirmOpen} mistakeCount={session.mistakes.length} onConfirm={onDelete} returnFocus={menuTrigger} />
    </div>
  );
}
