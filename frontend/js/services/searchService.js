// Keyword search: Japanese headword, reading (kana or romaji), Vietnamese and
// English names. Pure functions over a list of terms, no storage and no DOM.

import { normalize, compact, romajiKey, syllables } from '../utils/text.js';

const KANA = /[ぁ-ゖ]/;
const ASCII = /^[a-z0-9]+$/;
const MIN_ROMAJI_INSIDE = 3;

const dropLongMarks = (value) => value.replace(/ー/g, '');

const indexCache = new WeakMap();

function indexOf(term) {
  let index = indexCache.get(term);
  if (!index) {
    const aliases = term.aliases ?? [];
    const latin = (value) => ({ key: compact(value), plain: syllables(value).map((s) => s.plain), marks: syllables(value) });
    index = {
      // Listed in priority order: an earlier field ranks higher.
      japanese: [term.kanji, term.reading, ...aliases].filter(Boolean).map(compact),
      names: [term.vi, term.en, ...aliases.filter((a) => /^[\x20-\x7e]+$/.test(a)), term.shortDesc].filter(Boolean).map(latin),
      romaji: [term.romaji, ...aliases.filter((a) => /^[\x20-\x7e]+$/.test(a))].filter(Boolean).map(romajiKey),
      words: syllables([term.kanji, term.reading, term.romaji, term.vi, term.en, term.shortDesc, ...aliases].filter(Boolean).join(' '))
    };
    indexCache.set(term, index);
  }
  return index;
}

// 0 = equal, 1 = starts with, 2 = contains, null = no match.
function level(text, key) {
  if (text === key) return 0;
  if (text.startsWith(key)) return 1;
  return text.includes(key) ? 2 : null;
}

// Vietnamese typed with diacritics must agree with them: "mảng" is not "mạng".
function sameSyllable(typed, found, isLast) {
  const baseOk = isLast ? found.base.startsWith(typed.base) : found.base === typed.base;
  return baseOk && (!typed.tone || typed.tone === found.tone);
}

// Latin names match from the start of a word only, so "an" does not hit "toàn".
function nameLevel(name, query, strict) {
  const start = name.marks.findIndex((_, i) =>
    query.syllables.every((typed, j) => {
      const found = name.marks[i + j];
      if (!found) return false;
      const isLast = j === query.syllables.length - 1;
      if (strict) return sameSyllable(typed, found, isLast);
      return isLast ? found.plain.startsWith(typed.plain) : found.plain === typed.plain;
    })
  );
  if (!strict && name.key === query.key) return 0;
  if (!strict && name.key.startsWith(query.key)) return 1;
  if (start === -1) return null;
  const whole = start === 0 && name.marks.length === query.syllables.length
    && name.marks.at(-1).base === query.syllables.at(-1).base;
  if (whole) return 0;
  return start === 0 ? 1 : 2;
}

// Lower rank is better; null means no match.
function rankTerm(term, query, strict) {
  const index = indexOf(term);
  let best = null;
  const offer = (matchLevel, field) => {
    if (matchLevel === null) return;
    const rank = matchLevel * 10 + field;
    if (best === null || rank < best) best = rank;
  };

  if (!strict) {
    index.japanese.forEach((text, i) => {
      offer(level(text, query.key), Math.min(i, 2));
      // コンピュータ / コンピューター: tolerate a missing or extra long mark.
      if (query.looseKana) offer(level(dropLongMarks(text), query.looseKana), 2.5);
    });
    if (query.romaji) {
      index.romaji.forEach((text) => {
        const found = level(text, query.romaji);
        if (found !== 2 || query.romaji.length >= MIN_ROMAJI_INSIDE) offer(found, 5);
      });
    }
  }
  index.names.forEach((name, i) => offer(nameLevel(name, query, strict), 3 + Math.min(i, 2) * 0.5));

  // Every word of the query starts some word of the entry, in any order.
  if (best === null && query.syllables.length > 1
    && query.syllables.every((s) => index.words.some((w) => strict ? sameSyllable(s, w, true) : w.plain.startsWith(s.plain)))) {
    best = 30;
  }
  return best;
}

export function matchByKeyword(terms, rawQuery) {
  if (!normalize(rawQuery)) return terms;
  const key = compact(rawQuery);
  if (!key) return []; // punctuation only

  const typed = syllables(rawQuery);
  const loose = dropLongMarks(key);
  const query = {
    key,
    syllables: typed,
    looseKana: KANA.test(key) && loose.length >= 2 ? loose : '',
    romaji: ASCII.test(key) ? romajiKey(rawQuery) : ''
  };

  const run = (strict) => terms
    .map((term) => ({ term, rank: rankTerm(term, query, strict) }))
    .filter((item) => item.rank !== null)
    .sort((a, b) => a.rank - b.rank)
    .map((item) => item.term);

  // Keep explicitly typed Vietnamese marks. Falling back to plain letters when
  // nothing matched would turn "mạng" into "mảng" or "mật" into "mất".
  if (typed.some((s) => s.tone || /[ăâêôơưđ]/.test(s.base))) return run(true);
  return run(false);
}
