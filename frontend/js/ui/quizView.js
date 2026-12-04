// The exercise tab of S03: setup, one question at a time, then the result.
// Session state lives in state.review.quiz so opening a word and coming back
// keeps the progress.

import { state } from '../core/state.js';
import * as termService from '../services/termService.js';
import { MIN_WORDS, MAX_QUESTIONS, MIXED, QUESTION_TYPES, quizWords, buildQuiz, retryQuestions } from '../services/quizService.js';
import { esc } from '../utils/dom.js';
import { icons } from './icons.js';

const jaAttr = (lang) => (lang === 'ja' ? ' lang="ja"' : '');

function notEnough(count, filtered) {
  return `
    <div class="empty">
      <p>Chưa đủ từ để tạo bài tập.</p>
      <p class="empty-hint">Cần ít nhất ${MIN_WORDS} từ đã lưu có nghĩa (không tính từ ghi nhanh). Hiện có ${count} từ${filtered ? ' trong môn đang chọn' : ''}.</p>
      ${filtered
    ? '<button type="button" class="btn btn-outline" data-lesson="all">Dùng tất cả môn học</button>'
    : `<button type="button" class="btn btn-outline" data-nav="S02">${icons.plus}<span>Lưu thêm từ</span></button>`}
    </div>`;
}

function setup(words) {
  const choices = [[MIXED, 'Trộn các dạng'], ...Object.entries(QUESTION_TYPES).map(([id, t]) => [id, t.label])];
  const type = state.review.quizType;
  const available = type === MIXED ? words.length : words.filter(QUESTION_TYPES[type].eligible).length;
  return `
    <div class="card quiz-card">
      <h2 class="card-label">Chọn dạng bài</h2>
      <div class="quiz-types" role="group" aria-label="Dạng bài tập">
        ${choices.map(([id, label]) => `
          <button type="button" class="option" data-quiz-type="${id}" aria-pressed="${id === type}">${esc(label)}</button>`).join('')}
      </div>
      <p class="muted">${available
    ? `${Math.min(available, MAX_QUESTIONS)} câu hỏi từ ${available} từ phù hợp.`
    : 'Các từ đã lưu không có từ nào dùng được cho dạng này.'}</p>
      <div class="card-actions">
        <button type="button" class="btn btn-primary btn-lg" data-action="quiz-start" ${available ? '' : 'disabled'}>Bắt đầu</button>
      </div>
    </div>`;
}

function question(quiz) {
  const item = quiz.questions[quiz.index];
  const type = QUESTION_TYPES[item.type];
  const term = termService.getTerm(item.termId);
  const chosen = quiz.answers[quiz.index];
  const answered = chosen !== undefined;
  const correct = chosen === item.termId;
  const last = quiz.index === quiz.questions.length - 1;

  const options = item.options.map((option) => {
    let mark = '';
    let note = '';
    if (answered && option.id === item.termId) { mark = ' is-correct'; note = '✓ Đáp án đúng'; }
    else if (answered && option.id === chosen) { mark = ' is-wrong'; note = '✗ Bạn chọn'; }
    return `
      <button type="button" class="quiz-option${mark}" data-option="${esc(option.id)}" ${answered ? 'aria-disabled="true"' : ''}>
        <span${jaAttr(type.answerLang)}>${esc(option.label)}</span>
        ${note ? `<span class="quiz-note">${note}</span>` : ''}
      </button>`;
  }).join('');

  return `
    <div class="card quiz-card">
      <p class="flash-progress">Câu ${quiz.index + 1} / ${quiz.questions.length}</p>
      <p class="card-label">${type.instruction}</p>
      <p class="quiz-prompt${item.type === 'explain' ? ' quiz-prompt-long' : ''}"${jaAttr(type.promptLang)}>${esc(type.prompt(term))}</p>
      <div class="quiz-options">${options}</div>
      <div class="quiz-feedback" aria-live="polite">
        ${answered ? `
          <p class="${correct ? 'is-correct-text' : 'is-wrong-text'}">${correct ? 'Chính xác!' : 'Chưa đúng.'}</p>
          <p><span lang="ja">${esc(term.kanji)}</span>${term.reading ? ` <span lang="ja">（${esc(term.reading)}）</span>` : ''} — ${esc(term.vi)}</p>` : ''}
      </div>
      <div class="quiz-actions">
        <button type="button" class="btn btn-ghost" data-action="quiz-quit">Dừng bài</button>
        ${answered ? `<button type="button" class="btn btn-primary" data-action="quiz-next"><span>${last ? 'Xem kết quả' : 'Câu tiếp'}</span>${icons.arrowRight}</button>` : ''}
      </div>
    </div>`;
}

