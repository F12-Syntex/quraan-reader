'use client';

import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';

/**
 * The memorise layer's feedback (LAYOUT_PLAN §1.4). On the reader every message goes to the status
 * line under the page (`ReaderStatusLine`), never over ayat. Off the reader (no status line mounted),
 * or while a modal sheet or alert covers the page (the line is under its scrim), it goes to the app
 * toaster instead, top-centre over the backdrop. A message is never shown in both places.
 *
 * Two slots:
 *  - `primary`: one message at a time. A newer message replaces the current one (a new mark replaces
 *    the previous "Undo", F105), except that a plain notice never pushes an error away.
 *  - `kept`: the Undo of a destructive action (Clear marks, F143). It lasts 8 s and routine messages
 *    never replace it: they take the primary slot. The line still shows one capsule (the newest),
 *    with a `+1` that brings the other forward (`ReaderStatusLine`).
 */

export type StatusKind = 'undo' | 'info' | 'error';

export interface StatusMessage {
  id: number;
  /** Date.now() when it was raised: a capsule that moves (kept Undo) resumes its ring, not restarts it. */
  shownAt: number;
  text: string;
  kind: StatusKind;
  durationMs: number;
  action?: { label: string; onClick(): void };
  /** Long by nature (F123): spans the column, two lines at most. Short ones go long only if they overflow. */
  long?: boolean;
}

interface StatusState {
  primary: StatusMessage | null;
  kept: StatusMessage | null;
}

export const UNDO_MS = 2500;
export const DESTRUCTIVE_UNDO_MS = 8000;
export const NOTICE_MS = 4000;

let state: StatusState = { primary: null, kept: null };
const listeners = new Set<() => void>();
const timers = new Map<'primary' | 'kept', number>();
let seq = 0;
let hosts = 0;

function emit(next: StatusState): void {
  state = next;
  for (const l of listeners) l();
}

function arm(slot: 'primary' | 'kept', msg: StatusMessage): void {
  const old = timers.get(slot);
  if (old !== undefined) window.clearTimeout(old);
  timers.set(
    slot,
    window.setTimeout(() => {
      timers.delete(slot);
      if (state[slot]?.id === msg.id) emit({ ...state, [slot]: null });
    }, msg.durationMs),
  );
}

function clearSlot(slot: 'primary' | 'kept'): void {
  const old = timers.get(slot);
  if (old !== undefined) window.clearTimeout(old);
  timers.delete(slot);
  if (state[slot]) emit({ ...state, [slot]: null });
}

/** A sheet or dialog that makes the page inert is open: the status line is under its scrim. */
function modalOpen(): boolean {
  return !!document.querySelector(
    '[role="alertdialog"][data-state="open"], [role="dialog"][data-state="open"]:not([data-sheet-form="anchored"]):not([data-sheet-form="inspector"]):not([data-glass-popover])',
  );
}

function toToast(msg: StatusMessage): void {
  const opts = {
    id: `memorise-${msg.id}`,
    duration: msg.durationMs,
    position: modalOpen() ? ('top-center' as const) : undefined,
    action: msg.action ? { label: msg.action.label, onClick: msg.action.onClick } : undefined,
  };
  if (msg.kind === 'error') toast.error(msg.text, opts);
  else toast(msg.text, opts);
}

function show(input: Omit<StatusMessage, 'id' | 'shownAt'>, slot: 'primary' | 'kept' = 'primary'): void {
  const msg: StatusMessage = { ...input, id: ++seq, shownAt: Date.now() };
  if (hosts === 0 || modalOpen()) {
    toToast(msg);
    return;
  }
  if (slot === 'primary' && msg.kind === 'info' && state.primary?.kind === 'error') return;
  emit({ ...state, [slot]: msg });
  arm(slot, msg);
}

/** "Marked ×2 · Undo": 2.5 s with a draining ring; the next message replaces it. */
export function undoStatus(text: string, onUndo: () => void, opts?: { long?: boolean }): void {
  show({ text, kind: 'undo', durationMs: UNDO_MS, long: opts?.long, action: { label: 'Undo', onClick: onUndo } });
}

/** Undo of an action that deletes history (Clear marks): 8 s, and routine messages never replace it. */
export function destructiveUndoStatus(text: string, onUndo: () => void): void {
  show({ text, kind: 'undo', durationMs: DESTRUCTIVE_UNDO_MS, action: { label: 'Undo', onClick: onUndo } }, 'kept');
}

export function infoStatus(text: string, opts?: { durationMs?: number }): void {
  show({ text, kind: 'info', durationMs: opts?.durationMs ?? NOTICE_MS });
}

export function errorStatus(text: string): void {
  show({ text, kind: 'error', durationMs: NOTICE_MS });
}

/** Clears the routine message (opening the marks sheet, arming a range). The kept Undo stays. */
export function dismissStatus(): void {
  if (state.primary && state.primary.kind !== 'error') clearSlot('primary');
}

/** Runs a message's action once and takes the message off the line. */
export function runStatusAction(slot: 'primary' | 'kept', msg: StatusMessage): void {
  if (state[slot]?.id === msg.id) clearSlot(slot);
  msg.action?.onClick();
}

/** The reader's status line registers itself; with none mounted, messages become toasts. */
export function registerStatusHost(): () => void {
  hosts++;
  return () => {
    hosts--;
    if (hosts === 0) {
      clearSlot('primary');
      clearSlot('kept');
    }
  };
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const EMPTY: StatusState = { primary: null, kept: null };

export function useStatus(): StatusState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
}
