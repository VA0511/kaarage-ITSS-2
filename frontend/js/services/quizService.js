// Multiple-choice exercises built from the saved words. Pure functions: the
// random source is a parameter so the logic can be tested.

export const MIN_WORDS = 4;
export const MAX_QUESTIONS = 10;
const OPTION_COUNT = 4;
const HAN = /\p{Script=Han}/u;

// Hide the headword (and its kanji / katakana parts) inside an explanation.
function mask(text, term) {
  const parts = [term.kanji, ...term.kanji.split(/[（）()・]/), ...(term.kanji.match(/\p{Script=Han}{2,}|[ァ-ヶー]{3,}/gu) ?? [])];
  return parts
    .filter((part) => part.length >= 2)
    .sort((a, b) => b.length - a.length)
    .reduce((result, part) => result.replaceAll(part, '〇〇'), text);
}

export const QUESTION_TYPES = {
  meaning: {
    label: 'Chọn nghĩa tiếng Việt',
    instruction: 'Thuật ngữ này nghĩa là gì?',
    eligible: (t) => Boolean(t.vi),
    prompt: (t) => t.kanji,
    promptLang: 'ja',
    answer: (t) => t.vi,
    answerLang: 'vi'
  },
  term: {
    label: 'Chọn thuật ngữ tiếng Nhật',
    instruction: 'Thuật ngữ tiếng Nhật tương ứng là gì?',
    eligible: (t) => Boolean(t.vi),
    prompt: (t) => t.vi,
    promptLang: 'vi',
    answer: (t) => t.kanji,
    answerLang: 'ja'
  },
  reading: {
    label: 'Chọn cách đọc',
    instruction: 'Thuật ngữ này đọc thế nào?',
    // Katakana words read exactly as written, so only kanji words make a question.
    eligible: (t) => HAN.test(t.kanji) && Boolean(t.reading),
    prompt: (t) => t.kanji,
    promptLang: 'ja',
    answer: (t) => t.reading,
    answerLang: 'ja'
  },
  explain: {
    label: 'Đọc giải thích tiếng Nhật',
    instruction: 'Đoạn giải thích này nói về thuật ngữ nào?',
    eligible: (t) => Boolean(t.plainJp),
    prompt: (t) => mask(t.plainJp, t),
    promptLang: 'ja',
    answer: (t) => t.kanji,
    answerLang: 'ja'
  }
};

export const MIXED = 'mixed';

// Words that can appear in exercises (quick notes have no meaning to ask about).
export function quizWords(terms) {
  return terms.filter((t) => !t.isNote && t.vi);
}

export function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Wrong answers come from other saved words first, then the same subject.
function makeQuestion(term, typeId, saved, glossary, random) {
  const type = QUESTION_TYPES[typeId];
  const savedIds = new Set(saved.map((t) => t.id));
  const others = quizWords(glossary).filter((t) => t.id !== term.id && type.eligible(t));
  const ordered = [
    ...shuffle(others.filter((t) => savedIds.has(t.id)), random),
    ...shuffle(others.filter((t) => !savedIds.has(t.id) && t.lesson === term.lesson), random),
    ...shuffle(others.filter((t) => !savedIds.has(t.id) && t.lesson !== term.lesson), random)
  ];

  const options = [{ id: term.id, label: type.answer(term) }];
  for (const other of ordered) {
    if (options.length === OPTION_COUNT) break;
    const label = type.answer(other);
    if (!options.some((o) => o.label === label)) options.push({ id: other.id, label });
  }
  return { termId: term.id, type: typeId, options: shuffle(options, random) };
}

// Returns [] when there are not enough saved words (or none fits the type).
export function buildQuiz({ saved, glossary, type = MIXED, random = Math.random }) {
  const words = quizWords(saved);
  if (words.length < MIN_WORDS) return [];
  return shuffle(words, random)
    .map((term) => {
      const types = (type === MIXED ? Object.keys(QUESTION_TYPES) : [type]).filter((id) => QUESTION_TYPES[id].eligible(term));
      if (!types.length) return null;
      return makeQuestion(term, types[Math.floor(random() * types.length)], words, glossary, random);
    })
    .filter(Boolean)
    .slice(0, MAX_QUESTIONS);
}

// The same questions again, with the options in a new order.
export function retryQuestions(questions, random = Math.random) {
  return shuffle(questions, random).map((q) => ({ ...q, options: shuffle(q.options, random) }));
}
