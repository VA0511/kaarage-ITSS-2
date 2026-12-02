// S02 Tra cứu — transitions: Trang chủ → S01, Xem từ đã lưu → S03,
// Xem chi tiết → S08, Thêm từ cá nhân → S07

import { state } from '../core/state.js';
import { navigate } from '../core/router.js';
import { ALL_LESSONS, ALL_TOPICS, LESSON_FILTERS, findLesson } from '../data/lessons.js';
import * as termService from '../services/termService.js';
import { esc, collectRefs } from '../utils/dom.js';
import { icons } from '../ui/icons.js';
import { showToast } from '../ui/toast.js';
import { readingLine, categoryLabel, saveButton, handleSaveClick } from '../ui/termParts.js';

let refs = {};

const MODES = {
  keyword: { label: 'Theo từ khoá', placeholder: 'Kanji, cách đọc, nghĩa' },
  description: { label: 'Theo mô tả (thử nghiệm)', placeholder: 'Mô tả điều bạn nhớ' }
};

const template = () => `
  <nav class="screen-nav" aria-label="Điều hướng">
    <button type="button" class="btn btn-ghost" data-nav="S01">${icons.home}<span>Trang chủ</span></button>
    <button type="button" class="btn btn-outline" data-nav="S03">
      ${icons.bookmark}<span>Xem từ đã lưu</span><span class="count" data-ref="savedCount"></span>
    </button>
  </nav>

  <header class="screen-head">
    <p class="eyebrow">Từ điển IT</p>
    <h1 class="screen-title" tabindex="-1">Tra cứu</h1>
    <p class="lead">Tìm đúng từ, hiểu đúng ngữ cảnh.</p>
  </header>

  <div class="lookup-search-bar">
  <div class="segmented" data-ref="modes" role="group" aria-label="Cách tìm kiếm"></div>

  <div class="search">
    ${icons.search}
    <label class="sr-only" for="term-search">Tìm thuật ngữ</label>
    <input id="term-search" class="input search-input" type="search" data-ref="search"
      autocomplete="off" />
  </div>

  </div>

  <div class="lookup-layout">
  <details class="lookup-side" data-ref="filterPanel" open>
    <summary class="filter-summary">Lọc kết quả <span class="filter-count" data-ref="filterCount"></span></summary>
    <div class="filter-body">
      <h2 class="filter-label">Môn học</h2>
      <div class="chips" data-ref="lessons" role="group" aria-label="Lọc theo môn học"></div>
      <div data-ref="topicSection">
        <h2 class="filter-label filter-label-sub">Chủ đề</h2>
        <div class="chips chips-sub" data-ref="topics" role="group" aria-label="Lọc theo chủ đề"></div>
      </div>
      <button type="button" class="text-button filter-reset" data-ref="resetFilters" hidden>Xóa bộ lọc</button>
    </div>
  </details>

  <div class="lookup-main">
  <p class="result-count" data-ref="summary" aria-live="polite"></p>
  <ul class="term-list" data-ref="list"></ul>

  <div class="list-footer">
    <button type="button" class="btn btn-outline" data-nav="S07">${icons.plus}<span>Thêm từ cá nhân</span></button>
  </div>
  </div>
  </div>
`;

function termItem(term) {
  const sub = readingLine(term);
  const category = categoryLabel(term);
  return `
    <li class="term">
      <div class="term-body">
        <p class="term-jp">
          <button type="button" class="term-link" lang="ja" data-action="open" data-id="${esc(term.id)}">${esc(term.kanji)}</button>
          ${term.isNote ? '<span class="tag">Ghi nhanh</span>' : ''}
        </p>
        ${sub ? `<p class="term-sub">${sub}</p>` : ''}
        <p class="term-vi">${esc(term.vi)}</p>
        ${term.shortDesc ? `<p class="term-desc">${esc(term.shortDesc)}</p>` : ''}
        ${category ? `<p class="term-cat">${esc(category)}</p>` : ''}
      </div>
      ${saveButton(term)}
    </li>`;
}

function emptyState() {
  const q = state.lookup.query.trim();
  if (state.lookup.mode === 'description') {
    return `
      <li class="empty">
        <p>${q ? 'Chưa tìm được thuật ngữ khớp với mô tả.' : 'Mô tả điều bạn còn nhớ bằng tiếng Việt.'}</p>
        <p class="empty-hint">${q ? 'Thử mô tả bằng từ khác, ngắn và cụ thể hơn.' : 'Ví dụ: “hàm tự gọi lại chính nó”.'}</p>
      </li>`;
  }
  return `
    <li class="empty">
      <p>Không tìm thấy thuật ngữ phù hợp.</p>
      ${q ? `
        <p class="empty-hint">Nghe được từ này trên lớp? Lưu lại để tra sau.</p>
        <button type="button" class="btn btn-outline" data-action="save-note">${icons.plus}<span>Lưu “${esc(q)}”</span></button>
      ` : ''}
    </li>`;
}

