'use client';

/*
 * Row anatomy adapted from the 21st.dev "Preferences Card" by ssych ui
 * (https://21st.dev/@ssychui/components/preferences-card): a leading tile, a title over a one-line
 * hint, and a trailing chevron, with a soft hover lift instead of a border. Rebuilt as an iOS inset
 * grouped list: caps section header, rounded surface card, hairlines inset to the text column, an
 * optional footnote, and real links or buttons per row. No motion library; the panel push is left out.
 */

import { forwardRef } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Spinner } from './GlassButton';

/** A titled group: caps header (with an optional trailing link), the inset card, a footnote. */
export function ListSection({
  header,
  trailing,
  footer,
  children,
  className,
  ...rest
}: {
  header?: React.ReactNode;
  trailing?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>): React.JSX.Element {
  return (
    <section className={cn('flex flex-col', className)} {...rest}>
      {(header || trailing) && (
        <div className="flex min-h-8 items-end justify-between gap-3 px-4 pb-1.5">
          {header && <h3 className="text-footnote font-semibold tracking-[0.06em] text-label-secondary uppercase">{header}</h3>}
          {trailing && <div className="text-subhead">{trailing}</div>}
        </div>
      )}
      <ListGroup>{children}</ListGroup>
      {footer && <p className="px-4 pt-1.5 text-footnote text-label-secondary">{footer}</p>}
    </section>
  );
}

/** The inset rounded card. Rows inside get hairlines between them, inset to the text column. */
export function ListGroup({ children, className }: { children: React.ReactNode; className?: string }): React.JSX.Element {
  return (
    <div
      data-list-group
      className={cn(
        'corner-continuous overflow-hidden rounded-[var(--radius-xl)] bg-surface shadow-[0_0_0_0.5px_var(--separator)]',
        '[&>*+*]:relative [&>*+*]:before:absolute [&>*+*]:before:top-0 [&>*+*]:before:right-0 [&>*+*]:before:left-[var(--row-inset,1rem)] [&>*+*]:before:h-px [&>*+*]:before:scale-y-50 [&>*+*]:before:bg-separator [&>*+*]:before:content-[""]',
        className,
      )}
    >
      {children}
    </div>
  );
}

type RowBase = {
  /** 28px tile, glyph or badge before the text. Sets the hairline inset to the text column. */
  leading?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Right-aligned value (secondary label colour), e.g. "8 min". */
  detail?: React.ReactNode;
  /** Arbitrary trailing control (switch, Arabic word, button). */
  trailing?: React.ReactNode;
  chevron?: boolean;
  destructive?: boolean;
  className?: string;
};

function RowInner({ leading, title, subtitle, detail, trailing, chevron, destructive }: RowBase): React.JSX.Element {
  return (
    <>
      {leading && <span className="flex shrink-0 items-center justify-center">{leading}</span>}
      <span className="flex min-w-0 flex-1 flex-col py-2.5">
        <span className={cn('text-body', destructive ? 'text-mistake-text' : 'text-label')}>{title}</span>
        {subtitle && <span className="text-subhead text-label-secondary">{subtitle}</span>}
      </span>
      {detail && <span className="shrink-0 text-body text-label-secondary tabular-nums">{detail}</span>}
      {trailing && <span className="flex shrink-0 items-center">{trailing}</span>}
      {chevron && <ChevronRight className="size-4 shrink-0 text-label-tertiary" strokeWidth={2.6} aria-hidden />}
    </>
  );
}

const rowCls = (leading: boolean, interactive: boolean, className?: string) =>
  cn(
    'flex min-h-11 w-full items-center gap-3 px-4 text-left outline-none',
    leading && '[--row-inset:3.75rem]',
    interactive && 'focus-ring-inset transition-colors duration-[var(--dur-fast)] hover:bg-fill-quaternary active:bg-fill-tertiary',
    className,
  );

/** A static row (no action). */
export function ListRow(props: RowBase & Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>): React.JSX.Element {
  const { leading, title, subtitle, detail, trailing, chevron, destructive, className, ...rest } = props;
  return (
    <div data-list-row className={rowCls(!!leading, false, className)} {...rest}>
      <RowInner {...{ leading, title, subtitle, detail, trailing, chevron, destructive }} />
    </div>
  );
}

/** A row that navigates. Chevron on by default. */
export function ListLinkRow({ href, chevron = true, ...props }: RowBase & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'title'>): React.JSX.Element {
  const { leading, title, subtitle, detail, trailing, destructive, className, ...rest } = props;
  return (
    <Link href={href} data-list-row className={rowCls(!!leading, true, className)} {...rest}>
      <RowInner {...{ leading, title, subtitle, detail, trailing, chevron, destructive }} />
    </Link>
  );
}

/** A row that acts (opens a sheet, exports, deletes). */
export const ListButtonRow = forwardRef<
  HTMLButtonElement,
  RowBase & { /** Busy: a spinner replaces the trailing content; aria-busy; taps ignored. */ loading?: boolean } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'>
>(function ListButtonRow(props, ref) {
  const { leading, title, subtitle, detail, trailing, chevron, destructive, loading = false, className, type, onClick, ...rest } = props;
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      data-list-row
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={loading ? (e) => e.preventDefault() : onClick}
      className={rowCls(!!leading, true, cn(loading && 'cursor-progress', className))}
      {...rest}
    >
      <RowInner
        {...{ leading, title, subtitle, destructive }}
        detail={loading ? undefined : detail}
        chevron={loading ? false : chevron}
        trailing={loading ? <Spinner className="text-label-secondary" /> : trailing}
      />
    </button>
  );
});

/** The 28px rounded tile for a row's leading icon. */
export function RowIcon({ children, tone = 'gray' }: { children: React.ReactNode; tone?: 'gray' | 'tint' | 'mistake' }): React.JSX.Element {
  return (
    <span
      className={cn(
        'flex size-7 items-center justify-center rounded-[var(--radius-sm)] [&_svg]:size-4',
        tone === 'gray' && 'bg-fill-tertiary text-label-secondary',
        tone === 'tint' && 'bg-tint-fill text-tint',
        tone === 'mistake' && 'bg-mistake-1 text-mistake-text',
      )}
    >
      {children}
    </span>
  );
}

/** A thin proportional bar under a row title (By surah counts). Neutral ink, never a second accent. */
export function MeterBar({ value, max, tone = 'mistake', className }: { value: number; max: number; tone?: 'mistake' | 'ink'; className?: string }): React.JSX.Element {
  const pct = max > 0 ? Math.max(2, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span aria-hidden className={cn('block h-1 w-full overflow-hidden rounded-full bg-fill-tertiary', className)}>
      <span className={cn('block h-full rounded-full', tone === 'mistake' ? 'bg-mistake' : 'bg-label-secondary')} style={{ width: `${pct}%` }} />
    </span>
  );
}
