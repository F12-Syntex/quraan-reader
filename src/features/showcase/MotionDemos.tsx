'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GlassButton } from '@/components/system/GlassButton';
import { GlassSheet } from '@/components/system/GlassSheet';
import { SessionPill } from '@/components/system/SessionPill';
import { StatusCapsule, StatusLine, arabicNumeral } from '@/components/system/StatusLine';
import { cn } from '@/lib/utils';
import { Card } from './sections';

const CURVES: [string, string, string, string][] = [
  ['spring-smooth', 'var(--ease-spring-smooth)', 'var(--dur-spring-smooth)', 'tab lens, segmented thumb, layout'],
  ['spring-snappy', 'var(--ease-spring-snappy)', 'var(--dur-spring-snappy)', 'sheets, pill expand'],
  ['spring-bouncy', 'var(--ease-spring-bouncy)', 'var(--dur-spring-bouncy)', 'success pulse only'],
  ['out-soft', 'var(--ease-out-soft)', 'var(--dur-base)', 'capsules in, popovers, page turn'],
  ['standard', 'var(--ease-standard)', 'var(--dur-fast)', 'colour, press, hover'],
];

function Curves(): React.JSX.Element {
  const [on, setOn] = useState(false);
  return (
    <Card>
      <div className="flex items-center justify-between">
        <h3 className="text-headline text-label">Curves</h3>
        <GlassButton size="sm" variant="tinted" onClick={() => setOn((v) => !v)}>
          Play
        </GlassButton>
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {CURVES.map(([name, ease, dur, use]) => (
          <li key={name}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-caption-1 text-label">ease-{name}</span>
              <span className="truncate text-caption-2 text-label-secondary">{use}</span>
            </div>
            <div className="relative mt-1 h-6 rounded-full bg-fill-quaternary">
              <span
                className="absolute top-1 size-4 rounded-full bg-tint"
                style={{
                  left: on ? 'calc(100% - 1.25rem)' : '0.25rem',
                  transition: `left ${dur} ${ease}`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function PageTurn(): React.JSX.Element {
  const [page, setPage] = useState(50);
  const [dir, setDir] = useState<'next' | 'prev' | null>(null);
  const turn = (d: 'next' | 'prev') => {
    setDir(d);
    setPage((p) => Math.min(604, Math.max(1, p + (d === 'next' ? 1 : -1))));
  };
  return (
    <Card>
      <h3 className="text-headline text-label">Page turn</h3>
      <p className="text-caption-1 text-label-secondary">280 ms, 24 px slide + fade (RTL: next arrives from the left). Tints never animate.</p>
      <div className="mt-3 flex items-center gap-2">
        <GlassButton variant="gray" shape="circle" aria-label="Next page" onClick={() => turn('next')}>
          <ChevronLeft />
        </GlassButton>
        <div className="paper h-24 flex-1 overflow-hidden rounded-2xl">
          <div
            key={page}
            className={cn('flex h-full flex-col items-center justify-center', dir === 'next' && 'animate-page-next', dir === 'prev' && 'animate-page-prev')}
          >
            <span className="font-uthmani text-[2rem] leading-none text-label" lang="ar">
              {arabicNumeral(page)}
            </span>
            <span className="mt-1 text-caption-1 text-label-secondary">Page {page}</span>
          </div>
        </div>
        <GlassButton variant="gray" shape="circle" aria-label="Previous page" onClick={() => turn('prev')}>
          <ChevronRight />
        </GlassButton>
      </div>
    </Card>
  );
}

function StatusDemo(): React.JSX.Element {
  const [n, setN] = useState(0);
  const [shown, setShown] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const mark = () => {
    setN((v) => v + 1);
    setShown(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShown(false), 2500);
  };
  return (
    <Card className="bg-canvas">
      <div className="flex items-center justify-between">
        <h3 className="text-headline text-label">Status capsule</h3>
        <GlassButton size="sm" variant="tinted" onClick={mark}>
          Mark a word
        </GlassButton>
      </div>
      <p className="text-caption-1 text-label-secondary">Rises 8 px over 240 ms; a newer mark replaces it.</p>
      <StatusLine page={50} className="mt-3">
        {shown ? (
          <StatusCapsule key={n} className="animate-rise" message={`Marked ×${n}`} action={{ label: 'Undo', countdownMs: 2500, onClick: () => setShown(false) }} />
        ) : undefined}
      </StatusLine>
    </Card>
  );
}

function PillDemo(): React.JSX.Element {
  const [live, setLive] = useState(false);
  const [expanded, setExpanded] = useState(false);
  return (
    <Card className="bg-canvas">
      <h3 className="text-headline text-label">Pill: idle to live</h3>
      <p className="text-caption-1 text-label-secondary">Content pops in (160 ms); the chevron turns with the marks sheet.</p>
      <div className="mt-3 max-w-[366px]">
        {live ? (
          <SessionPill
            key="live"
            state="live"
            className="animate-pop"
            elapsed={9}
            count={0}
            scope="Free recitation"
            expanded={expanded}
            onToggle={() => setExpanded((v) => !v)}
            onFinish={() => {
              setLive(false);
              setExpanded(false);
            }}
          />
        ) : (
          <SessionPill key="idle" state="idle" className="animate-pop" onStart={() => setLive(true)} />
        )}
      </div>
    </Card>
  );
}

function SheetDemo(): React.JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <h3 className="text-headline text-label">Sheet</h3>
      <p className="text-caption-1 text-label-secondary">Drag to dismiss; the scrim fades with it; reduced motion swaps the slide for a fade.</p>
      <GlassButton variant="filled" className="mt-3" onClick={() => setOpen(true)}>
        Open sheet
      </GlassButton>
      <GlassSheet open={open} onOpenChange={setOpen} title="Settings" description="Changes apply as you make them.">
        <div className="corner-continuous mt-1 overflow-hidden rounded-2xl bg-fill-quaternary">
          {['Script', 'Layout', 'Text size', 'Past mistakes', 'Theme'].map((r) => (
            <div key={r} className="flex h-12 items-center border-b border-separator px-4 text-body text-label last:border-0">
              {r}
            </div>
          ))}
        </div>
        <p className="mt-2 px-4 text-footnote text-label-secondary">Imports merge; nothing is overwritten.</p>
      </GlassSheet>
    </Card>
  );
}

export function MotionSection(): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Curves />
      <PageTurn />
      <StatusDemo />
      <PillDemo />
      <SheetDemo />
      <Card>
        <h3 className="text-headline text-label">Reduced motion</h3>
        <p className="mt-1 text-footnote text-label-secondary">
          Under prefers-reduced-motion every duration above 100 ms drops to 120 ms, springs become linear fades, travel distance goes to
          zero, the ambient field stops and countdown rings hold still. Use the switch at the top to preview it here.
        </p>
      </Card>
    </div>
  );
}