const chip = (attr, id, label, active) => `
  <button type="button" class="chip" data-${attr}="${esc(id)}" aria-pressed="${active}">${esc(label)}</button>`;

function renderSavedCount() {
  refs.savedCount.textContent = termService.getSavedCount();
}

function renderModes() {
  refs.modes.innerHTML = Object.entries(MODES)
    .map(([id, mode]) => `<button type="button" data-mode="${id}" aria-pressed="${id === state.lookup.mode}">${mode.label}</button>`)
    .join('');
  refs.search.placeholder = MODES[state.lookup.mode].placeholder;
}

function renderFilters() {
  const { lesson, topic } = state.lookup;
  refs.lessons.innerHTML = LESSON_FILTERS.map((l) => chip('lesson', l.id, l.label, l.id === lesson)).join('');

  const topics = findLesson(lesson)?.topics ?? [];
  refs.topicSection.hidden = !topics.length;
  refs.topics.innerHTML = topics.length
    ? [{ id: ALL_TOPICS, label: 'Mọi chủ đề' }, ...topics].map((t) => chip('topic', t.id, t.label, t.id === topic)).join('')
    : '';
  const count = Number(lesson !== ALL_LESSONS) + Number(topic !== ALL_TOPICS);
  refs.filterCount.textContent = count ? String(count) : '';
  refs.resetFilters.hidden = !count;
}

function renderList() {
  const results = termService.searchTerms(state.lookup);
  const describing = state.lookup.mode === 'description';
  refs.summary.textContent = describing && !state.lookup.query.trim()
    ? ''
    : `${results.length} ${describing ? 'gợi ý, xếp theo độ phù hợp' : 'thuật ngữ'}`;
  refs.list.innerHTML = results.length ? results.map(termItem).join('') : emptyState();
}

function onListClick(event) {
  const open = event.target.closest('[data-action="open"]');
  if (open) {
    state.detail = { id: open.dataset.id, from: 'S02' };
    navigate('S08');
    return;
  }

  const toggle = event.target.closest('[data-action="toggle-save"]');
  if (toggle) {
    const saved = handleSaveClick(toggle);
    renderSavedCount();
    showToast(saved ? 'Đã lưu vào Ôn tập' : 'Đã bỏ lưu');
    return;
  }

  if (event.target.closest('[data-action="save-note"]')) {
    const note = termService.addNote(state.lookup.query);
    if (!note) return;
    state.lookup.lesson = ALL_LESSONS;
    state.lookup.topic = ALL_TOPICS;
    renderFilters();
    renderList();
    renderSavedCount();
    showToast(`Đã lưu “${note.kanji}” vào Ôn tập`);
  }
}

export default {
  id: 'S02',

  mount(root) {
    root.innerHTML = template();
    refs = collectRefs(root);
    const desktop = window.matchMedia('(min-width: 860px)');
    const syncFilters = () => { refs.filterPanel.open = desktop.matches; };
    syncFilters();
    desktop.addEventListener('change', syncFilters);
    refs.resetFilters.addEventListener('click', () => {
      Object.assign(state.lookup, { lesson: ALL_LESSONS, topic: ALL_TOPICS });
      renderFilters();
      renderList();
    });

    refs.search.addEventListener('input', () => {
      state.lookup.query = refs.search.value;
      renderList();
    });

    refs.modes.addEventListener('click', (event) => {
      const button = event.target.closest('[data-mode]');
      if (!button) return;
      state.lookup.mode = button.dataset.mode;
      renderModes();
      renderList();
    });

    refs.lessons.addEventListener('click', (event) => {
      const button = event.target.closest('[data-lesson]');
      if (!button) return;
      state.lookup.lesson = button.dataset.lesson;
      state.lookup.topic = ALL_TOPICS;
      renderFilters();
      renderList();
    });

    refs.topics.addEventListener('click', (event) => {
      const button = event.target.closest('[data-topic]');
      if (!button) return;
      state.lookup.topic = button.dataset.topic;
      renderFilters();
      renderList();
    });

    refs.list.addEventListener('click', onListClick);
  },

  onEnter() {
    refs.search.value = state.lookup.query;
    renderModes();
    renderFilters();
    renderList();
    renderSavedCount();
  }
};
