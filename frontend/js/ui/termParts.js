// Small pieces of term markup shared by the lookup, review and detail screens.

import * as termService from '../services/termService.js';
import { findLesson, findTopic } from '../data/lessons.js';
import { esc } from '../utils/dom.js';
import { icons } from './icons.js';

// "かな (romaji) · English"
export function readingLine(term) {
  const reading = [term.reading, term.romaji && `(${term.romaji})`].filter(Boolean).join(' ');
  return [reading, term.en].filter(Boolean).map(esc).join(' · ');
}

export function categoryLabel(term) {
  return [findLesson(term.lesson)?.label, findTopic(term.lesson, term.topic)?.label].filter(Boolean).join(' › ');
}

export function saveButton(term) {
  const saved = termService.isSaved(term.id);
  return `
    <button type="button" class="save-btn" data-action="toggle-save" data-id="${esc(term.id)}"
      aria-pressed="${saved}" aria-label="${saved ? 'Bỏ lưu' : 'Lưu'} ${esc(term.kanji)}">
      ${saved ? icons.bookmarkFilled : icons.bookmark}<span>${saved ? 'Đã lưu' : 'Lưu'}</span>
    </button>`;
}

// Toggle the term behind a save button and replace only that button, so
// keyboard focus stays in place. Returns the new saved state.
export function handleSaveClick(button) {
  const id = button.dataset.id;
  const saved = termService.toggleSaved(id);
  const holder = button.parentElement;
  button.outerHTML = saveButton(termService.getTerm(id));
  holder.querySelector(`[data-action="toggle-save"][data-id="${CSS.escape(id)}"]`)?.focus();
  return saved;
}
