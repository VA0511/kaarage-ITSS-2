// S03 Ôn tập — transitions: Quay lại → S02, Trang chủ → S01, Xem chi tiết → S08
// Three views over the saved words: a list, flashcards and exercises.

import { state } from '../core/state.js';
import { navigate } from '../core/router.js';
import { ALL_LESSONS, NOTE_LESSON, LESSONS } from '../data/lessons.js';
import * as termService from '../services/termService.js';
import { esc, collectRefs } from '../utils/dom.js';
import { icons } from '../ui/icons.js';
import { showToast } from '../ui/toast.js';
import { readingLine } from '../ui/termParts.js';
import { renderQuiz, handleQuizClick } from '../ui/quizView.js';
import { matchByKeyword } from '../services/searchService.js';
import { shuffle as shuffled } from '../services/quizService.js';

let refs = {};
let root = null;

const VIEWS = { list: 'Danh sách', cards: 'Flashcard', quiz: 'Bài tập' };

const template = () => `
  <nav class="screen-nav" aria-label="Điều hướng">
    <button type="button" class="btn btn-ghost" data-nav="S02">${icons.arrowLeft}<span>Quay lại</span></button>
    <button type="button" class="btn btn-ghost" data-nav="S01">${icons.home}<span>Trang chủ</span></button>
  </nav>

  <header class="screen-head screen-head-row">
    <div>
      <p class="eyebrow">Sổ tay từ vựng</p>
      <h1 class="screen-title" tabindex="-1">Ôn tập</h1>
      <p class="lead" data-ref="summary"></p>
    </div>
    <button type="button" class="switch" data-ref="hideToggle" aria-pressed="false">
      <span class="switch-track" aria-hidden="true"></span>
      <span>Ẩn nghĩa</span>
    </button>
  </header>

  <div class="segmented" data-ref="views" role="group" aria-label="Cách ôn tập"></div>
  <div class="chips chips-filter" data-ref="filters" role="group" aria-label="Lọc từ đã lưu theo môn học"></div>

  <div class="search review-search" data-ref="searchBox">
    ${icons.search}
    <label class="sr-only" for="saved-search">Tìm trong từ đã lưu</label>
    <input id="saved-search" class="input search-input" type="search" data-ref="search"
      placeholder="Tìm trong từ đã lưu" autocomplete="off" maxlength="100" />
  </div>

  <ul class="review-list" data-ref="list"></ul>
  <div data-ref="cards"></div>
  <div data-ref="quiz"></div>
`;

function explanation(term) {
  const rows = [
    ['Âm Hán Việt', term.hanViet, ''],
    ['Tiếng Nhật đơn giản', term.plainJp, 'ja'],
    ['Ví dụ gần gũi', term.daily?.jp, 'ja'],
    ['Giải thích thêm', term.deepExpl, ''],
    ['Ví dụ trong bài', term.quote, 'ja']
  ].filter(([, text]) => text);

  if (!rows.length) return '';
  return `
    <details class="explain">
      <summary>Giải thích</summary>
      <dl>
        ${rows.map(([label, text, lang]) => `
          <dt>${label}</dt>
          <dd${lang ? ` lang="${lang}"` : ''}>${esc(text)}</dd>`).join('')}
      </dl>
    </details>`;
}

const termLink = (term) =>
  `<button type="button" class="term-link" lang="ja" data-action="open" data-id="${esc(term.id)}">${esc(term.kanji)}</button>`;

function reviewCard(term) {
  const sub = readingLine(term);
  return `
    <li class="card review-card">
      <div class="review-head">
        <div>
          <p class="term-jp">${termLink(term)}</p>
          ${sub ? `<p class="term-sub">${sub}</p>` : ''}
        </div>
        <button type="button" class="icon-btn" data-action="remove" data-id="${esc(term.id)}"
          aria-label="Bỏ lưu ${esc(term.kanji)}" title="Bỏ lưu">${icons.bookmarkFilled}</button>
      </div>
      <button type="button" class="reveal-btn" data-action="reveal">Hiện nghĩa</button>
      <div class="review-meaning">
        <p class="term-vi">${esc(term.vi)}</p>
        ${explanation(term)}
      </div>
    </li>`;
}

// Saved terms after the subject filter, in shuffled order when one is set.
function deck() {
  const { lesson, order } = state.review;
  const terms = termService.getSavedTerms().filter((t) => lesson === ALL_LESSONS || t.lesson === lesson);
  if (!order) return terms;
  const position = (term) => {
    const i = order.indexOf(term.id);
    return i === -1 ? order.length : i;
  };
  return terms.sort((a, b) => position(a) - position(b));
}

function currentIndex(terms) {
  return Math.max(0, terms.findIndex((t) => t.id === state.review.cardId));
}

