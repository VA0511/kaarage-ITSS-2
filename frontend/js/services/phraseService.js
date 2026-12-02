// Communication phrases (S06) with the user's own edits layered on top.

import { PHRASES, PHRASE_CATEGORIES } from '../data/phrases.js';
import { load, save } from './storage.js';

const STORAGE_KEY = 'phrase-edits';
export const MAX_LENGTH = 300;

const stored = load(STORAGE_KEY, {});
const edits = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};

function withEdit(phrase) {
  const edit = edits[phrase.id];
  return { ...phrase, ...edit, edited: Boolean(edit) };
}

export function getCategories() {
  return PHRASE_CATEGORIES;
}

export function getPhrases(category) {
  return PHRASES.filter((p) => !category || category === 'all' || p.category === category).map(withEdit);
}

export function getPhrase(id) {
  const phrase = PHRASES.find((p) => p.id === id);
  return phrase && withEdit(phrase);
}

export function getPhraseCount() {
  return PHRASES.length;
}

// Returns false when the Japanese sentence is empty. The translation may be empty.
export function saveEdit(id, { jp, vi }) {
  const original = PHRASES.find((p) => p.id === id);
  const next = { jp: String(jp ?? '').trim().slice(0, MAX_LENGTH), vi: String(vi ?? '').trim().slice(0, MAX_LENGTH) };
  if (!original || !next.jp) return false;

  if (next.jp === original.jp && next.vi === original.vi) delete edits[id];
  else edits[id] = next;
  save(STORAGE_KEY, edits);
  return true;
}

export function resetEdit(id) {
  delete edits[id];
  save(STORAGE_KEY, edits);
}
