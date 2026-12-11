'use client';

/*
 * Adapted from the 21st.dev "Sticky Header" by ddoemonn
 * (https://21st.dev/@ddoemonn/components/sticky-header): a large title that condenses into a compact
 * bar as its scroll container scrolls, with a hairline that lifts in once content passes under it,
 * plus leading and action slots. Rebuilt without a motion library: a scroll listener sets
 * data-scroll-edge (F020 reads the attribute) and data-condensed; CSS does the rest. The compact
 * bar's title fades in only after the large title has left, as on iOS.
 *
 * EditableTitle (F206, Gate 3): the session label *is* the large title, edited in place. A pencil
 * puts the caret in it; Enter saves (via blur), Esc reverts, blank clears to the placeholder. The
 * field is as wide as its text (growing as you type, up to the row), so the pencil sits beside it.
 */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * True once `target` (or the window) has scrolled past `threshold` px. The F020 rule: the scroll
 * edge appears after 4 px and disappears at the top.
 */
export function useScrollEdge(target?: React.RefObject<HTMLElement | null>, threshold = 4): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = target?.current ?? null;
    const read = () => setOn((el ? el.scrollTop : window.scrollY) > threshold);
    const src: HTMLElement | Window = el ?? window;
    read();
    src.addEventListener('scroll', read, { passive: true });
    return () => src.removeEventListener('scroll', read);
  }, [target, threshold]);
  return on;
}

/** `‹ Progress`: the back control of a pushed view. A real link, so browser history works. */
export function BackCapsule({ href, label, className }: { href: string; label: string; className?: string }): React.JSX.Element {
  return (
    <Link
      href={href}
      data-back
      className={cn('press focus-ring glass-thick glass-flat inline-flex h-11 items-center gap-0.5 rounded-full pr-4 pl-2 text-callout font-semibold text-tint outline-none', className)}
    >
      <ChevronLeft className="size-5" strokeWidth={2.4} aria-hidden />
      {label}
    </Link>
  );
}

/**
 * The tabs' header: a 44 px compact bar (sticky) over a 34/41 large title in the content. When the
 * large title scrolls under the bar, the bar gains glass and a hairline and shows the title small.
 * On desktop (`keepLarge`) the title stays large and only the edge appears.
 */
export function LargeTitleHeader({
  title,
  subtitle,
  leading,
  actions,
  scrollRoot,
  keepLarge = false,
  titleSlot,
  className,
}: {
  title: string;
  subtitle?: React.ReactNode;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  /** The scrolling element, when it is not the window (previews, split panes). */
  scrollRoot?: React.RefObject<HTMLElement | null>;
  keepLarge?: boolean;
  /** Replaces the large h1 (e.g. an EditableTitle). `title` still names the compact bar. */
  titleSlot?: React.ReactNode;
  className?: string;
}): React.JSX.Element {
  const edge = useScrollEdge(scrollRoot);
  const titleRef = useRef<HTMLDivElement>(null);
  const [condensed, setCondensed] = useState(false);

  useEffect(() => {
    const el = titleRef.current;
    if (!el || keepLarge) return;
    const io = new IntersectionObserver(([e]) => setCondensed(!e.isIntersecting), {
      root: scrollRoot?.current ?? null,
      rootMargin: '-44px 0px 0px 0px',
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [keepLarge, scrollRoot]);

  return (
    <>
      <div
        data-title-bar
        data-scroll-edge={edge ? 'on' : 'off'}
        data-condensed={condensed ? 'true' : 'false'}
        className={cn(
          'sticky top-0 z-30 grid h-11 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 transition-[background-color,box-shadow] duration-[var(--dur-base)]',
          edge && 'glass-bar',
          className,
        )}
      >
        <div className="flex min-w-0 items-center justify-start">{leading}</div>
        <p
          aria-hidden
          className={cn(
            'truncate text-headline text-label transition-opacity duration-[var(--dur-fast)]',
            condensed ? 'opacity-100' : 'opacity-0',
          )}
        >
          {title}
        </p>
        <div className="flex min-w-0 items-center justify-end gap-2">{actions}</div>
      </div>
      {/* 12 px of air under the compact bar (GATE4: the phone title sat tight under the band) */}
      <div className="px-4 pt-3 pb-3">
        <div ref={titleRef}>{titleSlot ?? <h1 className="text-large-title text-label">{title}</h1>}</div>
        {subtitle && <p className="mt-0.5 text-subhead text-label-secondary">{subtitle}</p>}
      </div>
    </>
  );
}

export function EditableTitle({
  value,
  onCommit,
  placeholder = 'Add a label',
  maxLength = 80,
  className,
  ...rest
}: {
  /** The saved value ('' = none). */
  value: string;
  /** Called on blur when the trimmed text changed; '' clears. */
  onCommit(next: string): void;
  placeholder?: string;
  maxLength?: number;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'className'>): React.JSX.Element {
  const [draft, setDraft] = useState(value);
  const [saved, setSaved] = useState(value);
  if (saved !== value) {
    setSaved(value);
    setDraft(value);
  }
  const input = useRef<HTMLInputElement>(null);
  return (
    <div data-editable-title className={cn('group flex min-w-0 items-center gap-2', className)}>
      {/* The field sizes to its text: an invisible copy (the draft, or the placeholder when empty,
          plus a space for the caret) sets the box's width, up to the row's width, and the input
          fills that box. Longer text scrolls inside the field. */}
      <span className="relative -mx-1.5 block max-w-full min-w-0 flex-initial">
        <span aria-hidden className="invisible block overflow-hidden px-1.5 text-large-title whitespace-pre">
          {(draft || placeholder) + ' '}
        </span>
        <input
          ref={input}
          value={draft}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const next = draft.trim();
            if (next !== value.trim()) onCommit(next);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') {
              setDraft(value);
              const el = e.currentTarget;
              requestAnimationFrame(() => el.blur());
            }
          }}
          className={cn(
            'absolute inset-0 size-full min-w-0 rounded-[var(--radius-md)] bg-transparent px-1.5 text-large-title text-label outline-none',
            'placeholder:text-label-secondary hover:bg-fill-quaternary focus-visible:bg-fill-quaternary focus-visible:shadow-[0_0_0_2px_var(--focus)]',
          )}
          {...rest}
        />
      </span>
      <button
        type="button"
        aria-label="Edit label"
        onClick={() => input.current?.focus()}
        className="press focus-ring grid size-8 shrink-0 place-items-center rounded-full text-label-secondary outline-none hover:bg-fill-quaternary hover:text-tint"
      >
        <Pencil className="size-4" aria-hidden />
      </button>
    </div>
  );
}
