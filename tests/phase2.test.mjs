import test from 'node:test';
import assert from 'node:assert/strict';
import { TERMS, DEFAULT_SAVED_IDS } from '../frontend/js/data/terms.js';
import { LESSONS, findTopic } from '../frontend/js/data/lessons.js';
import { normalize, compact } from '../frontend/js/utils/text.js';
import { matchByKeyword } from '../frontend/js/services/searchService.js';
import { matchByDescription } from '../frontend/js/services/descriptionSearch.js';
import { buildQuiz, retryQuestions, quizWords, QUESTION_TYPES } from '../frontend/js/services/quizService.js';

const unaccent = value => normalize(value);
const ids = terms => terms.map(t => t.id);
const term = id => TERMS.find(t => t.id === id);
const top = (query, expected) => assert.equal(matchByDescription(TERMS, query)[0]?.id, expected, query);

test('Task 1/13: glossary is complete, unique and classified under existing subjects/topics', () => {
  assert.equal(TERMS.length, 64);
  assert.equal(new Set(ids(TERMS)).size, TERMS.length);
  assert.equal(new Set(TERMS.map(t => t.kanji)).size, TERMS.length);
  for (const t of TERMS) {
    for (const key of ['kanji', 'reading', 'romaji', 'en', 'vi', 'shortDesc', 'plainJp', 'viDesc']) {
      assert.equal(typeof t[key], 'string', `${t.id}.${key}`);
      assert.ok(t[key].trim(), `${t.id}.${key}`);
      assert.ok(!t[key].includes('\uFFFD'), `${t.id}.${key} encoding`);
    }
    assert.match(t.reading, /^[ぁ-ゖー]+$/, t.id);
    assert.match(t.romaji, /^[a-z -]+$/, t.id);
    assert.ok(t.daily?.jp && t.daily?.vi && t.keywords?.length, t.id);
    assert.ok(findTopic(t.lesson, t.topic), t.id);
  }
  for (const l of LESSONS) for (const topic of l.topics) {
    assert.ok(TERMS.some(t => t.lesson === l.id && t.topic === topic.id), `${l.id}/${topic.id}`);
  }
  for (const id of DEFAULT_SAVED_IDS) assert.ok(term(id));
});

test('Task 1: every headword, reading, romaji, translation and alias is searchable', () => {
  for (const t of TERMS) for (const q of [t.kanji, t.reading, t.romaji, t.vi, unaccent(t.vi), ...(t.aliases ?? [])]) {
    assert.ok(ids(matchByKeyword(TERMS, q)).includes(t.id), `${t.id}: ${q}`);
  }
});

test('Task 1: Japanese widths, kana, dakuten, punctuation and romanisation', () => {
  for (const q of ['がめん せんい ず', 'ガメンセンイズ', 'ｶﾞﾒﾝｾﾝｲｽﾞ', 'GAMEN-SENI-ZU']) {
    assert.equal(matchByKeyword(TERMS, q)[0]?.id, 'term-01', q);
  }
  for (const q of ['シュキー', 'shu-kii', 'syuki', 'しゅきー', 'khoá chính', 'khóa chính', 'khoa chinh']) {
    assert.equal(matchByKeyword(TERMS, q)[0]?.id, 'term-05', q);
  }
  for (const q of ['サーバ', 'サーバー', 'さーば', 'saabaa', 'saba']) {
    assert.ok(ids(matchByKeyword(TERMS, q)).includes('term-50'), q);
  }
  for (const q of ['リグレッションテスト', 'りぐれっしょんてすと', 'riguresshon tesuto']) {
    assert.equal(matchByKeyword(TERMS, q)[0]?.id, 'term-57', q);
  }
  assert.notEqual(compact('か'), compact('が'));
  assert.notEqual(compact('は'), compact('ば'));
  assert.equal(matchByKeyword(TERMS, 'mảng')[0]?.id, 'term-32');
  assert.ok(!ids(matchByKeyword(TERMS, 'mạng')).includes('term-32'));
});

test('Task 1: blank, whitespace, punctuation, unknown and reordered keywords', () => {
  for (const q of ['', '  ', null, undefined]) assert.equal(matchByKeyword(TERMS, q).length, 64);
  for (const q of ['?!', '<>', 'zzzz qqqq']) assert.deepEqual(matchByKeyword(TERMS, q), []);
  assert.ok(ids(matchByKeyword(TERMS, 'chính khóa')).includes('term-05'));
  assert.deepEqual(matchByKeyword([], 'しゅきー'), []);
});

