'use client';

/*
 * Keyboard reach (VALIDATION P2): every word on the page is a tab stop (F116, by design), so the
 * page controls after them are 100+ presses away. This link, the first stop in the reader content,
 * stays visually hidden until it is focused, then jumps over the words to the page navigation:
 * the status-line chevrons, or the margin arrows where those replace them (from 1024), and failing
 * both the session pill's primary action. Focus moves in a handler (no #hash: the reader's state
 * lives in the query string).
 */

const TARGETS = [
  'nav[data-reader-status] button:not(:disabled)',
  '[data-margin-arrows] button:not(:disabled)',
  '[data-reader-band] [data-session-bar] button:not(:disabled)',
];

function visible(el: HTMLElement): boolean {
  return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
}

export function SkipToControls(): React.JSX.Element {
  const jump = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    for (const sel of TARGETS) {
      const el = [...document.querySelectorAll<HTMLElement>(sel)].find(visible);
      if (el) {
        el.focus();
        return;
      }
    }
  };
  return (
    <a
      href="#page-controls"
      data-skip-link
      onClick={jump}
      className="glass-thick press focus-ring sr-only z-40 rounded-full text-subhead font-semibold text-label outline-none [--glass-elevation:var(--elev-float)] focus:not-sr-only focus:absolute focus:top-[calc(var(--page-top)+8px)] focus:left-[max(12px,var(--page-gutter))] focus:flex focus:h-11 focus:items-center focus:px-4"
    >
      Skip to page controls
    </a>
  );
}
