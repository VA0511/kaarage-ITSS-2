// S07 Thêm từ cá nhân — input form only. Saving, editing and deleting personal
// entries are not implemented yet, so the save button stays disabled.

import { ENTRY_TYPES } from '../data/personalFields.js';
import { LESSONS } from '../data/lessons.js';
import { esc, collectRefs } from '../utils/dom.js';

let refs = {};
let type = ENTRY_TYPES[0].id;

function control(field, id) {
  const common = `id="${id}" name="${field.name}"${field.lang ? ` lang="${field.lang}"` : ''}${field.required ? ' required' : ''}${field.maxLength ? ` maxlength="${field.maxLength}"` : ''}`;
  if (field.type === 'textarea') return `<textarea class="input textarea" rows="2" ${common}></textarea>`;
  if (field.type === 'subject') {
    return `<select class="input" ${common}>
      <option value="">— Chưa chọn —</option>
      ${LESSONS.map((l) => `<option value="${esc(l.id)}">${esc(l.label)}</option>`).join('')}
    </select>`;
  }
  return `<input class="input" type="text" autocomplete="off" placeholder="${esc(field.placeholder ?? '')}" ${common} />`;
}

function entryForm(entry) {
  return `
    <form class="form-stack" data-type="${entry.id}" aria-label="Thêm ${esc(entry.label)}" novalidate>
      ${entry.fields.map((field) => {
        const id = `entry-${entry.id}-${field.name}`;
        return `
          <div class="form-row">
            <label class="form-label" for="${id}">${esc(field.label)}${field.required ? ' <span class="required">(bắt buộc)</span>' : ''}</label>
            ${control(field, id)}
          </div>`;
      }).join('')}
      <div class="form-actions">
        <button type="submit" class="btn btn-primary btn-lg" disabled aria-describedby="entry-notice">Lưu</button>
      </div>
    </form>`;
}

const template = () => `
  <header class="screen-head">
    <p class="eyebrow">Sổ tay của bạn</p>
    <h1 class="screen-title" tabindex="-1">Thêm từ cá nhân</h1>
  </header>

  <p class="notice" id="entry-notice">Chức năng đang phát triển: form này chưa lưu được dữ liệu. Nội dung nhập sẽ mất khi tải lại trang.</p>
  <div class="segmented" data-ref="types" role="group" aria-label="Loại nội dung"></div>
  <div data-ref="forms">${ENTRY_TYPES.map(entryForm).join('')}</div>
`;

function render() {
  refs.types.innerHTML = ENTRY_TYPES
    .map((e) => `<button type="button" data-entry="${e.id}" aria-pressed="${e.id === type}">${esc(e.label)}</button>`)
    .join('');
  refs.forms.querySelectorAll('form').forEach((form) => {
    form.hidden = form.dataset.type !== type;
  });
}

export default {
  id: 'S07',

  mount(root) {
    root.innerHTML = template();
    refs = collectRefs(root);

    refs.types.addEventListener('click', (event) => {
      const button = event.target.closest('[data-entry]');
      if (!button) return;
      type = button.dataset.entry;
      render();
    });

    refs.forms.addEventListener('submit', (event) => event.preventDefault());
  },

  onEnter() {
    render();
  }
};
