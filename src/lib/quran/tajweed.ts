export interface TajweedSegment {
  text: string;
  rule?: string;
}

const RULE_RE = /<rule\s+class\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))\s*>([\s\S]*?)<\/rule>/gi;
const ANY_TAG_RE = /<\/?[a-z][^>]*>/gi;

function plain(text: string): string {
  return text.replace(ANY_TAG_RE, '');
}

/**
 * Parses quran.com `text_uthmani_tajweed` markup (`<rule class=ham_wasl>ٱ</rule>للَّهِ`) into
 * segments. Accepts unquoted or quoted class values; any other tag is dropped (its text kept).
 * Input is never nested. Never use dangerouslySetInnerHTML with this markup.
 */
export function parseTajweed(raw: string): TajweedSegment[] {
  const out: TajweedSegment[] = [];
  const push = (text: string, rule?: string) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.rule === rule) last.text += text;
    else out.push(rule ? { text, rule } : { text });
  };
  let cursor = 0;
  for (const m of raw.matchAll(RULE_RE)) {
    const index = m.index ?? 0;
    push(plain(raw.slice(cursor, index)));
    const rule = (m[1] ?? m[2] ?? m[3] ?? '').trim();
    push(plain(m[4]), rule || undefined);
    cursor = index + m[0].length;
  }
  push(plain(raw.slice(cursor)));
  return out;
}

/**
 * Plain Uthmani text for the Uthmanic Hafs font: the tajweed text with its rule tags dropped.
 * `text_uthmani` uses code points this font does not shape (U+06DF after waw draws a dotted
 * circle, e.g. 3:7:45), while the tajweed text uses the font's own encoding. Every Uthmanic Hafs rendering of Uthmani text goes through this (or the surah files'
 * `w`, which are built with it).
 */
export function stripTajweed(raw: string): string {
  return parseTajweed(raw)
    .map((s) => s.text)
    .join('');
}
