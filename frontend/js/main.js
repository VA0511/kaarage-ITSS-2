// App entry point: mounts each screen into #app and starts the router.

import { registerScreen, startRouter, onNavigate, refreshCurrent } from './core/router.js';
import { SCREEN_TITLES } from './core/routes.js';
import home from './screens/s01-home.js';
import lookup from './screens/s02-lookup.js';
import review from './screens/s03-review.js';
import express from './screens/s04-express.js';
import suggest from './screens/s05-suggest.js';
import phrases from './screens/s06-phrases.js';
import addEntry from './screens/s07-add.js';
import detail from './screens/s08-detail.js';
import { state } from './core/state.js';

const SCREENS = [home, lookup, review, express, suggest, phrases, addEntry, detail];
const APP_NAME = 'Kotoba IT';

function init() {
  const outlet = document.getElementById('app');

  SCREENS.forEach((screen) => {
    const el = document.createElement('section');
    el.className = 'screen';
    el.dataset.screen = screen.id;
    el.hidden = true;
    outlet.append(el);
    screen.mount(el);
    registerScreen(screen.id, el, screen);
  });

  const navLinks = document.querySelectorAll('.app-nav [data-nav]');
  // Screens without their own header entry highlight the section they belong to.
  const section = (id) => ({ S05: 'S04', S08: state.detail.from }[id] || id);

  onNavigate((id) => {
    navLinks.forEach((link) => {
      if (link.dataset.nav === section(id)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.title = id === 'S01' ? APP_NAME : `${SCREEN_TITLES[id]} · ${APP_NAME}`;
  });

  startRouter();
  // termService reloads the data first: its listener was added on import.
  window.addEventListener('storage', refreshCurrent);
}

init();
