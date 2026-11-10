/**
 * Glyph set for the Matrix rain: half-width katakana, digits and a few
 * kanji. The canvas fonts must include every character listed here
 * (see README, Fonts, for regenerating the DotGothic16 subset).
 */
const katakana = Array.from({ length: 0xff9d - 0xff66 + 1 }, (_, i) => String.fromCharCode(0xff66 + i)).join('');
export const rainGlyphs = katakana + '0123456789' + '作創数知道';
