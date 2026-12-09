'use client';

import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, ShieldCheck, Upload } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { requestPersistence } from '@/lib/db/actions';
import { BackupError, downloadBackup, importBackup, parseBackupReport, previewImport, type BackupFile } from '@/lib/db/backup';
import { db } from '@/lib/db/schema';

const MAX_BYTES = 50 * 1024 * 1024;

type Pending = {
  file: BackupFile;
  name: string;
  fresh: { sessions: number; mistakes: number; skipped: number };
  adjusted: number;
  rejected: number;
};
type Result = { sessionsAdded: number; mistakesAdded: number; skipped: number; unlinked: number };

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

function describeResult(r: Result): string {
  const added = `${plural(r.sessionsAdded, 'session')} and ${plural(r.mistakesAdded, 'mistake')} added`;
  const parts = [added];
  if (r.skipped) parts.push(`${r.skipped.toLocaleString()} already here, skipped`);
  if (r.unlinked) parts.push(`${plural(r.unlinked, 'mistake')} from a session not in this backup (kept)`);
  return parts.join(' · ');
}

function errorText(e: unknown): string {
  if (e instanceof BackupError) return e.message;
  if (e instanceof Error && e.message) return e.message;
  return 'Unknown error';
}

/** Persistence state: null = the browser does not report it. */
function usePersisted(): [boolean | null, (v: boolean) => void] {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
    if (!storage?.persisted) return;
    storage
      .persisted()
      .then((v) => {
        if (alive) setPersisted(v);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return [persisted, setPersisted];
}

/**
 * Export / import (merge-only) and storage persistence, rendered inside the settings sheet.
 * Import never runs without an explicit confirmation of the parsed counts; the parsed object
 * that was confirmed is exactly what gets merged. importBackup is one transaction, so any
 * failure leaves the database untouched.
 */
export function BackupSection(): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);
  const [exporting, setExporting] = useState(false);
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [persisted, setPersisted] = usePersisted();
  const [asking, setAsking] = useState(false);
  const [declined, setDeclined] = useState(false);

  const counts = useLiveQuery(async () => {
    const [sessions, mistakes] = await Promise.all([db.sessions.count(), db.mistakes.count()]);
    return { sessions, mistakes };
  }, []);

  const onExport = async () => {
    setError(null);
    setExporting(true);
    try {
      await downloadBackup();
      toast('Backup downloaded');
    } catch (e) {
      setError(`Export failed: ${errorText(e)}`);
    } finally {
      setExporting(false);
    }
  };

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const picked = input.files?.[0];
    // Reset so picking the same file again fires `change` again.
    input.value = '';
    if (!picked) return;
    setError(null);
    setResult(null);
    if (picked.size > MAX_BYTES) {
      setError('That file is too large to be a Hifz Reader backup. Nothing was imported.');
      return;
    }
    setReading(true);
    try {
      const text = await picked.text();
      const { file, adjusted, rejected, problems } = parseBackupReport(text);
      if (problems.length) console.warn('backup: rows left out', problems);
      setPending({ file, name: picked.name, fresh: await previewImport(file), adjusted, rejected });
    } catch (err) {
      setError(`${errorText(err)}. Nothing was imported.`);
    } finally {
      setReading(false);
    }
  };

  const onConfirm = async () => {
    if (!pending || importing) return;
    setImporting(true);
    try {
      const r = await importBackup(pending.file);
      setResult(r);
      setPending(null);
      toast(r.sessionsAdded + r.mistakesAdded ? 'Backup merged' : 'Nothing new to import', {
        description: describeResult(r),
      });
    } catch (err) {
      setPending(null);
      setError(`Import failed, nothing was changed: ${errorText(err)}`);
    } finally {
      setImporting(false);
    }
  };

  const onPersist = async () => {
    setAsking(true);
    try {
      const granted = await requestPersistence({ force: true });
      setPersisted(granted);
      setDeclined(!granted);
    } finally {
      setAsking(false);
    }
  };

  // counts of what is actually new on this device (computed before confirming)
  const nSessions = pending?.fresh.sessions ?? 0;
  const nMistakes = pending?.fresh.mistakes ?? 0;
  const nSkipped = pending?.fresh.skipped ?? 0;
  const nAdjusted = pending?.adjusted ?? 0;
  const nRejected = pending?.rejected ?? 0;

  return (
    <div className="flex flex-col gap-3" data-backup-section>
      <p className="text-[0.8rem] leading-5 text-muted-foreground">
        Your sessions and mistakes live only on this device.
        {counts && (
          <span data-backup-counts>
            {' '}
            {plural(counts.sessions, 'session')} · {plural(counts.mistakes, 'mistake')} stored.
          </span>
        )}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-10 justify-center gap-2 bg-transparent" onClick={onExport} disabled={exporting}>
          <Download className="size-4" />
          {exporting ? 'Exporting…' : 'Export backup'}
        </Button>
        <Button
          variant="outline"
          className="h-10 justify-center gap-2 bg-transparent"
          onClick={() => inputRef.current?.click()}
          disabled={reading || importing}
        >
          <Upload className="size-4" />
          {reading ? 'Reading…' : 'Import backup'}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose a backup file to import"
          data-backup-input
          onChange={onPick}
        />
      </div>

      {error && (
        <p role="alert" data-backup-error className="text-[0.8rem] leading-5 text-destructive">
          {error}
        </p>
      )}
      {result && !error && (
        <p role="status" data-backup-result className="text-[0.8rem] leading-5 text-muted-foreground">
          Merged: {describeResult(result)}.
        </p>
      )}

      <div className="mt-1 flex items-start gap-3 rounded-lg border border-border px-3 py-2.5" data-persist={String(persisted)}>
        <ShieldCheck className={persisted ? 'mt-0.5 size-4 shrink-0 text-foreground' : 'mt-0.5 size-4 shrink-0 text-muted-foreground'} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-[0.8rem] leading-5">
            {persisted === true
              ? 'Storage is persistent. The browser will not clear your data on its own.'
              : persisted === false
                ? 'Storage is not persistent yet. The browser may clear it when space runs low.'
                : 'This browser does not report whether storage is persistent.'}
          </p>
          {declined && (
            <p className="text-[0.75rem] leading-5 text-muted-foreground">
              The browser declined for now. It usually agrees once the app is installed or used often. Export a backup now and then.
            </p>
          )}
          {persisted !== true && (
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 h-8 w-fit px-2 text-[0.8rem]"
              onClick={onPersist}
              disabled={asking}
            >
              {asking ? 'Asking…' : 'Keep my data safe'}
            </Button>
          )}
        </div>
      </div>

      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && !importing) setPending(null);
        }}
      >
        <AlertDialogContent data-import-confirm>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {nSessions + nMistakes > 0
                ? `Merge ${plural(nSessions, 'session')} and ${plural(nMistakes, 'mistake')}?`
                : 'Nothing new in this backup'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Nothing will be deleted. Entries already on this device are kept exactly as they are; only new ones are
              added{pending ? ` from ${pending.name}` : ''}.
              {nSkipped > 0 && ` ${plural(nSkipped, 'entry', 'entries')} already here will be skipped.`}
              {nAdjusted > 0 &&
                ` ${plural(nAdjusted, 'entry', 'entries')} had an impossible date (a wrong device clock) and will be kept with the date corrected.`}
              {nRejected > 0 && ` ${plural(nRejected, 'damaged entry', 'damaged entries')} cannot be read and will be left out.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={importing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={importing}
              data-import-merge
              onClick={(e) => {
                // keep the dialog open until the transaction settles
                e.preventDefault();
                void onConfirm();
              }}
            >
              {importing ? 'Merging…' : 'Merge'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
