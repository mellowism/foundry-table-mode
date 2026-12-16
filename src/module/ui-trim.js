import { MODULE_ID } from './socket-protocol.js';
import { HIDEABLE_TOOLS } from './customize-lists.js';

// Hides the GM tools ticked under Settings → Table Mode → Customize….

const STYLE_ID = `${MODULE_ID}-ui-trim`;

function hiddenKeys(kind) {
  let chosen = {};
  try {
    chosen = game.settings.get(MODULE_ID, 'hiddenTools') ?? {};
  } catch (_) { /* before settings register at `ready` */ }
  return HIDEABLE_TOOLS.filter(i => i.kind === kind && (chosen[i.key] ?? i.on)).map(i => i.key);
}

export function registerUiTrim() {
  Hooks.on('getSceneControlButtons', (controls) => {
    if (!game.user?.isGM) return;
    for (const name of hiddenKeys('control')) {
      const control = Array.isArray(controls) ? controls.find(c => c.name === name) : controls[name];
      if (control) control.visible = false;
    }
  });
}

/** Add or remove the stylesheet that hides sidebar tab buttons. */
export function applySidebarTrim() {
  document.getElementById(STYLE_ID)?.remove();
  if (!game.user?.isGM) return;
  const tabs = hiddenKeys('tab');
  if (!tabs.length) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  // Hide the tab's list item too, or its empty slot stays in the tab bar.
  style.textContent = tabs
    .flatMap(tab => [`#sidebar-tabs [data-tab="${tab}"]`, `#sidebar-tabs li:has(> [data-tab="${tab}"])`])
    .join(',\n') + ' { display: none !important; }';
  document.head.appendChild(style);
}

/** Re-apply both after the setting changes. */
export function refreshUiTrim() {
  applySidebarTrim();
  ui.controls?.render?.({ reset: true });
}
