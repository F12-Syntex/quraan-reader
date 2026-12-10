'use client';

import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDownToLine, ArrowUpFromLine, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/system/ConfirmDialog';
import { GlassButton } from '@/components/system/GlassButton';
import { ListButtonRow, ListSection, RowIcon } from '@/components/system/GroupedList';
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
 * The settings sheet's Data group (LAYOUT_PLAN §3.8, F200-F205): Export backup and Import backup
 * rows, the persistence row with Keep my data safe, and the counts footnote. Each action shows its
 * busy state in place (a spinner at the same size, aria-busy, taps ignored).
 *
 * Import never runs without an explicit confirmation of the parsed counts (the alert, §3.15); the
 * parsed object that was confirmed is exactly what gets merged. importBackup is one transaction,
 * so any failure leaves the database untouched; the alert stays open, busy, until it settles.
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

  const persistTitle =
    persisted === true
      ? 'Storage is persistent'
      : persisted === false
        ? 'Storage is not persistent yet'
        : 'Persistence not reported';
  const persistText =
    persisted === true
      ? 'The browser will not clear your data on its own.'
      : persisted === false
        ? 'The browser may clear it when space runs low.'
        : 'This browser does not report whether storage is persistent.';

  return (
    <>
      <ListSection
        header="Data"
        aria-label="Data"
        data-section="backup"
        data-backup-section
        footer={
          <>
            {counts ? (
              <span data-backup-counts>
                {plural(counts.sessions, 'session')} · {plural(counts.mistakes, 'mistake')} stored on this device.
              </span>
            ) : (
              'Your sessions and mistakes live only on this device.'
            )}{' '}
            Imports merge; nothing is overwritten.
          </>
        }
      >
        <ListButtonRow
          leading={
            <RowIcon tone="tint">
              <ArrowUpFromLine />
            </RowIcon>
          }
          title="Export backup"
          chevron
          loading={exporting}
          onClick={onExport}
        />
        <ListButtonRow
          leading={
            <RowIcon tone="tint">
              <ArrowDownToLine />
            </RowIcon>
          }
          title="Import backup"
          chevron
          loading={reading || importing}
          onClick={() => inputRef.current?.click()}
        />
        <div className="flex min-h-11 items-start gap-3 px-4 py-2.5 [--row-inset:3.75rem]" data-persist={String(persisted)}>
          <span className="pt-0.5">
            <RowIcon tone={persisted ? 'tint' : 'gray'}>{persisted ? <ShieldCheck /> : <ShieldAlert />}</RowIcon>
          </span>
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <span className="text-body text-label">{persistTitle}</span>
            <span className="text-footnote text-label-secondary">{persistText}</span>
            {declined && (
              <span className="mt-1 text-footnote text-label-secondary">
                The browser declined for now. It usually agrees once the app is installed or used often. Export a backup now and then.
              </span>
            )}
            {persisted !== true && (
              <GlassButton variant="tinted" size="sm" loading={asking} onClick={onPersist} className="mt-2">
                Keep my data safe
              </GlassButton>
            )}
          </div>
        </div>
        {(error || (result && !error)) && (
          <div className="px-4 py-2.5">
            {error ? (
              <p role="alert" data-backup-error className="text-footnote text-mistake-text">
                {error}
              </p>
            ) : (
              result && (
                <p role="status" data-backup-result className="text-footnote text-label-secondary">
                  Merged: {describeResult(result)}.
                </p>
              )
            )}
          </div>
        )}
      </ListSection>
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

      {/* The import confirm (LAYOUT_PLAN §3.15, F185). Cancel is focused so Enter never merges by
          accident; while the merge runs both buttons are disabled, Merge spins (aria-busy) and the
          alert stays open until the work settles. */}
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && !importing) setPending(null);
        }}
        title={nSessions + nMistakes > 0 ? `Merge ${plural(nSessions, 'session')} and ${plural(nMistakes, 'mistake')}?` : 'Nothing new in this backup'}
        message={
          <>
            Nothing will be deleted. Entries already on this device are kept exactly as they are; only new ones are added
            {pending ? ` from ${pending.name}` : ''}.
            {nSkipped > 0 && ` ${plural(nSkipped, 'entry', 'entries')} already here will be skipped.`}
            {nAdjusted > 0 &&
              ` ${plural(nAdjusted, 'entry', 'entries')} had an impossible date (a wrong device clock) and will be kept with the date corrected.`}
            {nRejected > 0 && ` ${plural(nRejected, 'damaged entry', 'damaged entries')} cannot be read and will be left out.`}
          </>
        }
        confirmLabel="Merge"
        pending={importing}
        onConfirm={(e) => {
          // keep the alert open (busy) until the merge settles
          e.preventDefault();
          void onConfirm();
        }}
        confirmData={{ 'data-import-merge': true }}
        data={{ 'data-import-confirm': true }}
      />
    </>
  );
}