const wrongQuestions = (quiz) => quiz.questions.filter((q, i) => quiz.answers[i] !== q.termId);

function result(quiz) {
  const total = quiz.questions.length;
  const wrong = wrongQuestions(quiz);
  return `
    <div class="card quiz-card">
      <h2 class="card-label">Kết quả</h2>
      <p class="quiz-score" tabindex="-1">Đúng ${total - wrong.length} / ${total} câu</p>
      ${wrong.length ? `
        <p class="muted">Các từ cần ôn lại:</p>
        <ul class="recent-list">
          ${wrong.map((q) => termService.getTerm(q.termId)).map((term) => `
            <li><button type="button" class="recent" data-action="open" data-id="${esc(term.id)}">
              <span class="recent-word" lang="ja">${esc(term.kanji)}</span>
              <span class="recent-meaning">${esc(term.vi)}</span>
            </button></li>`).join('')}
        </ul>` : '<p>Bạn trả lời đúng tất cả.</p>'}
      <div class="card-actions">
        ${wrong.length ? '<button type="button" class="btn btn-primary" data-action="quiz-retry">Làm lại câu sai</button>' : ''}
        <button type="button" class="btn btn-outline" data-action="quiz-quit">Bài mới</button>
      </div>
    </div>`;
}

// `words` are the saved terms after the subject filter.
export function renderQuiz(words, filtered) {
  const { quiz } = state.review;
  if (quiz) return quiz.index < quiz.questions.length ? question(quiz) : result(quiz);
  const usable = quizWords(words);
  return usable.length < MIN_WORDS ? notEnough(usable.length, filtered) : setup(usable);
}

// Applies a click inside the quiz. Returns the selector to focus after the
// re-render, or null when the click was not for the quiz.
export function handleQuizClick(target, words) {
  const review = state.review;
  const typeButton = target.closest('[data-quiz-type]');
  if (typeButton) {
    review.quizType = typeButton.dataset.quizType;
    return `[data-quiz-type="${review.quizType}"]`;
  }

  const option = target.closest('[data-option]');
  if (option) {
    const { quiz } = review;
    // Only the first answer counts.
    if (quiz.answers[quiz.index] === undefined) quiz.answers[quiz.index] = option.dataset.option;
    return '[data-action="quiz-next"]';
  }

  const action = target.closest('[data-action]')?.dataset.action;
  if (action === 'quiz-start') {
    const questions = buildQuiz({ saved: words, glossary: termService.searchTerms(), type: review.quizType });
    review.quiz = questions.length ? { questions, index: 0, answers: [] } : null;
    return '.quiz-option';
  }
  if (action === 'quiz-next') {
    review.quiz.index += 1;
    return review.quiz.index < review.quiz.questions.length ? '.quiz-option' : '.quiz-score';
  }
  if (action === 'quiz-retry') {
    review.quiz = { questions: retryQuestions(wrongQuestions(review.quiz)), index: 0, answers: [] };
    return '.quiz-option';
  }
  if (action === 'quiz-quit') {
    review.quiz = null;
    return '[data-action="quiz-start"]';
  }
  return null;
}
