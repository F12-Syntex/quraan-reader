'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { requestPersistence, startSession } from '@/lib/db/actions';
import { useActiveSession } from '@/lib/db/hooks';
import type { SessionRange } from '@/lib/db/schema';
import { JUZS, juzOfPage, PAGES, pagesOfJuz, SURAHS, TOTAL_PAGES } from '@/lib/quran/meta';
import { readerHref } from '@/lib/nav';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import { firstPageOfRange, saveFailed } from './session-utils';

type Kind = SessionRange['kind'];

/** "Start recitation" with a scope: a surah, a page range or a juz, plus an optional label. */
export function StartSessionDialog(): React.JSX.Element {
  const open = useUi((s) => s.startSessionOpen);
  const setOpen = useUi((s) => s.setStartSessionOpen);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="gap-5 p-5 sm:max-w-md" data-start-session-dialog>
        {open && <StartSessionForm onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function parsePage(v: string): number | null {
  if (!/^\d{1,3}$/.test(v.trim())) return null;
  const n = Number(v);
  return n >= 1 && n <= TOTAL_PAGES ? n : null;
}

function StartSessionForm({ onDone }: { onDone(): void }): React.JSX.Element {
  const router = useRouter();
  const active = useActiveSession();
  // defaults come from where the reader is (settings.lastPage), read once when the dialog opens
  const [initialPage] = useState(() => useSettings.getState().lastPage);
  const [kind, setKind] = useState<Kind>('surah');
  const [surah, setSurah] = useState(() => PAGES[initialPage - 1]?.surahs[0] ?? 1);
  const [from, setFrom] = useState(String(initialPage));
  const [to, setTo] = useState(String(initialPage));
  const [juz, setJuz] = useState(() => juzOfPage(initialPage));
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);

  const fromN = parsePage(from);
  const toN = parsePage(to);
  const range: SessionRange | null = useMemo(() => {
    if (kind === 'surah') return { kind, surah };
    if (kind === 'juz') return { kind, juz };
    if (fromN === null || toN === null) return null;
    return { kind, from: Math.min(fromN, toN), to: Math.max(fromN, toN) };
  }, [kind, surah, juz, fromN, toN]);

  const start = async () => {
    if (!range || busy) return;
    setBusy(true);
    try {
      await startSession({ range, label });
      void requestPersistence();
      onDone();
      router.push(readerHref({ page: firstPageOfRange(range) }));
    } catch (e) {
      saveFailed(e);
      setBusy(false);
    }
  };

  const selectedSurah = SURAHS[surah - 1];
  const juzPages = pagesOfJuz(juz);

  return (
    <form
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        void start();
      }}
    >
      <DialogHeader>
        <DialogTitle>Start recitation</DialogTitle>
        <DialogDescription>Choose what you will recite. Tap any word you get wrong.</DialogDescription>
      </DialogHeader>

      <Tabs value={kind} onValueChange={(v) => setKind(v as Kind)} className="gap-4">
        <TabsList className="grid h-9 w-full grid-cols-3">
          <TabsTrigger value="surah">Surah</TabsTrigger>
          <TabsTrigger value="pages">Pages</TabsTrigger>
          <TabsTrigger value="juz">Juz</TabsTrigger>
        </TabsList>

        <TabsContent value="surah" className="mt-0">
          <Command className="h-auto rounded-lg! border border-border bg-background p-0" defaultValue={`${surah}`}>
            <CommandInput placeholder="Search surah by name or number" />
            <CommandList className="max-h-56">
              <CommandEmpty>No surah found.</CommandEmpty>
              {SURAHS.map((s) => (
                <CommandItem
                  key={s.id}
                  value={`${s.id}`}
                  keywords={[s.name, s.meaning, s.nameAr]}
                  data-checked={s.id === surah}
                  onSelect={() => setSurah(s.id)}
                  className="gap-3"
                >
                  <span className="w-7 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{s.id}</span>
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">p. {s.page}</span>
                </CommandItem>
              ))}
            </CommandList>
          </Command>
          <p className="mt-2 text-xs text-muted-foreground">
            {selectedSurah ? `${selectedSurah.name} · ${selectedSurah.verses} verses · pages ${selectedSurah.page}–${selectedSurah.endPage}` : ''}
          </p>
        </TabsContent>

        <TabsContent value="pages" className="mt-0">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="session-from">From page</Label>
              <Input
                id="session-from"
                inputMode="numeric"
                pattern="[0-9]*"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                aria-invalid={fromN === null}
                className="h-10 tabular-nums"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="session-to">To page</Label>
              <Input
                id="session-to"
                inputMode="numeric"
                pattern="[0-9]*"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                aria-invalid={toN === null}
                className="h-10 tabular-nums"
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {fromN === null || toN === null ? `Pages are 1–${TOTAL_PAGES}.` : range?.kind === 'pages' ? `${range.to - range.from + 1} pages` : ''}
          </p>
        </TabsContent>

        <TabsContent value="juz" className="mt-0">
          <Label htmlFor="session-juz" className="mb-1.5">
            Juz
          </Label>
          <Select value={String(juz)} onValueChange={(v) => setJuz(Number(v))}>
            <SelectTrigger id="session-juz" className="h-10! w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {JUZS.map((j) => (
                <SelectItem key={j.id} value={String(j.id)}>
                  Juz {j.id} · from {j.verse}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-2 text-xs text-muted-foreground">
            Pages {juzPages.from}–{juzPages.to}
          </p>
        </TabsContent>
      </Tabs>

      <div className="grid gap-1.5">
        <Label htmlFor="session-label" className="text-muted-foreground">
          Label <span className="font-normal">(optional)</span>
        </Label>
        <Input id="session-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Morning review" maxLength={80} className="h-10" />
      </div>

      {active && <p className="text-xs text-muted-foreground">Your current session will be finished first. Its marks are kept.</p>}

      <DialogFooter>
        <Button type="submit" className="h-10 px-6" disabled={!range || busy}>
          Start
        </Button>
      </DialogFooter>
    </form>
  );
}
