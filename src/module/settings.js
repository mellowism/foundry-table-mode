import { MODULE_ID } from './socket-protocol.js';
import { AdvancedSettings } from './advanced-settings.js';
import { CustomizeSettings } from './customize-settings.js';
import { HIDEABLE_TOOLS } from './customize-lists.js';
import { DEBUG_SETTING } from './log.js';

export const SETTINGS = {
  VTT_USER_ID: 'vttUserId',
  ANIMATION_DURATION: 'animationDuration',
  VTT_ASPECT: 'vttAspect',
  HIDE_UI: 'hideUi',
  HIDE_GM_CURSOR: 'hideGmCursor',
  DEFAULT_HIDDEN_TOKENS: 'defaultHiddenTokens',
  EMBED_CLIP_HOST_CHROME: 'embedClipHostChrome',
  NOTE_LABELS_MODE: 'noteLabelsMode',
  PRESERVE_SELECTORS: 'preserveSelectors',
  HIDE_TEMPLATES_ON_VTT: 'hideTemplatesOnVtt',
  TV_WIDTH_MM: 'tvWidthMm',
  SQUARE_MM: 'squareMm',
  // Pre-0.25 key, no longer registered; the 0.35 switch uses a new key so an
  // old stored value can't come back.
  STOP_MUSIC_ON_SCENE: 'stopMusicOnSceneChange',
  STOP_AUDIO_ON_SCENE: 'stopAudioOnSceneActivate',
  PLACEMENT_RINGS: 'placementRings',
  QUIET_MOVE: 'quietMove',
  RINGS_FORCED: 'placementRingsForced',
  TV_VOLUME: 'tvVolume',
  VIEW_ROTATION: 'viewRotation',
  NEVER_PAUSE: 'neverPause',
  DEBUG_LOGGING: DEBUG_SETTING
};

const DEFAULT_PRESERVE_SELECTORS = '#combat-dock';

export const NOTE_LABELS_MODES = {
  OFF: 'off',
  ALWAYS: 'always',
  ON_GM_HOVER: 'on-gm-hover'
};

const ASPECT_PRESETS = {
  auto: null,
  '16:9': 16 / 9,
  '16:10': 16 / 10,
  '4:3': 4 / 3,
  '21:9': 21 / 9,
  '32:9': 32 / 9
};

const L = (key) => game.i18n.localize(key);

/* ---------- choices that depend on translations or on world data ---------- */

/** Non-GM users, for the TV user dropdown. Empty until users exist (`setup`). */
function tvUserChoices() {
  const choices = { '': L('TABLE_MODE.Settings.VttUser.None') };
  const GAMEMASTER = CONST.USER_ROLES.GAMEMASTER;
  for (const u of game.users?.contents ?? []) {
    if (u.role >= GAMEMASTER) continue;
    choices[u.id] = u.name;
  }
  return choices;
}

function aspectChoices() {
  return {
    auto: L('TABLE_MODE.Settings.VttAspect.Choice.Auto'),
    '16:9': '16:9',
    '16:10': '16:10',
    '4:3': '4:3',
    '21:9': L('TABLE_MODE.Settings.VttAspect.Choice.Ultrawide'),
    '32:9': L('TABLE_MODE.Settings.VttAspect.Choice.SuperUltrawide')
  };
}

function viewRotationChoices() {
  return {
    '0': L('TABLE_MODE.Settings.ViewRotation.Choice.Off'),
    '-90': L('TABLE_MODE.Settings.ViewRotation.Choice.Left'),
    '90': L('TABLE_MODE.Settings.ViewRotation.Choice.Right'),
    '180': L('TABLE_MODE.Settings.ViewRotation.Choice.Flip')
  };
}

function noteLabelsChoices() {
  return {
    [NOTE_LABELS_MODES.OFF]: L('TABLE_MODE.Settings.NoteLabelsMode.Choice.Off'),
    [NOTE_LABELS_MODES.ALWAYS]: L('TABLE_MODE.Settings.NoteLabelsMode.Choice.Always'),
    [NOTE_LABELS_MODES.ON_GM_HOVER]: L('TABLE_MODE.Settings.NoteLabelsMode.Choice.OnGmHover')
  };
}

