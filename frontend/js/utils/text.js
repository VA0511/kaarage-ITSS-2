// Lowercase and strip Vietnamese diacritics so "khoa chinh" matches "Khóa chính".
// NFKC first folds full-width letters and half-width kana. Only Latin combining
// marks are removed, then NFC re-joins Japanese dakuten (so か never matches が).
export function normalize(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .normalize('NFC')
    .replace(/đ/g, 'd')
    .trim();
}

export function toHiragana(value) {
  return value.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

// Comparison key for headwords and readings: katakana = hiragana, and spaces and
// punctuation are ignored ("shu-kii" = "shukii").
export function compact(value) {
  return toHiragana(normalize(value)).replace(/[^\p{L}\p{M}\p{N}ー]/gu, '').replace(/・/g, '');
}

// One spelling for the common romanisation styles: shi/si, tsu/tu, ja/zya,
// and long vowels (ou/oo/o, uu/u, ...). Apply to both the query and the data.
const ROMAJI_RULES = [
  [/sh(?=[auo])/g, 'sy'], [/shi/g, 'si'],
  [/ch(?=[auo])/g, 'ty'], [/chi/g, 'ti'],
  [/tsu/g, 'tu'], [/fu/g, 'hu'],
  [/j(?=[auo])/g, 'zy'], [/ji/g, 'zi'],
  [/o[ou]/g, 'o'], [/([aiue])\1/g, '$1']
];

export function romajiKey(value) {
  const letters = normalize(value).replace(/[^a-z0-9]/g, '');
  return ROMAJI_RULES.reduce((text, [pattern, to]) => text.replace(pattern, to), letters);
}

// ---------- Vietnamese syllables ----------

const TONES = /[̣̀́̃̉]/g;

// A syllable split into: base (keeps â ă ê ô ơ ư đ), tone mark, and plain letters.
// Comparing these ignores where the tone is written ("hoá" = "hóa").
export function syllable(word) {
  const lower = word.normalize('NFC').toLowerCase();
  const decomposed = lower.normalize('NFD');
  const tone = (decomposed.match(TONES) || []).join('');
  const base = decomposed.replace(TONES, '').normalize('NFC');
  const plain = normalize(lower);
  return { base, tone, plain, key: base + tone, marked: base !== plain || tone !== '' };
}

export function syllables(value) {
  return (String(value ?? '').normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).map(syllable);
}