const descriptions = [
  ['hàm tự gọi lại chính nó', 'term-36'], ['ham tu goi lai chinh no', 'term-36'],
  ['hàm gọi chính mình', 'term-36'], ['ham tu goi lai chihn no', 'term-36'],
  ['ham tu goi laii chinh no', 'term-36'], ['chia truy cập cho nhiều máy chủ', 'term-24'],
  ['chia tai cho nhieu server', 'term-24'], ['ngăn tin tặc vào hệ thống', 'term-48'],
  ['chan hacker xam nhap', 'term-48'], ['lấy cái bỏ vào cuối cùng trước', 'term-33'],
  ['vào trước ra trước', 'term-34'], ['mượn ổ cứng làm ram', 'term-39'],
  ['lưu tạm dữ liệu hay dùng', 'term-40'], ['test từng hàm', 'term-28'],
  ['kiem tra tung ham rieng le', 'term-28'], ['xếp từ nhỏ đến lớn', 'term-58'],
  ['các máy chờ nhau mãi không chạy tiếp', 'term-42'],
  ['mã không trùng để phân biệt từng bản ghi', 'term-05'], ['khoa chinh', 'term-05'],
  ['tuwong luwar', 'term-48'], ['mã hóa', 'term-44'], ['mảng', 'term-32'],
  ['sau khi sửa chạy lại test cũ', 'term-57'], ['chốt thay đổi lưu chính thức', 'term-51'],
  ['hủy thay đổi khi lỗi', 'term-52'], ['cặp khóa công khai và bí mật', 'term-62'],
  ['dùng khóa để khôi phục dữ liệu đã mã hóa', 'term-45'],
  ['xác định hệ thống cần làm gì', 'term-09'], ['bản làm thử giao diện', 'term-53'],
  ['ghi chép cuộc họp đã quyết định gì', 'term-55'], ['lớp con dùng lại lớp cha', 'term-31']
];
test('Task 13: synonyms, paraphrases, accents, unaccented Vietnamese and simple typos rank correctly', () => {
  for (const [q, expected] of descriptions) top(q, expected);
});

test('Task 13: exact descriptions and short definitions rank their own term first', () => {
  for (const t of TERMS) for (const q of [t.viDesc, unaccent(t.viDesc), t.shortDesc]) top(q, t.id);
});

test('Task 13: empty, filler-only, unrelated and long input is safe', () => {
  for (const q of ['', ' ', null, undefined, '?!', 'zzzz qqqq', 'mua bánh mì ở tiệm', 'của một các những để']) {
    assert.equal(matchByDescription(TERMS, q).length, 0, String(q));
  }
  assert.equal(matchByDescription([], 'hàm tự gọi lại').length, 0);
  assert.ok(matchByDescription(TERMS, 'hàm tự gọi lại '.repeat(10000)).length <= 8);
  assert.ok(!ids(matchByDescription(TERMS, 'mạng')).includes('term-32'));
  assert.ok(!matchByDescription(TERMS, 'mảng').approximate);
});

test('Task 11: all exercise types have distinct options, a single answer and saved prompts', () => {
  for (const type of ['mixed', ...Object.keys(QUESTION_TYPES)]) {
    for (let seed = 1; seed <= 20; seed++) {
      let n = seed;
      const random = () => ((n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32);
      const saved = TERMS.slice(0, 12);
      const questions = buildQuiz({ saved, glossary: TERMS, type, random });
      assert.equal(questions.length, 10, type);
      assert.equal(new Set(questions.map(q => q.termId)).size, questions.length);
      for (const q of questions) {
        assert.ok(saved.some(t => t.id === q.termId));
        assert.equal(q.options.length, 4);
        assert.equal(new Set(q.options.map(o => o.label)).size, 4);
        assert.equal(q.options.filter(o => o.id === q.termId).length, 1);
        const t = term(q.termId), definition = QUESTION_TYPES[q.type];
        assert.ok(definition.eligible(t));
        assert.ok(definition.prompt(t));
        assert.equal(q.options.find(o => o.id === q.termId).label, definition.answer(t));
        if (type !== 'mixed') assert.equal(q.type, type);
      }
    }
  }
});

test('Task 11: insufficient words, quick notes, katakana reading and retries', () => {
  for (let count = 0; count < 4; count++) assert.deepEqual(buildQuiz({ saved: TERMS.slice(0, count), glossary: TERMS }), []);
  const note = { id: 'note', kanji: 'memo', vi: 'Từ ghi nhanh', isNote: true };
  assert.equal(quizWords([...TERMS.slice(0, 3), note]).length, 3);
  assert.deepEqual(buildQuiz({ saved: [...TERMS.slice(0, 3), note], glossary: TERMS }), []);
  const kanaOnly = TERMS.filter(t => !/\p{Script=Han}/u.test(t.kanji)).slice(0, 4);
  assert.deepEqual(buildQuiz({ saved: kanaOnly, glossary: TERMS, type: 'reading' }), []);
  const quiz = buildQuiz({ saved: TERMS, glossary: TERMS });
  const before = JSON.stringify(quiz);
  const retry = retryQuestions([quiz[1], quiz[3]]);
  assert.deepEqual(retry.map(q => q.termId).sort(), [quiz[1].termId, quiz[3].termId].sort());
  assert.equal(JSON.stringify(quiz), before, 'retry must not mutate the original');
});

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
  clear() { this.values.clear(); }
}
let imports = 0;
const listeners = [];
globalThis.localStorage = new MemoryStorage();
globalThis.addEventListener = (event, listener) => { if (event === 'storage') listeners.push(listener); };
const fresh = () => import(`../frontend/js/services/termService.js?test=${++imports}`);

