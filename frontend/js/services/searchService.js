// Search logic. Pure functions over a list of terms, no storage and no DOM.

import { normalize, compact } from '../utils/text.js';

// ---------- Keyword search (Japanese, reading, Vietnamese, English) ----------

const indexCache = new WeakMap();

function indexOf(term) {
  let index = indexCache.get(term);
  if (!index) {
    index = {
      // Fields in priority order; a hit in an earlier field ranks higher.
      keys: [term.kanji, term.reading, term.romaji, term.vi, term.en].map((v) => compact(v)),
      text: normalize([term.kanji, term.reading, term.romaji, term.vi, term.en, term.shortDesc].filter(Boolean).join(' ')),
      viExact: String(term.vi ?? '').toLowerCase().normalize('NFC')
    };
    indexCache.set(term, index);
  }
  return index;
}

// Lower rank is better; null means no match.
function rankTerm(term, query) {
  const { keys, text, viExact } = indexOf(term);
  // Typed with the right Vietnamese diacritics: prefer it over look-alikes.
  const diacriticBonus = viExact.includes(query.raw) ? 0 : 0.5;

  if (query.key) {
    for (const [weight, test] of [[0, 'equals'], [10, 'startsWith'], [20, 'includes']]) {
      const field = keys.findIndex((k) => (test === 'equals' ? k === query.key : k[test](query.key)));
      if (field !== -1) return weight + field + diacriticBonus;
    }
  }
  // Every word of the query appears somewhere, in any order.
  if (query.words.length && query.words.every((w) => text.includes(w))) return 30 + diacriticBonus;
  return null;
}

export function matchByKeyword(terms, rawQuery) {
  const normalized = normalize(rawQuery);
  if (!normalized) return terms;
  const query = {
    raw: rawQuery.trim().toLowerCase().normalize('NFC'),
    key: compact(rawQuery),
    words: normalized.split(/\s+/)
  };
  return terms
    .map((term) => ({ term, rank: rankTerm(term, query) }))
    .filter((item) => item.rank !== null)
    .sort((a, b) => a.rank - b.rank)
    .map((item) => item.term);
}

// ---------- Search by Vietnamese description (first version) ----------
// Scores each term by how many meaningful words and word pairs of the
// description appear in its Vietnamese texts. No synonyms or typo handling yet.

const STOP_WORDS = new Set(
  ('là của một các những để khi thì mà và hay hoặc có được bị cho với trong ngoài trên dưới ' +
    'cái con gì nào sao thế này đó kia ấy rất cũng đã đang sẽ ra vào lại ở về từ theo như ' +
    'người ta mình tôi em việc cách làm dùng giúp nhau không cùng lúc nhiều phải biết gọi')
    .split(' ')
    .map((w) => w.normalize('NFC'))
);
// Used when the query is typed without diacritics: only unambiguous fillers.
const PLAIN_STOP_WORDS = new Set(['la', 'cua', 'mot', 'cac', 'nhung', 'khi', 'thi', 'gi', 'nao', 'cai', 'duoc', 'cho', 'voi', 'trong']);

const MAX_RESULTS = 8;
const MIN_COVERAGE = 0.35;

const words = (value) => String(value ?? '').toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+/gu) || [];

const descCache = new WeakMap();

function descriptionOf(term) {
  let doc = descCache.get(term);
  if (!doc) {
    const list = words([term.vi, term.viDesc, term.shortDesc, term.daily?.vi].filter(Boolean).join(' . '));
    const plain = list.map(normalize);
    doc = {
      exact: { words: new Set(list), text: ` ${list.join(' ')} ` },
      plain: { words: new Set(plain), text: ` ${plain.join(' ')} ` }
    };
    descCache.set(term, doc);
  }
  return doc;
}

export function matchByDescription(terms, rawQuery) {
  const typed = words(rawQuery);
  if (!typed.length) return [];

  const hasDiacritics = typed.some((w) => normalize(w) !== w);
  const mode = hasDiacritics ? 'exact' : 'plain';
  const queryWords = hasDiacritics ? typed : typed.map(normalize);
  const stop = hasDiacritics ? STOP_WORDS : PLAIN_STOP_WORDS;

  const keywords = [...new Set(queryWords.filter((w) => !stop.has(w)))];
  if (!keywords.length) return [];
  const pairs = queryWords.slice(1).map((w, i) => `${queryWords[i]} ${w}`);

  const docs = terms.map((term) => ({ term, doc: descriptionOf(term)[mode] }));
  // Rare words say more about a term than common ones.
  const weight = new Map(
    keywords.map((w) => [w, Math.log(1 + docs.length / (1 + docs.filter(({ doc }) => doc.words.has(w)).length))])
  );
  const total = keywords.reduce((sum, w) => sum + weight.get(w), 0);

  return docs
    .map(({ term, doc }) => {
      const hits = keywords.filter((w) => doc.words.has(w));
      const coverage = hits.reduce((sum, w) => sum + weight.get(w), 0) / total;
      const pairHits = pairs.filter((p) => doc.text.includes(` ${p} `)).length;
      return { term, coverage, score: coverage + pairHits * 0.15 };
    })
    .filter((item) => item.coverage >= MIN_COVERAGE)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map((item) => item.term);
}
