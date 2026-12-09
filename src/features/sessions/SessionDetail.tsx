'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ArrowLeft, Play, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { SurahName } from '@/components/quran/SurahName';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { deleteSession, renameSession, startSession } from '@/lib/db/actions';
import { sessionMinutes } from '@/lib/db/derive';
import { useActiveSession, useSession, useWordStats } from '@/lib/db/hooks';
import type { MistakeEvent, Session } from '@/lib/db/schema';
import { useSurah } from '@/lib/quran/data';
import { SURAHS } from '@/lib/quran/meta';
import { readerHref } from '@/lib/nav';
import { firstPageOfRange } from '@/lib/db/validate';
import { DeleteSessionDialog } from './DeleteSessionDialog';
import { formatMinutes, pagesText, rangeText } from './format';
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
      <h3 className="flex items-baseline gap-2.5 px-2 py-2 text-sm">
        <span className="text-xs text-muted-foreground tabular-nums">{surah}</span>
        <span className="font-medium">{SURAHS[surah - 1]?.name}</span>
        <SurahName id={surah} className="text-[1.35rem] text-foreground/75" />
      </h3>
      <ul className="divide-y divide-border/60">
        {words.map((w) => (
          <SessionMistakeRow key={w.wordKey} w={w} words={data?.verses[w.ayah - 1]?.w} status={status} now={now} />
        ))}
      </ul>
      {error && (
        <button type="button" onClick={retry} className="mt-2 h-10 px-2 text-xs text-muted-foreground underline underline-offset-4">
          Could not load the text of this surah. Retry
        </button>
      )}
    </section>
  );
}

function LabelEditor({ session }: { session: Session }): React.JSX.Element {
  const [value, setValue] = useState(session.label ?? '');
  const save = () => {
    if (value.trim() === (session.label ?? '')) return;
    renameSession(session.id, value).catch(() => toast.error('Could not rename the session'));
  };
  return (
    <Input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') {
          setValue(session.label ?? '');
          requestAnimationFrame(() => (e.target as HTMLInputElement).blur());
        }
      }}
      placeholder="Add a label"
      aria-label="Session label"
      maxLength={80}
      className="h-10 border-transparent bg-transparent px-2 text-lg shadow-none hover:border-border focus-visible:border-ring dark:bg-transparent"
      data-session-label
    />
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
 * Back into recitation from a session: "Continue recitation" while it is live (the reader reopens
 * the last page read), "Recite again" for a finished one (a new session, same range and label).
 */
function SessionActions({ session }: { session: Session }): React.JSX.Element | null {
  const router = useRouter();
  const active = useActiveSession();
  const [busy, setBusy] = useState(false);
  if (active === undefined) return null;
  const live = session.endedAt === null;
  if (live || active) {
    return (
      <Button asChild className="h-10 rounded-full px-5" data-continue-session>
        <Link href="/">
          <Play className="size-4 fill-current" aria-hidden />
          Continue recitation
        </Link>
      </Button>
    );
  }
  const again = async () => {
    if (busy) return;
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
    <Button variant="outline" className="h-10 rounded-full px-5" onClick={again} disabled={busy} data-recite-again>
      <RotateCcw className="size-4" aria-hidden />
      Recite again
    </Button>
  );
}

/** One session: stats, editable label, its mistakes in reading order, delete. */
export function SessionDetail({ id }: { id: string }): React.JSX.Element {
  const router = useRouter();
  const session = useSession(id);
  const stats = useWordStats();
  const [now] = useState(() => Date.now());
  const [deleting, setDeleting] = useState(false);
  const groups = useMemo(() => (session ? [...wordsOf(session.mistakes, stats)] : []), [session, stats]);
  const [settled, setSettled] = useState<ReadonlySet<number>>(() => new Set());
  const onSettled = useCallback((s: number) => setSettled((prev) => (prev.has(s) ? prev : new Set(prev).add(s))), []);
  const ready = useScreenReady(session !== undefined && groups.every(([s]) => settled.has(s)));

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

  const back = (
    <Link href="/sessions" className="-ml-2 inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" />
      Sessions
    </Link>
  );

  if (session === undefined || deleting) {
    return (
      <div className="mt-6 space-y-4" aria-busy="true" data-screen-ready={ready && !deleting ? 'true' : undefined}>
        {back}
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  if (session === null) {
    return (
      <div className="mt-6" data-screen-ready={ready ? 'true' : undefined}>
        {back}
        <p className="mt-6 text-sm text-muted-foreground" data-not-found>
          This session no longer exists.
        </p>
      </div>
    );
  }

  const live = session.endedAt === null;
  const minutes = sessionMinutes(session, now);
  const range = rangeText(session);
  const facts: { label: string; value: string; key: string }[] = [
    { key: 'duration', label: 'Duration', value: formatMinutes(minutes) },
    { key: 'mistakes', label: 'Mistakes', value: String(session.mistakes.length) },
    { key: 'pages', label: session.pages.length === 1 ? 'Page' : 'Pages', value: session.pages.length ? pagesText(session.pages) : '—' },
    { key: 'range', label: 'Range', value: range ?? 'Free recitation' },
  ];

  return (
    <div className="mt-6" data-screen-ready={ready ? 'true' : undefined} data-session-detail={session.id}>
      {back}
      <p className="mt-6 text-sm text-muted-foreground tabular-nums">
        {format(session.startedAt, 'EEEE d MMMM yyyy · HH:mm')}
        {session.endedAt !== null && ` – ${format(session.endedAt, 'HH:mm')}`}
        {live && (
          <span className="ml-2 inline-flex items-center gap-1.5 text-foreground">
            <span className="size-2 rounded-full bg-foreground" aria-hidden="true" />
            live
          </span>
        )}
      </p>
      <div className="-mx-2 mt-2">
        <LabelEditor key={session.id} session={session} />
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        {facts.map((f) => (
          <div key={f.key} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{f.label}</dt>
            <dd className="mt-1 truncate text-lg tabular-nums" data-stat={f.key} title={f.value}>
              {f.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8">
        <SessionActions session={session} />
      </div>

      <section className="mt-12" aria-labelledby="session-mistakes">
        <h2 id="session-mistakes" className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Mistakes in reading order
        </h2>
        {groups.length === 0 ? (
          <p className="px-2 text-sm text-muted-foreground">
            No mistakes in this session.{' '}
            {session.pages[0] !== undefined && (
              <Link href={readerHref({ page: session.pages[0] })} className="text-foreground underline underline-offset-4">
                Open page {session.pages[0]}
              </Link>
            )}
          </p>
        ) : (
          <div className="space-y-6">
            {groups.map(([surah, words]) => (
              <SurahBlock key={surah} surah={surah} words={words} now={now} onSettled={onSettled} />
            ))}
          </div>
        )}
      </section>

      <div className="mt-14 border-t border-border pt-4">
        <DeleteSessionDialog mistakeCount={session.mistakes.length} onConfirm={onDelete} />
      </div>
    </div>
  );
}