test('Task 1/13: subject and topic filters combine with both search modes', async () => {
  const service = await fresh();
  for (const l of LESSONS) for (const topic of l.topics) {
    const filtered = service.searchTerms({ lesson: l.id, topic: topic.id });
    assert.ok(filtered.length);
    assert.ok(filtered.every(t => t.lesson === l.id && t.topic === topic.id));
  }
  assert.deepEqual(service.searchTerms({ query: 'しゅきー', lesson: 'swe' }), []);
  assert.equal(service.searchTerms({ query: 'しゅきー', lesson: 'dbnet', topic: 'db-design' })[0]?.id, 'term-05');
  assert.equal(service.searchTerms({ query: 'hàm gọi chính mình', lesson: 'algo', topic: 'algorithm', mode: 'description' })[0]?.id, 'term-36');
  assert.equal(service.searchTerms({ query: 'hàm gọi chính mình', lesson: 'sec', mode: 'description' }).length, 0);
});

test('Task 11: save, reload, remove, reload, undo, empty persistence and storage events', async () => {
  localStorage.clear();
  let service = await fresh();
  assert.deepEqual(ids(service.getSavedTerms()).reverse(), DEFAULT_SAVED_IDS);
  assert.equal(service.toggleSaved('term-36'), true);
  assert.equal(service.getSavedTerms()[0].id, 'term-36');
  service = await fresh();
  assert.ok(service.isSaved('term-36'));
  const snapshot = service.snapshotSaved();
  assert.equal(service.toggleSaved('term-36'), false);
  service = await fresh();
  assert.equal(service.isSaved('term-36'), false);
  service.toggleSaved('term-37');
  service.restoreSaved('term-36', snapshot);
  assert.equal(service.getSavedTerms()[0].id, 'term-37');
  assert.ok(service.isSaved('term-36'));
  assert.equal(service.toggleSaved('missing'), false);
  for (const t of service.getSavedTerms()) service.toggleSaved(t.id);
  service = await fresh();
  assert.equal(service.getSavedCount(), 0, 'empty list must survive reload without demo defaults');
  localStorage.setItem('karaage:saved-ids', JSON.stringify(['term-32']));
  listeners.at(-1)({ key: 'karaage:saved-ids', storageArea: localStorage });
  assert.deepEqual(ids(service.getSavedTerms()), ['term-32']);
  localStorage.removeItem('karaage:saved-ids');
  listeners.at(-1)({ key: 'karaage:saved-ids', storageArea: localStorage });
  assert.deepEqual(ids(service.getSavedTerms()).reverse(), DEFAULT_SAVED_IDS);
});

test('Task 11: malformed storage and quick notes do not break saved/search flows', async () => {
  localStorage.clear();
  localStorage.setItem('karaage:saved-ids', '{broken');
  localStorage.setItem('karaage:notes', '{}');
  let service = await fresh();
  assert.equal(service.getSavedCount(), DEFAULT_SAVED_IDS.length);
  localStorage.setItem('karaage:saved-ids', JSON.stringify([null, 'missing', 'term-32', 'term-32']));
  localStorage.setItem('karaage:notes', JSON.stringify([null, { id: 'broken' }, 'bad']));
  service = await fresh();
  assert.deepEqual(ids(service.getSavedTerms()), ['term-32']);
  assert.equal(service.searchTerms().length, 64);
  assert.equal(service.addNote('  '), null);
  const note = service.addNote('<script>hello</script>');
  assert.ok(note.isNote && service.isSaved(note.id));
  assert.equal(quizWords([note]).length, 0);
  service = await fresh();
  assert.equal(service.getTerm(note.id).kanji, '<script>hello</script>');
});

test('Task 1/13: local search latency on the real 64-term dataset', () => {
  const times = { keyword: [], description: [] };
  for (let i = 0; i < 100; i++) {
    let start = performance.now();
    matchByKeyword(TERMS, ['しゅきー', 'khoa chinh', 'mảng', 'zzzz'][i % 4]);
    times.keyword.push(performance.now() - start);
    start = performance.now();
    matchByDescription(TERMS, descriptions[i % descriptions.length][0]);
    times.description.push(performance.now() - start);
  }
  for (const [mode, values] of Object.entries(times)) {
    values.sort((a, b) => a - b);
    const p95 = values[94];
    console.log(`${mode}: p95=${p95.toFixed(2)}ms, max=${values.at(-1).toFixed(2)}ms (100 searches, 64 terms)`);
    assert.ok(p95 < 100, `${mode} p95 must be below 100ms on this local run`);
  }
});
