// Search by Vietnamese description: the user does not remember the term and
// describes it. Pure functions, no AI service.
//
// 1. The description is cut into units: a synonym phrase (data/synonyms.js) or a
//    single meaningful syllable.
// 2. Each unit is looked up in every Vietnamese text of a term. Diacritics, no
//    diacritics, Telex leftovers and one-letter typos are accepted.
// 3. Terms are ranked by the share of the description they explain (rare units
//    weigh more), plus a bonus for syllables found next to each other.

import { SYNONYMS } from '../data/synonyms.js';
import { syllables, normalize } from '../utils/text.js';

const MAX_RESULTS = 8;
const MAX_QUERY_LENGTH = 200;
const MIN_COVERAGE = 0.42;
const STRONG_WEIGHT = 0.85; // fields that describe the term itself, not an analogy
const KEEP_RATIO = 0.55;
// Natural sentences carry many extra words. When nothing is convincing, a few
// weaker matches are offered and marked as guesses.
const NEAR_COVERAGE = 0.28;
const MAX_NEAR = 3; // drop results far weaker than the best one
const PAIR_BONUS = 0.12;
const MAX_PAIR_BONUS = 0.5;
const NAME_BONUS = 0.6;
const PHRASE_BONUS = 0.8;

const FIELDS = [
  { weight: 1, get: (t) => [t.vi] },
  { weight: 1, get: (t) => t.keywords ?? [] },
  { weight: 0.9, get: (t) => [t.viDesc] },
  { weight: 0.85, get: (t) => [t.shortDesc] },
  { weight: 0.55, get: (t) => [t.daily?.vi] },
  { weight: 0.4, get: (t) => [t.deepExpl] }
];

const SCORE = { exact: 1, synonym: 0.85, noTone: 0.75, typo: 0.6 };

const STOP = new Set(
  syllables(
    'là của một các những để khi thì mà và hay hoặc có được bị cho với trong ngoài cái con gì nào sao thế này đó kia ấy ' +
    'rất cũng đã đang sẽ ở về từ theo như người ta mình tôi em bạn việc cách làm dùng giúp phải biết gọi nên xem lại ra vào đi đến'
  ).map((s) => s.key)
);
// Typed without diacritics: only fillers that cannot be confused with a real word.
const PLAIN_STOP = new Set('la cua mot cac nhung khi thi ma va hay co bi cho voi trong cai gi nao nay cung da dang se de'.split(' '));

// Does a syllable of the query agree with one from a text?
function agrees(typed, found) {
  return typed.marked ? typed.base === found.base && typed.tone === found.tone : typed.plain === found.plain;
}

function findPhrase(list, phrase) {
  return list.some((_, i) => phrase.every((typed, j) => list[i + j] && agrees(typed, list[i + j])));
}

const GROUPS = SYNONYMS.map((group) => group.map((phrase) => syllables(phrase)));

const docCache = new WeakMap();

function docOf(term) {
  let doc = docCache.get(term);
  if (!doc) {
    const fields = FIELDS.flatMap((field) =>
      field.get(term).filter(Boolean).map((text) => ({ weight: field.weight, list: syllables(text) }))
    );
    const groups = new Map(); // synonym group index -> best field weight
    GROUPS.forEach((group, index) => {
      fields.forEach(({ weight, list }) => {
        if (weight > (groups.get(index) ?? 0) && group.some((phrase) => findPhrase(list, phrase))) groups.set(index, weight);
      });
    });
    doc = { fields, groups, name: syllables(term.vi) };
    docCache.set(term, doc);
  }
  return doc;
}

// A synonym phrase the user typed, starting at position i. One-syllable
// Vietnamese words are ambiguous without diacritics ("cho" / "chờ"), so those
// only count when typed with diacritics or when the word has none by nature.
function phraseAt(typed, i) {
  let best = null;
  GROUPS.forEach((group, index) => {
    group.forEach((phrase) => {
      if (best && phrase.length <= best.length) return;
      const fits = phrase.every((word, j) => {
        const input = typed[i + j];
        if (!input) return false;
        if (input.marked) return input.base === word.base && input.tone === word.tone;
        return input.plain === word.plain && (phrase.length > 1 || !word.marked);
      });
      if (fits) best = { group: index, length: phrase.length };
    });
  });
  return best;
}

function toUnits(typed) {
  const units = [];
  for (let i = 0; i < typed.length;) {
    const phrase = phraseAt(typed, i);
    if (phrase) {
      units.push({ group: phrase.group, words: typed.slice(i, i + phrase.length) });
      i += phrase.length;
    } else {
      const word = typed[i];
      const filler = word.marked ? STOP.has(word.key) : PLAIN_STOP.has(word.plain) || word.plain.length < 2;
      if (!filler) units.push({ words: [word] });
      i += 1;
    }
  }
  return units;
}

// True when the two differ by one inserted, missing, wrong or swapped letter.
function oneEdit(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1)
      || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.slice(i) === long.slice(i + 1);
}

