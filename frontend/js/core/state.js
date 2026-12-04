// UI state shared between screens for the current session (not persisted).
// Saved words live in termService because they must survive reloads.

import { ALL_LESSONS, ALL_TOPICS } from '../data/lessons.js';
import { DEFAULT_CONCEPT_ID } from '../data/concepts.js';
import { DEFAULT_SITUATION } from '../data/situations.js';

export const state = {
  lookup: { query: '', mode: 'keyword', lesson: ALL_LESSONS, topic: ALL_TOPICS },
  review: { view: 'list', hideMeaning: false, lesson: ALL_LESSONS, cardId: null, flipped: false, order: null, reverse: false, query: '', quizType: 'mixed', quiz: null },
  detail: { id: null, from: 'S02' },
  phrases: { category: 'all', editingId: null, draft: null },
  express: { conceptId: DEFAULT_CONCEPT_ID, customText: '', situation: DEFAULT_SITUATION }
};
