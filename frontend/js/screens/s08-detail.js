// S08 Chi tiết thuật ngữ — transitions: Quay lại → S01, S02 or S03 (where it was opened).

import { state } from '../core/state.js';
import * as termService from '../services/termService.js';
import { esc, collectRefs } from '../utils/dom.js';
import { icons } from '../ui/icons.js';
import { copyText } from '../ui/clipboard.js';
import { showToast } from '../ui/toast.js';
import { readingLine, categoryLabel, saveButton, handleSaveClick } from '../ui/termParts.js';

let refs = {};

const template = () => `
  <nav class="screen-nav" aria-label="Điều hướng">
    <button type="button" class="btn btn-ghost" data-ref="back" data-nav="S02"><span>Quay lại</span></button>
  </nav>
  <div data-ref="content"></div>
`;

const missing = '<p class="muted">Chưa có dữ liệu.</p>';
const hasKanji = (text) => /\p{Script=Han}/u.test(text);

function card(label, body) {
  return `<article class="card"><h2 class="card-label">${label}</h2>${body}</article>`;
}

function content(term) {
  const sub = readingLine(term);
  const category = categoryLabel(term);
  const cards = [];

  if (term.plainJp) {
    cards.push(card('簡単な日本語 · Tiếng Nhật đơn giản', `
      <p class="jp-text" lang="ja">${esc(term.plainJp)}</p>
      ${term.daily ? `
        <h3 class="card-label card-label-spaced">Ví dụ gần gũi</h3>
        <p class="jp-text" lang="ja">${esc(term.daily.jp)}</p>
        <p class="vi-text">${esc(term.daily.vi)}</p>` : ''}`));
  }

  cards.push(card('Ví dụ trong ngữ cảnh IT', term.quote ? `
    <p class="jp-text" lang="ja">${esc(term.quote)}</p>
    ${term.quoteVi ? `<p class="vi-text">${esc(term.quoteVi)}</p>` : ''}
    <div class="card-actions">
      <button type="button" class="btn btn-outline btn-sm" data-action="copy">${icons.copy}<span>Sao chép</span></button>
    </div>` : missing));

  if (term.image) {
    cards.push(card('Hình minh họa', `<img class="illustration" src="${esc(term.image.src)}" alt="${esc(term.image.alt)}" width="360" height="170" />`));
  }

  if (term.deepExpl) cards.push(`<details class="card detail-more"><summary>Giải thích thêm</summary><p>${esc(term.deepExpl)}</p></details>`);

  return `
    <header class="detail-hero">
      <div class="screen-head-row">
      <div>
        <p class="eyebrow">${esc(category || 'Thuật ngữ cá nhân')}</p>
        <h1 class="screen-title" tabindex="-1" lang="ja">${esc(term.kanji)}</h1>
        ${sub ? `<p class="lead">${sub}</p>` : ''}
      </div>
      <div>${saveButton(term)}</div>
      </div>
      <div class="detail-definition">
        <p class="detail-meaning">${esc(term.vi)}</p>
        ${term.viDesc || term.shortDesc ? `<p class="detail-description">${esc(term.viDesc || term.shortDesc)}</p>` : ''}
        ${term.hanViet || hasKanji(term.kanji) ? `<p class="detail-han-viet"><span>Âm Hán Việt</span> ${term.hanViet ? esc(term.hanViet) : 'Chưa có dữ liệu'}</p>` : ''}
      </div>
    </header>
    <div class="detail-content">${cards.join('')}</div>`;
}

function render() {
  const term = termService.getTerm(state.detail.id);
  refs.back.dataset.nav = state.detail.from;
  refs.content.innerHTML = term
    ? content(term)
    : '<h1 class="screen-title" tabindex="-1">Không tìm thấy thuật ngữ</h1>';
}

export default {
  id: 'S08',

  mount(root) {
    root.innerHTML = template();
    refs = collectRefs(root);

    refs.content.addEventListener('click', async (event) => {
      const toggle = event.target.closest('[data-action="toggle-save"]');
      if (toggle) {
        showToast(handleSaveClick(toggle) ? 'Đã lưu vào Ôn tập' : 'Đã bỏ lưu');
        return;
      }
      if (event.target.closest('[data-action="copy"]')) {
        const ok = await copyText(termService.getTerm(state.detail.id)?.quote ?? '');
        showToast(ok ? 'Đã sao chép' : 'Không thể sao chép');
      }
    });
  },

  onEnter() {
    render();
  }
};