// Settings whose choices are rebuilt by refreshSettingChoices(). Other files add theirs.
const DYNAMIC_CHOICES = new Map([
  [SETTINGS.VTT_USER_ID, tvUserChoices],
  [SETTINGS.VTT_ASPECT, aspectChoices],
  [SETTINGS.VIEW_ROTATION, viewRotationChoices],
  [SETTINGS.NOTE_LABELS_MODE, noteLabelsChoices]
]);

/** Let another file's setting take part in refreshSettingChoices(). */
export function registerDynamicChoices(key, build) {
  DYNAMIC_CHOICES.set(key, build);
}

/** Replace a registered setting's choices in place, so every holder of the object sees the new list. */
function setChoices(key, choices) {
  const cfg = game.settings.settings.get(`${MODULE_ID}.${key}`);
  if (!cfg) return;
  const targets = new Set([cfg.choices, cfg.type?.choices]);
  for (const target of targets) {
    if (!target || typeof target !== 'object' || Array.isArray(target)) continue;
    for (const k of Object.keys(target)) delete target[k];
    Object.assign(target, choices);
  }
}

/**
 * Rebuild the dropdown choices: translated labels (translations load after
 * `init`), and the current users and actors, so a TV user or party actor made
 * after the world loaded can be picked without a reload.
 */
export function refreshSettingChoices() {
  for (const [key, build] of DYNAMIC_CHOICES) {
    try { setChoices(key, build()); } catch (e) { console.warn(`[${MODULE_ID}] choices for ${key}`, e); }
  }
}

/**
 * Configure Settings is already drawn when its render hook runs: refresh the
 * choices, then rebuild our dropdowns in the open window, keeping the shown value.
 */
function onRenderSettingsConfig(_app, html) {
  refreshSettingChoices();
  const root = html instanceof HTMLElement ? html : (html?.[0] ?? null);
  if (!root?.querySelector) return;
  for (const key of DYNAMIC_CHOICES.keys()) {
    const select = root.querySelector(`select[name="${MODULE_ID}.${key}"]`);
    const choices = game.settings.settings.get(`${MODULE_ID}.${key}`)?.choices;
    if (!select || !choices) continue;
    const value = select.value;
    select.replaceChildren(...Object.entries(choices).map(([v, label]) => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = label;
      opt.selected = v === value;
      return opt;
    }));
    // A value no longer in the list (e.g. a deleted user) stays shown rather than silently changing.
    if (value && !(value in choices)) {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = value;
      opt.selected = true;
      select.append(opt);
    }
  }
}

/* ---------- registration (at `init`) ---------- */

