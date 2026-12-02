// S01 Trang chủ — main features: S02, S03, S06, S04; secondary: S07, S08
// Shortcuts: subjects → S02, recently saved words → S08

import * as termService from '../services/termService.js';
import { state } from '../core/state.js';
import { navigate } from '../core/router.js';
import { ALL_LESSONS, ALL_TOPICS, LESSONS } from '../data/lessons.js';
import { getPhraseCount } from '../services/phraseService.js';
import { esc, collectRefs } from '../utils/dom.js';
import { icons } from '../ui/icons.js';

let refs = {};

const RECENT_LIMIT = 5;

const choice = ({ to, mark, title, desc }) => `
    <button type="button" class="choice" data-nav="${to}">
      <span class="choice-mark" lang="ja" aria-hidden="true">${mark}</span>
      <span class="choice-body">
        <span class="choice-title">${title}</span>
        <span class="choice-desc">${desc}</span>
      </span>
    </button>`;

const template = () => `
  <div class="home-hero">
    <div class="home-intro">
      <header class="home-head">
        <p class="eyebrow">Tiếng Nhật cho người học IT</p>
        <h1 class="screen-title" tabindex="-1">Hiểu thuật ngữ.<br /><span>Tự tin diễn đạt.</span></h1>
        <p class="lead">Từ bài giảng đến cuộc trò chuyện — tra cứu, ghi nhớ và dùng tiếng Nhật theo cách của bạn.</p>
      </header>
      <form class="home-search" data-ref="searchForm" role="search" aria-label="Tra cứu nhanh">
        <label class="sr-only" for="home-search">Từ tiếng Nhật, cách đọc hoặc nghĩa tiếng Việt</label>
        ${icons.search}
        <input id="home-search" type="search" data-ref="search" placeholder="Tìm thuật ngữ IT…" autocomplete="off" />
        <button type="submit" class="btn btn-primary">Tra cứu</button>
      </form>
      <div class="home-examples">
        <span>Thử tìm</span>
        <button type="button" data-query="データベース" lang="ja">データベース</button>
        <button type="button" data-query="khóa chính">khóa chính</button>
        <button type="button" data-query="đệ quy">đệ quy</button>
      </div>
      <p class="home-library" data-ref="libraryMeta"></p>
    </div>
    <aside class="word-preview" aria-label="Khám phá thuật ngữ" data-ref="featured"></aside>
  </div>

  <div class="home-section-head">
    <h2>Góc học tập của bạn</h2>
    <span class="muted" data-ref="reviewMeta"></span>
  </div>
  <div class="choices">
    ${choice({ to: 'S03', mark: '復', title: 'Ôn tập từ đã lưu', desc: 'Ghi nhớ từng từ qua flashcard.' })}
    ${choice({ to: 'S06', mark: '文', title: 'Mẫu câu giao tiếp', desc: 'Tìm câu phù hợp cho buổi học.' })}
    ${choice({ to: 'S04', mark: '話', title: 'Gợi ý diễn đạt', desc: 'Biến ý muốn nói thành tiếng Nhật.' })}
  </div>

  <div class="home-panels">
    <section class="home-panel">
      <div class="home-section-head"><h2>Khám phá theo môn học</h2></div>
      <div class="subject-grid" data-ref="subjects"></div>
    </section>
    <section class="home-panel">
      <div class="home-section-head"><h2>Từ lưu gần đây</h2><button type="button" class="text-button" data-nav="S03">Xem tất cả</button></div>
      <ul class="recent-list" data-ref="recent"></ul>
    </section>
  </div>

  <div class="list-footer">
    <button type="button" class="btn btn-outline" data-nav="S07">${icons.plus}<span>Thêm từ cá nhân</span></button>
  </div>
`;

function renderSubjects() {
  const terms = termService.searchTerms();
  refs.subjects.innerHTML = LESSONS.map((lesson) => `
    <button type="button" class="subject" data-lesson="${esc(lesson.id)}">
      <span class="subject-name">${esc(lesson.label)}</span>
      <span class="subject-count">${terms.filter((t) => t.lesson === lesson.id).length} từ</span>
    </button>`).join('');
}

function renderRecent() {
  const recent = termService.getSavedTerms().slice(0, RECENT_LIMIT);
  refs.recent.innerHTML = recent.length
    ? recent.map((term) => `
        <li>
          <button type="button" class="recent" data-term="${esc(term.id)}">
            <span class="recent-word" lang="ja">${esc(term.kanji)}</span>
            <span class="recent-meaning">${esc(term.vi)}</span>
          </button>
        </li>`).join('')
    : '<li class="home-empty"><p>Cuốn sổ từ vựng đang chờ bạn.</p><p class="muted">Bấm Lưu cạnh một thuật ngữ để ôn lại tại đây.</p><button type="button" class="text-button" data-nav="S02">Khám phá thuật ngữ</button></li>';
}

function search(query) {
  Object.assign(state.lookup, { mode: 'keyword', query: query.trim(), lesson: ALL_LESSONS, topic: ALL_TOPICS });
  navigate('S02');
}

function renderFeatured() {
  const term = termService.getTerm('term-05');
  if (!term) { refs.featured.hidden = true; return; }
  refs.featured.innerHTML = `
    <div class="word-preview-top"><span>Khám phá một thuật ngữ</span><span class="word-preview-symbol" lang="ja" aria-hidden="true">語</span></div>
    <p class="word-preview-word" lang="ja">${esc(term.kanji)}</p>
    <p class="word-preview-reading" lang="ja">${esc(term.reading)}</p>
    <p class="word-preview-meaning">${esc(term.vi)}</p>
    <p class="word-preview-desc">${esc(term.shortDesc)}</p>
    <button type="button" class="text-button" data-term="${esc(term.id)}">Khám phá từ này</button>`;
}

function onClick(event) {
  const example = event.target.closest('[data-query]');
  if (example) { search(example.dataset.query); return; }
  const subject = event.target.closest('[data-lesson]');
  if (subject) {
    Object.assign(state.lookup, { mode: 'keyword', query: '', lesson: subject.dataset.lesson || ALL_LESSONS, topic: ALL_TOPICS });
    navigate('S02');
    return;
  }
  const word = event.target.closest('[data-term]');
  if (word) {
    state.detail = { id: word.dataset.term, from: 'S01' };
    navigate('S08');
  }
}

export default {
  id: 'S01',

  mount(root) {
    root.innerHTML = template();
    refs = collectRefs(root);
    root.addEventListener('click', onClick);
    refs.searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      search(refs.search.value);
    });
  },

  onEnter() {
    renderSubjects();
    renderRecent();
    renderFeatured();
    refs.libraryMeta.textContent = `${termService.getTermCount()} thuật ngữ · ${LESSONS.length} môn học · ${getPhraseCount()} mẫu câu giao tiếp`;
    refs.reviewMeta.textContent = `${termService.getSavedCount()} từ trong sổ tay`;
  }
};
