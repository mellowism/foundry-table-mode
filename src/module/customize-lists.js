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
 * Hide GM tools a table-TV game may not use. Each one is a checkbox under
 * Settings → Table Mode → Customize… (`hiddenTools`); `on` is the default.
 * Nothing is hidden until the GM ticks it (since 0.35).
 */
export const HIDEABLE_TOOLS = [
  { key: 'sounds', kind: 'control', on: false },
  { key: 'drawings', kind: 'control', on: false },
  { key: 'tiles', kind: 'control', on: false },
  { key: 'placeables', kind: 'tab', on: false },
  { key: 'items', kind: 'tab', on: false },
  { key: 'tables', kind: 'tab', on: false },
  { key: 'cards', kind: 'tab', on: false }
];
