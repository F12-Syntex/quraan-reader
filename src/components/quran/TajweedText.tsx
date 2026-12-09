'use client';

import { useMemo } from 'react';
import { parseTajweed } from '@/lib/quran/tajweed';

/** Renders quran.com rule-tagged text as coloured spans (`.tj-<rule>` in globals.css). */
export function TajweedText({ raw }: { raw: string }): React.JSX.Element {
  const segments = useMemo(() => parseTajweed(raw), [raw]);
  return (
    <>
      {segments.map((s, i) =>
        s.rule ? (
          <span key={i} className={`tj-${s.rule}`}>
            {s.text}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}
