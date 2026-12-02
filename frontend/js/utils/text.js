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

// Comparison key for headwords and readings: katakana = hiragana, and spaces,
// hyphens, middle dots, brackets and slashes are ignored ("shu-kii" = "shukii").
export function compact(value) {
  return toHiragana(normalize(value)).replace(/[\s\-‐・･()/、。]/g, '');
}