// The question side is the Japanese word, or the Vietnamese meaning when reversed.
function cardFace(term, flipped) {
  if (!flipped) {
    const reverse = state.review.reverse && !term.isNote;
    return `
      <span class="flash-word${reverse ? ' flash-word-sm' : ''}"${reverse ? '' : ' lang="ja"'}>${esc(reverse ? term.vi : term.kanji)}</span>
      <span class="flash-hint">${reverse ? 'Bấm để xem thuật ngữ tiếng Nhật' : 'Bấm để xem nghĩa'}</span>`;
  }
  const reading = readingLine(term);
  return `
    <span class="flash-word flash-word-sm" lang="ja">${esc(term.kanji)}</span>
    ${reading ? `<span class="term-sub">${reading}</span>` : ''}
    <span class="flash-meaning">${esc(term.vi)}</span>
    ${term.hanViet ? `<span class="term-sub">Hán Việt: ${esc(term.hanViet)}</span>` : ''}
    ${term.plainJp ? `<span class="flash-plain" lang="ja">${esc(term.plainJp)}</span>` : ''}`;
}

function flashcards(terms) {
  const index = currentIndex(terms);
  const term = terms[index];
  state.review.cardId = term.id;
  const { reverse, order } = state.review;
  return `
    <div class="flash-options">
      <button type="button" class="btn btn-ghost btn-sm" data-action="reverse" aria-pressed="${reverse}">Mặt trước: ${reverse ? 'Nghĩa tiếng Việt' : 'Tiếng Nhật'} ⇄</button>
      ${order ? '<button type="button" class="btn btn-ghost btn-sm" data-action="unshuffle">Về thứ tự ban đầu</button>' : ''}
    </div>
    <p class="flash-progress" aria-live="polite">Thẻ ${index + 1} / ${terms.length}</p>
    <button type="button" class="flash-card" data-action="flip" aria-pressed="${state.review.flipped}">
      ${cardFace(term, state.review.flipped)}
    </button>
    <div class="flash-controls">
      <button type="button" class="btn btn-outline" data-action="prev" ${index === 0 ? 'disabled' : ''}>${icons.arrowLeft}<span>Trước</span></button>
      <button type="button" class="btn btn-outline" data-action="shuffle" ${terms.length < 2 ? 'disabled' : ''}>${icons.shuffle}<span>Xáo trộn</span></button>
      <button type="button" class="btn btn-primary" data-action="next" ${index === terms.length - 1 ? 'disabled' : ''}><span>Tiếp</span>${icons.arrowRight}</button>
    </div>
    ${index === terms.length - 1 && terms.length > 1 ? '<p class="flash-end"><button type="button" class="text-button" data-action="restart">Đã hết bộ thẻ — học lại từ đầu</button></p>' : ''}
    <div class="flash-extra">
      <button type="button" class="btn btn-ghost btn-sm" data-action="open" data-id="${esc(term.id)}">Xem chi tiết</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="remove" data-id="${esc(term.id)}">${icons.bookmarkFilled}<span>Bỏ lưu</span></button>
    </div>`;
}

function renderFilters(saved) {
  const options = [...LESSONS, { id: NOTE_LESSON, label: 'Ghi nhanh' }]
    .map((l) => ({ ...l, count: saved.filter((t) => t.lesson === l.id).length }))
    .filter((l) => l.count);
  if (!options.some((l) => l.id === state.review.lesson)) state.review.lesson = ALL_LESSONS;

  refs.filters.hidden = options.length < 2;
  refs.filters.innerHTML = [{ id: ALL_LESSONS, label: 'Tất cả', count: saved.length }, ...options]
    .map((l) => `
      <button type="button" class="chip" data-lesson="${esc(l.id)}"
        aria-pressed="${l.id === state.review.lesson}">${esc(l.label)} (${l.count})</button>`)
    .join('');
}

function listItems(terms) {
  const found = matchByKeyword(terms, state.review.query);
  return found.length
    ? found.map(reviewCard).join('')
    : `<li class="empty">
         <p>Không có từ đã lưu nào khớp.</p>
         <button type="button" class="btn btn-outline" data-action="clear-search">Xóa từ khóa</button>
       </li>`;
}

