// Short feedback message at the bottom of the screen, with an optional action
// button (for example "Hoàn tác").

const DURATION_MS = 2200;
const ACTION_DURATION_MS = 5000;
let timer = null;

export function showToast(message, { actionLabel, onAction } = {}) {
  const el = document.getElementById('toast');
  if (!el) return;

  el.textContent = message;
  if (actionLabel && onAction) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'toast-action';
    button.textContent = actionLabel;
    button.addEventListener('click', () => {
      el.hidden = true;
      onAction();
    });
    el.append(button);
  }

  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => {
    el.hidden = true;
  }, actionLabel ? ACTION_DURATION_MS : DURATION_MS);
}
