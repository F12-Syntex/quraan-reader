/**
 * IndoPak word text as the Nastaleeq font should draw it. `text_indopak` separates a word from its
 * waqf / ruku sign with spaces, en-spaces (U+2002/3), ZWSP and a trailing RLM (e.g. 112:3:2
 * "يَلِدۡ ⁠ ⁠ ۙ"). The sign is a zero-advance mark, so after a space it floats about a word-width
 * away, in the gap or past the column edge, and outside the word's box (mistake tints miss it).
 * Dropping the separators attaches the sign to its word; `endsWithWaqfSign` lets the renderer give
 * that word end padding for the sign's overhang.
 */
const SEPARATORS = /[\s​-‏  ]+/gu;
const TRAILING_SIGN = /[\u06D6-\u06DC\u06DE\u06E9\uE000-\uF8FF]$/u; // waqf, rub el hizb, sajdah, PUA signs

export function indopakText(raw: string): string {
  return raw.replace(SEPARATORS, '');
}

export function endsWithWaqfSign(text: string): boolean {
  return TRAILING_SIGN.test(text);
}