function render() {
  const saved = termService.getSavedTerms();
  const { view, hideMeaning } = state.review;
  const isList = view === 'list';

  refs.summary.textContent = saved.length ? `${saved.length} từ đã lưu` : '';
  refs.hideToggle.hidden = !saved.length || !isList;
  refs.hideToggle.setAttribute('aria-pressed', String(hideMeaning));
  refs.list.classList.toggle('is-hiding', hideMeaning);
  refs.views.hidden = !saved.length;
  refs.views.innerHTML = Object.entries(VIEWS)
    .map(([id, label]) => `<button type="button" data-view="${id}" aria-pressed="${id === view}">${label}</button>`)
    .join('');
  renderFilters(saved);

  const terms = deck();
  refs.searchBox.hidden = !saved.length || !isList;
  refs.search.value = state.review.query;
  refs.list.hidden = Boolean(saved.length) && !isList;
  refs.cards.hidden = !saved.length || view !== 'cards';
  refs.cards.innerHTML = !refs.cards.hidden && terms.length ? flashcards(terms) : '';
  // A running exercise stays available even if words were unsaved meanwhile.
  refs.quiz.hidden = view !== 'quiz' || (!saved.length && !state.review.quiz);
  refs.quiz.innerHTML = refs.quiz.hidden ? '' : renderQuiz(terms, state.review.lesson !== ALL_LESSONS);

  if (!saved.length) {
    refs.list.innerHTML = `
      <li class="empty">
        <p>Chưa có từ nào được lưu.</p>
        <p class="empty-hint">Bấm “Lưu” bên cạnh thuật ngữ ở màn hình Tra cứu để dùng flashcard và bài tập.</p>
        <button type="button" class="btn btn-outline" data-nav="S02">${icons.arrowLeft}<span>Quay lại Tra cứu</span></button>
      </li>`;
    refs.list.hidden = !refs.quiz.hidden;
  } else {
    refs.list.innerHTML = listItems(terms);
  }
}

function remove(id) {
  const before = deck();
  const index = before.findIndex((t) => t.id === id);
  const snapshot = termService.snapshotSaved();
  termService.toggleSaved(id);

  if (state.review.cardId === id) {
    const after = deck();
    state.review.cardId = after[Math.min(index, after.length - 1)]?.id ?? null;
    state.review.flipped = false;
  }
  render();
  showToast('Đã bỏ lưu', {
    actionLabel: 'Hoàn tác',
    onAction: () => {
      termService.restoreSaved(id, snapshot);
      if (!root.hidden) render();
    }
  });
}

function move(step) {
  const terms = deck();
  const next = terms[currentIndex(terms) + step];
  if (!next) return;
  state.review.cardId = next.id;
  state.review.flipped = false;
  render();
}

function restartDeck(order) {
  Object.assign(state.review, { order, cardId: null, flipped: false });
  render();
}

function shuffle() {
  restartDeck(shuffled(deck().map((t) => t.id)));
}

// Re-rendering replaces the buttons, so move focus back to the same control.
function refocus(action) {
  const target = refs.cards.querySelector(`[data-action="${action}"]:not(:disabled)`)
    || refs.cards.querySelector('[data-action="flip"]');
  target?.focus();
}

function onClick(event) {
  const view = event.target.closest('[data-view]');
  if (view) {
    state.review.view = view.dataset.view;
    state.review.flipped = false;
    render();
    refs.views.querySelector(`[data-view="${state.review.view}"]`)?.focus();
    return;
  }

  if (state.review.view === 'quiz') {
    const focus = handleQuizClick(event.target, deck());
    if (focus) {
      render();
      refs.quiz.querySelector(focus)?.focus();
      return;
    }
  }

  const chip = event.target.closest('[data-lesson]');
  if (chip) {
    Object.assign(state.review, { lesson: chip.dataset.lesson, cardId: null, flipped: false, order: null, quiz: null });
    render();
    return;
  }

  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;

  if (action === 'reveal') {
    button.closest('.review-card').classList.add('is-revealed');
    return;
  }
  if (action === 'open') {
    state.detail = { id, from: 'S03' };
    navigate('S08');
    return;
  }
  if (action === 'remove') {
    remove(id);
    return;
  }

  if (action === 'clear-search') {
    state.review.query = '';
    render();
    refs.search.focus();
    return;
  }

  if (action === 'flip') {
    state.review.flipped = !state.review.flipped;
    render();
  } else if (action === 'reverse') {
    state.review.reverse = !state.review.reverse;
    state.review.flipped = false;
    render();
  } else if (action === 'unshuffle') restartDeck(null);
  else if (action === 'restart') restartDeck(state.review.order);
  else if (action === 'prev') move(-1);
  else if (action === 'next') move(1);
  else if (action === 'shuffle') shuffle();
  refocus(action);
}

export default {
  id: 'S03',

  mount(element) {
    root = element;
    root.innerHTML = template();
    refs = collectRefs(root);

    refs.hideToggle.addEventListener('click', () => {
      state.review.hideMeaning = !state.review.hideMeaning;
      render();
    });

    root.addEventListener('click', onClick);

    refs.search.addEventListener('input', () => {
      state.review.query = refs.search.value;
      refs.list.innerHTML = listItems(deck());
    });

    refs.cards.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      move(step);
      refocus('flip');
    });
  },

  onEnter() {
    state.review.flipped = false;
    render();
  }
};
