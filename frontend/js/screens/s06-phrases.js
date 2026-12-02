// S06 Mẫu câu — copy ready-made phrases and edit them to fit the situation.

import { state } from '../core/state.js';
import * as phraseService from '../services/phraseService.js';
import { esc, collectRefs } from '../utils/dom.js';
import { icons } from '../ui/icons.js';
import { copyText } from '../ui/clipboard.js';
import { showToast } from '../ui/toast.js';

let refs = {};

const template = () => `
  <header class="screen-head">
    <p class="eyebrow">Nói đúng tình huống</p>
    <h1 class="screen-title" tabindex="-1">Mẫu câu giao tiếp</h1>
    <p class="lead">Sao chép nhanh, hoặc sửa 〇〇 / △△ cho đúng tình huống. Bản sửa được lưu trên máy này.</p>
  </header>

  <div class="chips chips-filter" data-ref="categories" role="group" aria-label="Lọc theo tình huống"></div>
  <ul class="stack grid-2" data-ref="list"></ul>
`;

function viewCard(phrase) {
  return `
    <li class="card phrase" data-id="${esc(phrase.id)}">
      ${phrase.edited ? '<p><span class="tag tag-flush">Đã chỉnh sửa</span></p>' : ''}
      <p class="jp-text jp-lg" lang="ja">${esc(phrase.jp)}</p>
      ${phrase.vi ? `<p class="vi-text">${esc(phrase.vi)}</p>` : ''}
      <div class="card-actions">
        <button type="button" class="btn btn-primary btn-sm" data-action="copy">${icons.copy}<span>Sao chép</span></button>
        <button type="button" class="btn btn-outline btn-sm" data-action="edit">${icons.edit}<span>Chỉnh sửa</span></button>
        ${phrase.edited ? '<button type="button" class="btn btn-ghost btn-sm" data-action="reset">Khôi phục câu gốc</button>' : ''}
      </div>
    </li>`;
}

function editCard(phrase) {
  const draft = state.phrases.draft;
  const max = phraseService.MAX_LENGTH;
  return `
    <li class="card card-accent phrase" data-id="${esc(phrase.id)}">
      <form class="form-stack" novalidate>
        <label class="form-row">
          <span class="form-label">Câu tiếng Nhật</span>
          <textarea class="input textarea" name="jp" lang="ja" rows="3" maxlength="${max}" required>${esc(draft.jp)}</textarea>
        </label>
        <label class="form-row">
          <span class="form-label">Nghĩa / ghi chú tiếng Việt</span>
          <textarea class="input textarea" name="vi" rows="2" maxlength="${max}">${esc(draft.vi)}</textarea>
        </label>
        <p class="form-error" role="alert" hidden>Câu tiếng Nhật không được để trống.</p>
        <div class="card-actions">
          <button type="submit" class="btn btn-primary btn-sm">Lưu thay đổi</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="cancel">Hủy</button>
        </div>
      </form>
    </li>`;
}

function render() {
  const { category, editingId } = state.phrases;
  refs.categories.innerHTML = [{ id: 'all', label: 'Tất cả' }, ...phraseService.getCategories()]
    .map((c) => `<button type="button" class="chip" data-category="${esc(c.id)}" aria-pressed="${c.id === category}">${esc(c.label)}</button>`)
    .join('');
  refs.list.innerHTML = phraseService.getPhrases(category)
    .map((p) => (p.id === editingId ? editCard(p) : viewCard(p)))
    .join('');
}

function stopEditing() {
  state.phrases.editingId = null;
  state.phrases.draft = null;
}

function focusAction(id, action) {
  refs.list.querySelector(`[data-id="${CSS.escape(id)}"] [data-action="${action}"]`)?.focus();
}

async function onListClick(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const id = button.closest('[data-id]').dataset.id;
  const { action } = button.dataset;

  if (action === 'copy') {
    const ok = await copyText(phraseService.getPhrase(id).jp);
    showToast(ok ? 'Đã sao chép' : 'Không thể sao chép');
    button.focus();
    return;
  }

  if (action === 'edit') {
    const { jp, vi } = phraseService.getPhrase(id);
    state.phrases.editingId = id;
    state.phrases.draft = { jp, vi };
    render();
    refs.list.querySelector('textarea[name="jp"]')?.focus();
    return;
  }

  if (action === 'reset') {
    phraseService.resetEdit(id);
    render();
    focusAction(id, 'edit');
    showToast('Đã khôi phục câu gốc');
    return;
  }

  if (action === 'cancel') {
    stopEditing();
    render();
    focusAction(id, 'edit');
  }
}

export default {
  id: 'S06',

  mount(root) {
    root.innerHTML = template();
    refs = collectRefs(root);

    refs.categories.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-category]');
      if (!chip) return;
      state.phrases.category = chip.dataset.category;
      // Keep the draft only while the edited phrase is still visible.
      if (!phraseService.getPhrases(state.phrases.category).some((p) => p.id === state.phrases.editingId)) stopEditing();
      render();
    });

    refs.list.addEventListener('click', onListClick);

    refs.list.addEventListener('input', (event) => {
      if (state.phrases.draft && event.target.name) state.phrases.draft[event.target.name] = event.target.value;
    });

    refs.list.addEventListener('submit', (event) => {
      event.preventDefault();
      const id = state.phrases.editingId;
      if (!phraseService.saveEdit(id, state.phrases.draft)) {
        event.target.querySelector('.form-error').hidden = false;
        event.target.querySelector('textarea[name="jp"]').focus();
        return;
      }
      stopEditing();
      render();
      focusAction(id, 'copy');
      showToast('Đã lưu câu đã sửa');
    });
  },

  onEnter() {
    render();
  }
};
