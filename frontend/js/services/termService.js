// Business logic for terms: search, saved words (bookmarks) and quick notes.
// Screens call these functions instead of touching data or storage directly.

import { TERMS, DEFAULT_SAVED_IDS } from '../data/terms.js';
import { ALL_LESSONS, ALL_TOPICS, NOTE_LESSON } from '../data/lessons.js';
import { load, save } from './storage.js';
import { normalize } from '../utils/text.js';
import { matchByKeyword } from './searchService.js';
import { matchByDescription } from './descriptionSearch.js';

const STORAGE = { saved: 'saved-ids', notes: 'notes' };

// Old or partially corrupted storage must not break search/review on reload.
function validNotes(value) {
  return Array.isArray(value) ? value.filter((note) => note && note.isNote === true
    && typeof note.id === 'string' && note.id.startsWith('note-')
    && typeof note.kanji === 'string' && note.kanji.trim()
    && typeof note.vi === 'string') : [];
}

function validSaved(value) {
  return new Set((Array.isArray(value) ? value : DEFAULT_SAVED_IDS)
    .filter((id) => typeof id === 'string' && findTerm(id)));
}

let notes = validNotes(load(STORAGE.notes, []));
// Set keeps insertion order, so the last item is the most recently saved.
const storedIds = load(STORAGE.saved, DEFAULT_SAVED_IDS);
let savedIds = validSaved(storedIds);

// Keep two open tabs from overwriting each other's saved words.
globalThis.addEventListener?.('storage', (event) => {
  if (event.key !== null && !['karaage:saved-ids', 'karaage:notes'].includes(event.key)) return;
  notes = validNotes(load(STORAGE.notes, []));
  // Missing keys after removeItem()/clear() have the same defaults as a reload.
  savedIds = validSaved(load(STORAGE.saved, DEFAULT_SAVED_IDS));
});

function allTerms() {
  return [...notes, ...TERMS];
}

function findTerm(id) {
  return allTerms().find((term) => term.id === id);
}

export { findTerm as getTerm };

function persist() {
  save(STORAGE.saved, [...savedIds]);
  save(STORAGE.notes, notes);
}

export function getTermCount() {
  return TERMS.length;
}

// mode: 'keyword' (headword, reading, translations) or 'description' (Vietnamese description).
export function searchTerms({ query = '', lesson = ALL_LESSONS, topic = ALL_TOPICS, mode = 'keyword' } = {}) {
  const pool = allTerms().filter(
    (term) =>
      (lesson === ALL_LESSONS || term.lesson === lesson) &&
      (topic === ALL_TOPICS || term.topic === topic)
  );
  return mode === 'description' ? matchByDescription(pool, query) : matchByKeyword(pool, query);
}

export function isSaved(id) {
  return savedIds.has(id);
}

export function getSavedCount() {
  return getSavedTerms().length;
}

// Newest first.
export function getSavedTerms() {
  return [...savedIds].reverse().map(findTerm).filter(Boolean);
}

// Returns the new saved state of the term.
export function toggleSaved(id) {
  if (savedIds.has(id)) {
    savedIds.delete(id);
  } else if (findTerm(id)) {
    savedIds.add(id);
  }
  persist();
  return savedIds.has(id);
}

// Current saved order, used to undo an accidental removal.
export function snapshotSaved() {
  return [...savedIds];
}

// Put one removed term back at its old position, keeping later changes.
export function restoreSaved(id, snapshot) {
  if (savedIds.has(id) || !findTerm(id)) return;
  const wanted = new Set([...savedIds, id]);
  const ordered = snapshot.filter((x) => wanted.has(x));
  savedIds = new Set([...ordered, ...[...wanted].filter((x) => !ordered.includes(x))]);
  persist();
}

// Save a word heard in class but not found in the glossary, to look up later.
export function addNote(text) {
  const value = text.trim();
  if (!value) return null;

  let note = notes.find((n) => normalize(n.kanji) === normalize(value));
  if (!note) {
    note = {
      id: `note-${Date.now()}`,
      lesson: NOTE_LESSON,
      isNote: true,
      kanji: value,
      reading: '',
      en: '',
      vi: 'Từ ghi nhanh — cần tra lại',
      shortDesc: '',
      plainJp: '',
      deepExpl: 'Hỏi lại giảng viên hoặc bạn bè để xác nhận cách viết và nghĩa chính xác.',
      quote: ''
    };
    notes = [note, ...notes];
  }
  savedIds.delete(note.id);
  savedIds.add(note.id);
  persist();
  return note;
}
