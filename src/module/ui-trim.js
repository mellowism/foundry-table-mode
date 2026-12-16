import { MODULE_ID } from './socket-protocol.js';

/**
 * Hide GM tools a table-TV game never uses: the Ambient Sounds and Drawings
 * scene controls, and the Placeables, Items, Rollable Tables and Cards
 * sidebar tabs. Tiles stay (Monk's Active Tiles uses them). One switch
 * under Advanced (`trimUnusedTools`) brings everything back.
 */

const HIDDEN_CONTROLS = ['sounds', 'drawings'];
const HIDDEN_TABS = ['placeables', 'items', 'tables', 'cards'];
const STYLE_ID = `${MODULE_ID}-ui-trim`;

function isTrimEnabled() {
  try {
    return game.settings.get(MODULE_ID, 'trimUnusedTools') !== false;
  } catch (_) {
    return true; // before settings register at `ready`
  }
}

export function registerUiTrim() {
  Hooks.on('getSceneControlButtons', (controls) => {
    if (!game.user?.isGM || !isTrimEnabled()) return;
    for (const name of HIDDEN_CONTROLS) {
      const control = Array.isArray(controls) ? controls.find(c => c.name === name) : controls[name];
      if (control) control.visible = false;
    }
  });
}

/** Add or remove the stylesheet that hides the sidebar tab buttons. */
export function applySidebarTrim() {
  document.getElementById(STYLE_ID)?.remove();
  if (!game.user?.isGM || !isTrimEnabled()) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = HIDDEN_TABS
    .map(tab => `#sidebar-tabs [data-tab="${tab}"]`)
    .join(',\n') + ' { display: none !important; }';
  document.head.appendChild(style);
}

/** Re-apply both after the setting changes. */
export function refreshUiTrim() {
  applySidebarTrim();
  ui.controls?.render?.({ reset: true });
}
