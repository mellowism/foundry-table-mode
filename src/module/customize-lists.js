/**
 * The checkbox lists behind Settings → Table Mode → Customize…, in a module
 * without imports so settings.js can reach them without an import cycle.
 */

// Display order. `on` = default when the GM has not customised the menu.
export const TOKEN_MENU_ITEMS = [
  { key: 'tv', on: true },
  { key: 'hidden', on: false },
  { key: 'hp', on: true },
  { key: 'conditions', on: true },
  { key: 'spells', on: true },
  { key: 'target', on: true },
  { key: 'combat', on: true },
  { key: 'light', on: true },
  { key: 'movement', on: false },
  { key: 'elevation', on: false },
  { key: 'sheet', on: true },
  { key: 'configure', on: false },
  { key: 'partyMarker', on: false },
  { key: 'delete', on: true }
];

/**
 * Hide GM tools a table-TV game doesn't use. Each one is a checkbox under
 * Settings → Table Mode → Customize… (`hiddenTools`); `on` is the default.
 * Tiles stay by default (Monk's Active Tiles uses them).
 */
export const HIDEABLE_TOOLS = [
  { key: 'sounds', kind: 'control', on: true },
  { key: 'drawings', kind: 'control', on: true },
  { key: 'tiles', kind: 'control', on: false },
  { key: 'placeables', kind: 'tab', on: true },
  { key: 'items', kind: 'tab', on: true },
  { key: 'tables', kind: 'tab', on: true },
  { key: 'cards', kind: 'tab', on: true }
];