export function registerSettings() {
  game.settings.register(MODULE_ID, SETTINGS.VTT_USER_ID, {
    name: 'TABLE_MODE.Settings.VttUser.Name',
    hint: 'TABLE_MODE.Settings.VttUser.Hint',
    scope: 'world', config: true, type: String,
    choices: tvUserChoices(), default: '', requiresReload: false
  });

  game.settings.registerMenu(MODULE_ID, 'customize', {
    name: 'TABLE_MODE.Customize.Title',
    label: 'TABLE_MODE.Customize.Label',
    icon: 'fas fa-list-check',
    type: CustomizeSettings,
    restricted: true
  });

  game.settings.registerMenu(MODULE_ID, 'advanced', {
    name: 'TABLE_MODE.Settings.Advanced.Name',
    label: 'TABLE_MODE.Settings.Advanced.Label',
    icon: 'fas fa-sliders',
    type: AdvancedSettings,
    restricted: true
  });

  game.settings.register(MODULE_ID, SETTINGS.VTT_ASPECT, {
    name: 'TABLE_MODE.Settings.VttAspect.Name',
    hint: 'TABLE_MODE.Settings.VttAspect.Hint',
    scope: 'world', config: false, type: String,
    choices: aspectChoices(),
    default: 'auto', requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.ANIMATION_DURATION, {
    name: 'TABLE_MODE.Settings.AnimationDuration.Name',
    hint: 'TABLE_MODE.Settings.AnimationDuration.Hint',
    scope: 'world', config: false, type: Number,
    range: { min: 0, max: 2000, step: 50 }, default: 250, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.DEFAULT_HIDDEN_TOKENS, {
    name: 'TABLE_MODE.Settings.DefaultHiddenTokens.Name',
    hint: 'TABLE_MODE.Settings.DefaultHiddenTokens.Hint',
    scope: 'world', config: false, type: Boolean,
    default: false, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.EMBED_CLIP_HOST_CHROME, {
    name: 'TABLE_MODE.Settings.EmbedClipHostChrome.Name',
    hint: 'TABLE_MODE.Settings.EmbedClipHostChrome.Hint',
    scope: 'world', config: false, type: Boolean,
    default: true, requiresReload: false
  });

  game.settings.register(MODULE_ID, 'tokenMenuItems', {
    scope: 'world', config: false, type: Object, default: {}
  });

  game.settings.register(MODULE_ID, 'hiddenTools', {
    scope: 'world', config: false, type: Object, default: {},
    onChange: () => Hooks.callAll(`${MODULE_ID}.hiddenTools`)
  });

  // Hidden: set once the 0.35 Customize… defaults migration has looked at this world.
  game.settings.register(MODULE_ID, 'hiddenToolsDefaultsChecked', {
    scope: 'world', config: false, type: Boolean, default: false
  });

  game.settings.register(MODULE_ID, SETTINGS.PRESERVE_SELECTORS, {
    name: 'TABLE_MODE.Settings.PreserveSelectors.Name',
    hint: 'TABLE_MODE.Settings.PreserveSelectors.Hint',
    scope: 'world', config: false, type: String,
    default: DEFAULT_PRESERVE_SELECTORS, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.TV_WIDTH_MM, {
    name: 'TABLE_MODE.Settings.TvWidthMm.Name',
    hint: 'TABLE_MODE.Settings.TvWidthMm.Hint',
    scope: 'world', config: true, type: Number,
    default: 0, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.SQUARE_MM, {
    name: 'TABLE_MODE.Settings.SquareMm.Name',
    hint: 'TABLE_MODE.Settings.SquareMm.Hint',
    scope: 'world', config: true, type: Number,
    default: 35, requiresReload: false
  });

  // Hidden: toggled by macro / API. World scope so the TV client sees it.
  game.settings.register(MODULE_ID, SETTINGS.RINGS_FORCED, {
    scope: 'world', config: false, type: Boolean, default: false
  });

  // Client: rotate this client's view (GM on the short side of the table). Never applies on the TV client.
  game.settings.register(MODULE_ID, SETTINGS.VIEW_ROTATION, {
    name: 'TABLE_MODE.Settings.ViewRotation.Name',
    hint: 'TABLE_MODE.Settings.ViewRotation.Hint',
    scope: 'client', config: true, type: String,
    choices: viewRotationChoices(),
    default: '0',
    onChange: () => Hooks.callAll(`${MODULE_ID}.viewRotationSetting`)
  });

  // Hidden: TV volume set by the GM (API / Stream Deck dials), applied on the TV client only.
  game.settings.register(MODULE_ID, SETTINGS.TV_VOLUME, {
    scope: 'world', config: false, type: Object, default: {}
  });

  game.settings.register(MODULE_ID, SETTINGS.NEVER_PAUSE, {
    name: 'TABLE_MODE.Settings.NeverPause.Name',
    hint: 'TABLE_MODE.Settings.NeverPause.Hint',
    scope: 'world', config: true, type: Boolean, default: false
  });

  game.settings.register(MODULE_ID, SETTINGS.STOP_AUDIO_ON_SCENE, {
    name: 'TABLE_MODE.Settings.StopAudioOnScene.Name',
    hint: 'TABLE_MODE.Settings.StopAudioOnScene.Hint',
    scope: 'world', config: true, type: Boolean, default: true
  });

  game.settings.register(MODULE_ID, SETTINGS.NOTE_LABELS_MODE, {
    name: 'TABLE_MODE.Settings.NoteLabelsMode.Name',
    hint: 'TABLE_MODE.Settings.NoteLabelsMode.Hint',
    scope: 'world', config: true, type: String,
    choices: noteLabelsChoices(),
    default: NOTE_LABELS_MODES.ON_GM_HOVER, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.DEBUG_LOGGING, {
    name: 'TABLE_MODE.Settings.DebugLogging.Name',
    hint: 'TABLE_MODE.Settings.DebugLogging.Hint',
    scope: 'client', config: true, type: Boolean, default: false
  });

  Hooks.once('i18nInit', refreshSettingChoices);
  Hooks.on('renderSettingsConfig', onRenderSettingsConfig);
}

/* ---------- one-off migrations (GM, at `ready`) ---------- */

/** True when this world has a stored value for one of our world settings. */
function hasStoredWorldValue(key) {
  const full = `${MODULE_ID}.${key}`;
  try {
    const world = game.settings.storage.get('world');
    return !!(world?.getSetting?.(full) ?? world?.find?.(s => s.key === full));
  } catch { return false; }
}

/**
 * 0.35 hides no GM tools on a fresh install. A world that already used the
 * module before (a TV user is set) but never saved Customize… keeps what it
 * had: the old defaults are written out, once per world.
 */
export async function migrateHiddenToolsDefaults() {
  if (!game.user?.isGM) return;
  if (game.settings.get(MODULE_ID, 'hiddenToolsDefaultsChecked')) return;
  if (!hasStoredWorldValue('hiddenTools') && getVttUserId()) {
    const OLD_DEFAULTS = { sounds: true, drawings: true, tiles: false, placeables: true, items: true, tables: true, cards: true };
    const value = Object.fromEntries(HIDEABLE_TOOLS.map(i => [i.key, OLD_DEFAULTS[i.key] ?? false]));
    await game.settings.set(MODULE_ID, 'hiddenTools', value);
  }
  await game.settings.set(MODULE_ID, 'hiddenToolsDefaultsChecked', true);
}

export function getVttUserId() {
  try {
    return game.settings.get(MODULE_ID, SETTINGS.VTT_USER_ID);
  } catch {
    // Settings not registered yet (early canvasReady before ready hook).
    return '';
  }
}
export function getPreserveSelectors() {
  let raw;
  try {
    raw = game.settings.get(MODULE_ID, SETTINGS.PRESERVE_SELECTORS);
  } catch {
    raw = DEFAULT_PRESERVE_SELECTORS;
  }
  return String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
export function getAnimationDuration() {
  return game.settings.get(MODULE_ID, SETTINGS.ANIMATION_DURATION);
}
export function getAspectOverride() {
  const key = game.settings.get(MODULE_ID, SETTINGS.VTT_ASPECT);
  return ASPECT_PRESETS[key] ?? null;
}

export function isDefaultHiddenTokensEnabled() {
  return game.settings.get(MODULE_ID, SETTINGS.DEFAULT_HIDDEN_TOKENS);
}
export function isEmbedClipChromeEnabled() {
  return game.settings.get(MODULE_ID, SETTINGS.EMBED_CLIP_HOST_CHROME);
}
export function getNoteLabelsMode() {
  try {
    return game.settings.get(MODULE_ID, SETTINGS.NOTE_LABELS_MODE);
  } catch {
    // Settings not registered yet (early canvasReady before ready hook).
    return NOTE_LABELS_MODES.OFF;
  }
}

/** Miniature scale: { tvWidthMm, squareMm } or null when not configured. */
export function getMiniScale() {
  try {
    const tvWidthMm = Number(game.settings.get(MODULE_ID, SETTINGS.TV_WIDTH_MM)) || 0;
    const squareMm = Number(game.settings.get(MODULE_ID, SETTINGS.SQUARE_MM)) || 0;
    if (tvWidthMm <= 0 || squareMm <= 0) return null;
    return { tvWidthMm, squareMm };
  } catch { return null; }
}

// Always on since v0.25.0: these are what table mode is for, and having them
// as switches only added noise to the settings. Kept as functions so the
// features keep one place that says whether they run.
export function isHideUiEnabled() { return true; }
export function isHideGmCursorEnabled() { return true; }
export function isHideTemplatesOnVttEnabled() { return true; }
export function isPlacementRingsEnabled() { return true; }
export function isQuietMoveEnabled() { return true; }

/** Stop all playlists when the GM activates a scene (default on). */
export function isStopMusicOnSceneEnabled() {
  try { return !!game.settings.get(MODULE_ID, SETTINGS.STOP_AUDIO_ON_SCENE); } catch { return true; }
}

export function isNeverPauseEnabled() {
  try { return !!game.settings.get(MODULE_ID, SETTINGS.NEVER_PAUSE); } catch { return false; }
}

export function isRingsForced() {
  return !!game.settings.get(MODULE_ID, SETTINGS.RINGS_FORCED);
}
