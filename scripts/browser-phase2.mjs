// Run the three Phase 2 flows in installed Chrome, without npm dependencies.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, extname, join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../frontend/', import.meta.url));
const server = createServer(async (req, res) => {
  try {
    const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/\/$/, '/index.html'));
    if (!path.startsWith(root)) throw new Error('Invalid path');
    const data = await readFile(path);
    res.setHeader('Content-Type', ({ '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml' })[extname(path)] || 'application/octet-stream');
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const profile = await mkdtemp(join(tmpdir(), 'kotoba-phase2-'));
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-pipe', `--user-data-dir=${profile}`, 'about:blank'
], { stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'], windowsHide: true });
let id = 0, buffer = '';
const pending = new Map(), errors = [];
let chromeLog = '';
chrome.stderr.on('data', chunk => { chromeLog += chunk; });
chrome.on('exit', code => { for (const p of pending.values()) p.reject(new Error(`Chrome exited ${code}: ${chromeLog}`)); });
chrome.on('error', e => { for (const p of pending.values()) p.reject(e); });
chrome.stdio[4].on('data', chunk => {
  buffer += chunk.toString();
  let end;
  while ((end = buffer.indexOf('\0')) !== -1) {
    const raw = buffer.slice(0, end); buffer = buffer.slice(end + 1);
    if (!raw) continue;
    const message = JSON.parse(raw);
    if (message.id) {
      const p = pending.get(message.id);
      if (p) { pending.delete(message.id); message.error ? p.reject(new Error(JSON.stringify(message.error))) : p.resolve(message.result); }
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error' && !/fonts.googleapis|fonts.gstatic|favicon/.test(message.params.entry.url || message.params.entry.text)) errors.push(message.params.entry);
  }
});
function cdp(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const request = ++id;
    const timeout = setTimeout(() => { pending.delete(request); reject(new Error('CDP timeout: ' + method)); }, 15000);
    pending.set(request, { resolve: r => { clearTimeout(timeout); resolve(r); }, reject: e => { clearTimeout(timeout); reject(e); } });
    chrome.stdio[3].write(JSON.stringify({ id: request, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
  });
}
let session;
async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, replMode: true }, session);
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function waitFor(expression) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (await evaluate(expression)) return;
    await new Promise(done => setTimeout(done, 50));
  }
  throw new Error('Timed out waiting for: ' + expression);
}
const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
const text = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).textContent`);
const input = (selector, value) => evaluate(`{const el=document.querySelector(${JSON.stringify(selector)}); el.value=${JSON.stringify(value)}; el.dispatchEvent(new Event('input',{bubbles:true}));}`);
const screen = id => `[data-screen="${id}"]`;
let checks = 0;
function check(label, actual, expected = true) { assert.deepEqual(actual, expected, label); checks++; console.log('PASS', label); }
async function reload() {
  await cdp('Page.reload', {}, session);
  await waitFor(`document.querySelector('[data-screen="S01"]:not([hidden])') !== null`);
}
try {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  ({ sessionId: session } = await cdp('Target.attachToTarget', { targetId, flatten: true }));
  await cdp('Runtime.enable', {}, session);
  await cdp('Log.enable', {}, session);
  await cdp('Page.enable', {}, session);
  await cdp('Page.navigate', { url: `http://127.0.0.1:${server.address().port}` }, session);
  await waitFor(`document.querySelector('[data-screen="S01"]:not([hidden])') !== null`);
  await evaluate('localStorage.clear()'); await reload();
  await click('.app-nav [data-nav="S02"]');
  check('64 terms render in lookup', await evaluate(`document.querySelectorAll('${screen('S02')} .term').length`), 64);
  for (const q of ['主キー', 'しゅきー', 'シュキー', 'shu-kii', 'khóa chính', 'khoa chinh']) {
    await input('#term-search', q);
    check('Keyword: ' + q, (await text(`${screen('S02')} .term-list`)).includes('主キー'));
  }
  await click(`${screen('S02')} [data-lesson="swe"]`);
  check('Combined filter excludes wrong subject', await evaluate(`document.querySelectorAll('${screen('S02')} .term').length`), 0);
  await click(`${screen('S02')} [data-action="clear-filters"]`);
  check('Clear filters restores search', (await text(`${screen('S02')} .term-list`)).includes('主キー'));
  await click(`${screen('S02')} [data-lesson="dbnet"]`);
  await click(`${screen('S02')} [data-topic="network"]`);
  check('Topic filter excludes wrong topic', await evaluate(`document.querySelectorAll('${screen('S02')} .term').length`), 0);
  await click(`${screen('S02')} [data-action="clear-filters"]`);
  await input('#term-search', 'zzzz qqqq');
  check('No results message', (await text(`${screen('S02')} .empty`)).includes('Không tìm thấy'));
  await input('#term-search', '  ');
  check('Empty keyword restores all', await evaluate(`document.querySelectorAll('${screen('S02')} .term').length`), 64);
  await click(`${screen('S02')} [data-mode="description"]`);
  check('Empty description hint', (await text(`${screen('S02')} .empty`)).includes('Mô tả'));
  for (const q of ['hàm gọi chính mình', 'ham tu goi lai chinh no', 'ham tu goi lai chihn no']) {
    await input('#term-search', q);
    check('Description: ' + q, await evaluate(`document.querySelector('${screen('S02')} .term-link').dataset.id`), 'term-36');
  }
  for (const [q, expected] of [['chan hacker xam nhap','term-48'], ['dùng khóa để khôi phục dữ liệu đã mã hóa','term-45']]) {
    await input('#term-search', q);
    check('Description regression: ' + q, await evaluate(`document.querySelector('${screen('S02')} .term-link').dataset.id`), expected);
  }
  await input('#term-search', 'hàm gọi chính mình');
  await click(`${screen('S02')} [data-lesson="algo"]`);
  await click(`${screen('S02')} [data-topic="algorithm"]`);
  check('Description combines with subject and topic', await evaluate(`document.querySelector('${screen('S02')} .term-link').dataset.id`), 'term-36');
  await click(`${screen('S02')} [data-action="open"]`);
  check('Simple Japanese and everyday example visible', (await text(`${screen('S08')} [data-ref="content"]`)).includes('Ví dụ gần gũi'));
  await click(`${screen('S08')} [data-ref="back"]`);

  // Start with an explicitly empty saved list; reload must not seed it again.
  await evaluate(`localStorage.setItem('karaage:saved-ids','[]')`); await reload();
  await click('.app-nav [data-nav="S03"]');
  check('Empty review hint', (await text(`${screen('S03')} .empty`)).includes('Chưa có từ'));
  await click('.app-nav [data-nav="S02"]');
  await input('#term-search', '主キー');
  await click(`${screen('S02')} [data-action="toggle-save"]`);
  check('Save reflects pressed state', await evaluate(`document.querySelector('${screen('S02')} [data-action="toggle-save"]').getAttribute('aria-pressed')`), 'true');
  await reload(); await click('.app-nav [data-nav="S03"]');
  check('Saved word persists after reload', (await text(`${screen('S03')} .review-list`)).includes('主キー'));
  await input('#saved-search', 'khoa chinh');
  check('Search within saved list', (await text(`${screen('S03')} .review-list`)).includes('主キー'));
  await input('#saved-search', 'zzzz qqqq');
  check('Empty saved search hint', (await text(`${screen('S03')} .empty`)).includes('Không có từ đã lưu nào khớp'));
  await click(`${screen('S03')} [data-action="clear-search"]`);
  await click(`${screen('S03')} [data-ref="hideToggle"]`);
  check('Hide saved meanings', await evaluate(`getComputedStyle(document.querySelector('${screen('S03')} .review-meaning')).display`), 'none');
  await click(`${screen('S03')} [data-action="reveal"]`);
  check('Reveal a saved meaning', await evaluate(`getComputedStyle(document.querySelector('${screen('S03')} .review-meaning')).display !== 'none'`));
  await click(`${screen('S03')} [data-view="quiz"]`);
  check('Insufficient saved words hint', (await text(`${screen('S03')} [data-ref="quiz"]`)).includes('Cần ít nhất 4'));
  await click(`${screen('S03')} [data-view="cards"]`);
  check('Flashcard question', (await text(`${screen('S03')} .flash-card`)).includes('主キー'));
  await click(`${screen('S03')} [data-action="flip"]`);
  check('Flashcard answer', (await text(`${screen('S03')} .flash-card`)).includes('Khóa chính'));
  await click(`${screen('S03')} [data-action="reverse"]`);
  check('Reverse flashcard front', (await text(`${screen('S03')} .flash-word`)), 'Khóa chính');
  await click(`${screen('S03')} [data-action="remove"]`);
  check('Remove last saved word', (await text(`${screen('S03')} .empty`)).includes('Chưa có từ'));
  await click('#toast .toast-action');
  check('Undo removal restores flashcard', (await text(`${screen('S03')} .flash-card`)).includes('Khóa chính'));
  await click(`${screen('S03')} [data-action="remove"]`);
  await reload(); await click('.app-nav [data-nav="S03"]');
  check('Removal persists after reload', (await text(`${screen('S03')} .empty`)).includes('Chưa có từ'));

  await evaluate(`localStorage.setItem('karaage:saved-ids',JSON.stringify(['term-05','term-32','term-36','term-37']))`);
  await reload(); await click('.app-nav [data-nav="S03"]');
  await click(`${screen('S03')} [data-view="cards"]`);
  await click(`${screen('S03')} [data-action="flip"]`);
  await click(`${screen('S03')} [data-action="next"]`);
  check('Next card resets flip', await evaluate(`document.querySelector('${screen('S03')} .flash-card').getAttribute('aria-pressed')`), 'false');
  await click(`${screen('S03')} [data-action="shuffle"]`);
  check('Shuffle keeps all saved cards', (await text(`${screen('S03')} .flash-progress`)).includes('/ 4'));
  await click(`${screen('S03')} [data-action="unshuffle"]`);
  await click(`${screen('S03')} [data-action="prev"]`);
  check('Previous disabled at first flashcard', await evaluate(`document.querySelector('${screen('S03')} [data-action="prev"]').disabled`));
  for (let i = 0; i < 3; i++) await click(`${screen('S03')} [data-action="next"]`);
  check('Next disabled at last flashcard', await evaluate(`document.querySelector('${screen('S03')} [data-action="next"]').disabled`));
  await click(`${screen('S03')} [data-action="restart"]`);
  check('Restart flashcards', (await text(`${screen('S03')} .flash-progress`)), 'Thẻ 1 / 4');
  for (const type of ['meaning', 'term', 'reading', 'explain', 'mixed']) {
    await click(`${screen('S03')} [data-view="quiz"]`);
    await click(`${screen('S03')} [data-quiz-type="${type}"]`);
    await click(`${screen('S03')} [data-action="quiz-start"]`);
    check('Quiz starts: ' + type, await evaluate(`document.querySelectorAll('${screen('S03')} .quiz-option').length`), 4);
    for (let i = 0; i < 4; i++) {
      const answer = await evaluate(`(await import('/js/core/state.js')).state.review.quiz.questions[${i}].termId`);
      const option = i === 0 ? `${screen('S03')} [data-option]:not([data-option="${answer}"])` : `${screen('S03')} [data-option="${answer}"]`;
      await click(option);
      check(`Feedback ${type}/${i + 1}`, (await text(`${screen('S03')} .quiz-feedback`)).includes(i === 0 ? 'Chưa đúng' : 'Chính xác'));
      await click(`${screen('S03')} [data-option="${answer}"]`);
      if (i === 0) check('First answer cannot be changed: ' + type, (await text(`${screen('S03')} .quiz-feedback`)).includes('Chưa đúng'));
      await click(`${screen('S03')} [data-action="quiz-next"]`);
    }
    check('Quiz score: ' + type, (await text(`${screen('S03')} .quiz-score`)), 'Đúng 3 / 4 câu');
    await click(`${screen('S03')} [data-action="quiz-retry"]`);
    check('Retry only wrong question: ' + type, (await text(`${screen('S03')} .flash-progress`)), 'Câu 1 / 1');
    const answer = await evaluate(`(await import('/js/core/state.js')).state.review.quiz.questions[0].termId`);
    await click(`${screen('S03')} [data-option="${answer}"]`);
    await click(`${screen('S03')} [data-action="quiz-next"]`);
    check('Retry score: ' + type, (await text(`${screen('S03')} .quiz-score`)), 'Đúng 1 / 1 câu');
    await click(`${screen('S03')} [data-action="quiz-quit"]`);
  }
  await evaluate(`localStorage.setItem('karaage:saved-ids',JSON.stringify(['term-33','term-40','term-50','term-64']))`);
  await reload(); await click('.app-nav [data-nav="S03"]');
  await click(`${screen('S03')} [data-view="quiz"]`);
  await click(`${screen('S03')} [data-quiz-type="reading"]`);
  check('No eligible kanji words shows explanation', (await text(`${screen('S03')} [data-ref="quiz"]`)).includes('không có từ nào dùng được'));
  check('Start disabled for unavailable reading type', await evaluate(`document.querySelector('${screen('S03')} [data-action="quiz-start"]').disabled`));

  // Two real pages share localStorage: updates must refresh the visible screen.
  const secondTarget = await cdp('Target.createTarget', { url: `http://127.0.0.1:${server.address().port}` });
  const second = await cdp('Target.attachToTarget', { targetId: secondTarget.targetId, flatten: true });
  const secondDeadline = Date.now() + 10000;
  while (true) {
    const ready = await cdp('Runtime.evaluate', { expression: `document.querySelector('.app-nav') !== null`, returnByValue: true }, second.sessionId);
    if (ready.result?.value) break;
    assert.ok(Date.now() < secondDeadline, 'Second page must finish loading');
    await new Promise(done => setTimeout(done, 50));
  }
  await cdp('Runtime.evaluate', { expression: `localStorage.setItem('karaage:saved-ids','[]')` }, second.sessionId);
  await waitFor(`document.querySelector('[data-screen="S03"] .empty')?.textContent.includes('Chưa có từ')`);
  check('Other tab updates review without reload', true);
  await cdp('Runtime.evaluate', { expression: 'localStorage.clear()' }, second.sessionId);
  await waitFor(`document.querySelector('[data-screen="S03"] [data-ref="summary"]').textContent === '4 từ đã lưu'`);
  check('Other tab clear restores same state as reload', true);
  await cdp('Target.closeTarget', { targetId: secondTarget.targetId });

  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, session);
  await click('.app-nav [data-nav="S02"]');
  await click(`${screen('S02')} [data-mode="description"]`);
  await input('#term-search', 'chia truy cập cho nhiều máy chủ');
  check('Mobile filter panel is collapsible', await evaluate(`document.querySelector('${screen('S02')} [data-ref="filterPanel"]').open`), false);
  check('Mobile search result', await evaluate(`document.querySelector('${screen('S02')} .term-link').dataset.id`), 'term-24');
  check('Mobile has no horizontal overflow', await evaluate('document.documentElement.scrollWidth <= window.innerWidth'));
  const renderTimes = await evaluate(`(() => {
    const el = document.querySelector('#term-search'), times = [];
    for (let i=0; i<40; i++) { const start=performance.now(); el.value=i%2?'hàm tự gọi lại chính nó':'chia truy cập cho nhiều máy chủ'; el.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('[data-screen="S02"] .term-list').getBoundingClientRect(); times.push(performance.now()-start); }
    times.sort((a,b)=>a-b); return {p95:times[37], max:times.at(-1)};
  })()`);
  check('Description input plus DOM/layout p95 below 100ms', renderTimes.p95 < 100);
  console.log('Browser description input + DOM/layout timings:', JSON.stringify(renderTimes));
  check('No browser runtime errors', errors, []);
  console.log(`Browser checks passed: ${checks}`);
} finally {
  if (chrome.exitCode === null && chrome.signalCode === null) {
    const exited = new Promise(done => chrome.once('exit', done));
    chrome.kill();
    await exited;
  }
  server.close();
  assert.equal(dirname(resolve(profile)), resolve(tmpdir()));
  assert.ok(basename(profile).startsWith('kotoba-phase2-'));
  await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(() => {});
}
