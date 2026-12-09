import { describe, expect, it } from 'vitest';
import {
  CENTERED_LINES,
  compareWordKeys,
  isVerseKey,
  juzOfPage,
  pageOfVerse,
  pagesOfJuz,
  parseVerseKey,
  parseWordKey,
  surahsOfPage,
  SURAHS,
  JUZS,
  PAGES,
  verseKeyOf,
} from './meta';
import { parseTajweed } from './tajweed';
import { readerHref } from '../nav';

describe('meta', () => {
  it('has the pinned counts', () => {
    expect(SURAHS).toHaveLength(114);
    expect(JUZS).toHaveLength(30);
    expect(PAGES).toHaveLength(604);
    expect(SURAHS.reduce((a, s) => a + s.verses, 0)).toBe(6236);
  });

  it('maps verses to pages', () => {
    expect(pageOfVerse('2:255')).toBe(42);
    expect(pageOfVerse('114:6')).toBe(604);
    expect(pageOfVerse('1:1')).toBe(1);
    expect(pageOfVerse('2:282')).toBe(48);
    expect(pageOfVerse('3:1')).toBe(50);
    expect(() => pageOfVerse('115:1')).toThrow(RangeError);
  });

  it('validates verse keys against the surah table', () => {
    expect(isVerseKey('115:1')).toBe(false);
    expect(isVerseKey('2:255')).toBe(true);
    expect(isVerseKey('2:287')).toBe(false);
    expect(isVerseKey('1:0')).toBe(false);
    expect(isVerseKey('0:1')).toBe(false);
    expect(isVerseKey('2:2:2')).toBe(false);
    expect(isVerseKey('abc')).toBe(false);
  });

  it('resolves juz ranges', () => {
    expect(pagesOfJuz(30).to).toBe(604);
    expect(pagesOfJuz(1)).toEqual({ from: 1, to: 21 });
    expect(pagesOfJuz(30).from).toBe(582);
    expect(juzOfPage(1)).toBe(1);
    expect(juzOfPage(604)).toBe(30);
    expect(() => pagesOfJuz(31)).toThrow(RangeError);
  });

  it('parses and compares keys', () => {
    expect(parseWordKey('2:255:3')).toEqual({ surah: 2, ayah: 255, word: 3 });
    expect(parseVerseKey('2:255')).toEqual({ surah: 2, ayah: 255 });
    expect(verseKeyOf('2:255:3')).toBe('2:255');
    expect(compareWordKeys('2:10:1', '2:9:5')).toBeGreaterThan(0);
    expect(compareWordKeys('1:7:1', '2:1:1')).toBeLessThan(0);
    expect(compareWordKeys('3:3:3', '3:3:3')).toBe(0);
    expect(surahsOfPage(50)).toEqual([3]);
    expect(surahsOfPage(604)).toEqual([112, 113, 114]);
  });

  it('exports the verified centred lines', () => {
    expect(CENTERED_LINES[1]).toBe('all');
    expect(CENTERED_LINES[604]).toEqual([4, 9, 14, 15]);
  });
});

describe('parseTajweed', () => {
  it('splits rule segments', () => {
    const segs = parseTajweed('<rule class=ham_wasl>ٱ</rule>للَّهِ');
    expect(segs).toHaveLength(2);
    expect(segs[0]).toEqual({ text: 'ٱ', rule: 'ham_wasl' });
    expect(segs[1]).toEqual({ text: 'للَّهِ' });
  });
  it('handles plain text, quoted classes and stray tags', () => {
    expect(parseTajweed('١')).toEqual([{ text: '١' }]);
    expect(parseTajweed('a<rule class="ghunnah">b</rule>c<span class=end>d</span>')).toEqual([
      { text: 'a' },
      { text: 'b', rule: 'ghunnah' },
      { text: 'cd' },
    ]);
    expect(parseTajweed('')).toEqual([]);
  });
});

describe('readerHref', () => {
  it('builds reader URLs', () => {
    expect(readerHref({ verse: '2:255', word: 3 })).toBe('/?v=2:255&w=3');
    expect(readerHref({ verse: '2:255' })).toBe('/?v=2:255');
    expect(readerHref({ page: 50 })).toBe('/?p=50');
    expect(readerHref({ page: 999 })).toBe('/?p=604');
  });
});