// Decide how one typed syllable should be matched against the vocabulary.
function matcher(word, vocabulary) {
  if (word.marked && vocabulary.keys.has(word.key)) {
    return (found) => (found.key === word.key ? SCORE.exact : 0);
  }
  if (vocabulary.plain.has(word.plain)) {
    const score = word.marked ? SCORE.noTone : SCORE.exact;
    return (found) => (found.plain === word.plain ? score : 0);
  }
  // Unfinished Telex input such as "luwar" for "lửa".
  const telex = word.plain.replace(/w/g, '').replace(/(?<=[aeiouy][a-z]{0,2})[sfrxj]$/, '').replace(/dd/g, 'd');
  if (telex !== word.plain && vocabulary.plain.has(telex)) {
    return (found) => (found.plain === telex ? SCORE.typo : 0);
  }
  if (word.plain.length < 3) return () => 0;
  return (found) => (oneEdit(word.plain, found.plain) ? SCORE.typo : 0);
}

function unitScore(unit, doc, minWeight = 0) {
  const inGroup = unit.group === undefined ? 0 : doc.groups.get(unit.group) ?? 0;
  let best = inGroup >= minWeight ? inGroup * SCORE.synonym : 0;
  doc.fields.forEach(({ weight, list }) => {
    if (weight < minWeight || weight <= best) return;
    // Every syllable of the unit has to be present in the same text.
    const scores = unit.matchers.map((match) => list.reduce((top, found) => Math.max(top, match(found)), 0));
    best = Math.max(best, Math.min(...scores) * weight);
  });
  return best;
}

function pairBonus(typed, matchers, doc) {
  let bonus = 0;
  for (let i = 0; i + 1 < typed.length; i += 1) {
    let best = 0;
    doc.fields.forEach(({ weight, list }) => {
      if (list.some((found, j) => list[j + 1] && matchers[i](found) && matchers[i + 1](list[j + 1]))) best = Math.max(best, weight);
    });
    bonus += best * PAIR_BONUS;
  }
  return Math.min(bonus, MAX_PAIR_BONUS);
}

export function matchByDescription(terms, rawQuery) {
  const typed = syllables(String(rawQuery ?? '').slice(0, MAX_QUERY_LENGTH)).filter((s) => normalize(s.plain));
  if (!typed.length || !terms.length) return [];

  const docs = terms.map((term) => ({ term, doc: docOf(term) }));
  const vocabulary = { keys: new Set(), plain: new Set() };
  docs.forEach(({ doc }) => doc.fields.forEach(({ list }) => list.forEach((s) => {
    vocabulary.keys.add(s.key);
    vocabulary.plain.add(s.plain);
  })));

  const matchers = typed.map((word) => matcher(word, vocabulary));
  const units = toUnits(typed).map((unit) => ({
    ...unit,
    matchers: unit.words.map((word) => matchers[typed.indexOf(word)])
  }));
  if (!units.length) return [];

  const table = docs.map(({ term, doc }) => ({ term, doc, scores: units.map((unit) => unitScore(unit, doc)) }));
  const weights = units.map((_, i) => {
    const frequency = table.filter((row) => row.scores[i] > 0).length;
    // A word no term uses says little about which term is meant.
    return Math.log(1 + table.length / (1 + (frequency || 3)));
  });
  const total = weights.reduce((sum, w) => sum + w, 0);
  const needed = Math.min(2, units.length);

  const ranked = table
    .map(({ term, doc, scores }) => {
      const coverage = scores.reduce((sum, s, i) => sum + s * weights[i], 0) / total;
      // An everyday analogy alone ("giống công thức nấu ăn") is not enough: part
      // of the description has to match what the term actually means.
      const strong = units.filter((unit) => unitScore(unit, doc, STRONG_WEIGHT) > 0).length;
      if (coverage < NEAR_COVERAGE || strong < needed) return null;
      const named = doc.name.length > 1 && findPhrase(typed, doc.name);
      // A whole explanation matching a strong field is better evidence than
      // a few shared words (e.g. public-key encryption versus decryption).
      const exactField = typed.length > 1 && doc.fields.some(({ weight, list }) =>
        weight >= STRONG_WEIGHT && list.length === typed.length && findPhrase(typed, list));
      return { term, coverage, score: coverage + pairBonus(typed, matchers, doc)
        + (named ? NAME_BONUS : 0) + (exactField ? PHRASE_BONUS : 0) };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  const sure = ranked.filter((item) => item.coverage >= MIN_COVERAGE);
  // A guess still needs two neighbouring syllables to appear together.
  const found = sure.length ? sure : ranked.filter((item) => item.score - item.coverage >= PAIR_BONUS * 0.8).slice(0, MAX_NEAR);
  const results = found
    .filter((item) => item.score >= found[0].score * KEEP_RATIO)
    .slice(0, MAX_RESULTS)
    .map((item) => item.term);
  // Lets the screen say that these are only guesses.
  results.approximate = !sure.length && results.length > 0;
  return results;
}
