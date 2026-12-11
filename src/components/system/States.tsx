'use client';

/*
 * EmptyState / ErrorState: adapted from the 21st.dev "Empty State" by wensity
 * (https://21st.dev/@wensity/components/empty-state): optional icon tile, title, one supporting
 * line, an action slot. Our copy rule keeps it to one sentence and one button (F221, F241). The
 * spring-in is dropped; states appear without motion.
 *
 * Skeleton: adapted from the 21st.dev "Skeleton shimmer" by motiondotdev
 * (https://21st.dev/@motiondotdev/components/motion-skeleton-shimmer): blocks that keep the loaded
 * layout's shape with a slow moving highlight. Rebuilt in CSS (.skeleton) on fill tokens; the
 * shimmer stops under reduced motion.
 */

import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function EmptyState({
  icon,
  title,
  message,
  action,
  className,
  ...rest
}: {
  icon?: React.ReactNode;
  title?: string;
  message: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'title'>): React.JSX.Element {
  // A card with an icon disc, one balanced sentence and the action (GATE4 polish, wireframes
  // progress-empty / mistakes-empty / sessions-empty). `text-balance` evens the two lines on a phone,
  // and the 44ch measure keeps the app's one-sentence copy on one line on wide screens, so no word
  // ("reader.") is left alone on the last line.
  return (
    <div
      data-empty-state
      className={cn(
        'corner-continuous flex flex-col items-center gap-3 rounded-[var(--radius-2xl)] bg-surface px-6 py-10 text-center shadow-[0_0_0_0.5px_var(--separator)]',
        className,
      )}
      {...rest}
    >
      {icon && <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-fill-tertiary text-label-secondary [&_svg]:size-6">{icon}</span>}
      {title && <p className="text-headline text-label">{title}</p>}
      <p className="max-w-[44ch] text-subhead text-balance text-label-secondary">{message}</p>
      {action && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  action,
  className,
  ...rest
}: {
  title?: string;
  message: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'title'>): React.JSX.Element {
  return (
    <div role="alert" data-error-state className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)} {...rest}>
      <span className="flex size-14 items-center justify-center rounded-[var(--radius-xl)] bg-mistake-1 text-mistake-text">
        <AlertCircle className="size-6" aria-hidden />
      </span>
      {title && <p className="text-headline text-label">{title}</p>}
      <p className="max-w-[36ch] text-subhead text-label-secondary">{message}</p>
      {action && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

/** One placeholder block. Give it the size of what will load. */
export function Skeleton({ className }: { className?: string }): React.JSX.Element {
  return <span aria-hidden className={cn('skeleton block rounded-[var(--radius-sm)]', className)} />;
}

/** A loading region: announces once, shows placeholder lines in the loaded layout's shape. */
export function LoadingState({ label = 'Loading', lines = 3, className }: { label?: string; lines?: number; className?: string }): React.JSX.Element {
  return (
    <div role="status" aria-live="polite" data-loading-state className={cn('flex flex-col gap-3 p-4', className)}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn('h-4', i === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}
