import { MODULE_ID } from './socket-protocol.js';
import { AdvancedSettings } from './advanced-settings.js';
import { CustomizeSettings } from './customize-settings.js';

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
  STOP_MUSIC_ON_SCENE: 'stopMusicOnSceneChange',
  PLACEMENT_RINGS: 'placementRings',
  QUIET_MOVE: 'quietMove',
  RINGS_FORCED: 'placementRingsForced',
  TV_VOLUME: 'tvVolume',
  VIEW_ROTATION: 'viewRotation',
  NEVER_PAUSE: 'neverPause'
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

export function registerSettings() {
  const userChoices = { '': '— none —' };
  const GAMEMASTER = CONST.USER_ROLES.GAMEMASTER;
  for (const u of game.users?.contents ?? []) {
    if (u.role >= GAMEMASTER) continue;
    userChoices[u.id] = u.name;
  }

  game.settings.register(MODULE_ID, SETTINGS.VTT_USER_ID, {
    name: game.i18n.localize('TABLE_MODE.Settings.VttUser.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.VttUser.Hint'),
    scope: 'world', config: true, type: String,
    choices: userChoices, default: '', requiresReload: false
  });

  game.settings.registerMenu(MODULE_ID, 'customize', {
    name: game.i18n.localize('TABLE_MODE.Customize.Title'),
    label: game.i18n.localize('TABLE_MODE.Customize.Label'),
    icon: 'fas fa-list-check',
    type: CustomizeSettings,
    restricted: true
  });

  game.settings.registerMenu(MODULE_ID, 'advanced', {
    name: game.i18n.localize('TABLE_MODE.Settings.Advanced.Name'),
    label: game.i18n.localize('TABLE_MODE.Settings.Advanced.Label'),
    icon: 'fas fa-sliders',
    type: AdvancedSettings,
    restricted: true
  });

  game.settings.register(MODULE_ID, SETTINGS.VTT_ASPECT, {
    name: game.i18n.localize('TABLE_MODE.Settings.VttAspect.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.VttAspect.Hint'),
    scope: 'world', config: false, type: String,
    choices: {
      auto: 'Auto (detect from VTT client)',
      '16:9': '16:9',
      '16:10': '16:10',
      '4:3': '4:3',
      '21:9': '21:9 (ultrawide)',
      '32:9': '32:9 (super ultrawide)'
    },
    default: 'auto', requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.ANIMATION_DURATION, {
    name: game.i18n.localize('TABLE_MODE.Settings.AnimationDuration.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.AnimationDuration.Hint'),
    scope: 'world', config: false, type: Number,
    range: { min: 0, max: 2000, step: 50 }, default: 250, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.DEFAULT_HIDDEN_TOKENS, {
    name: game.i18n.localize('TABLE_MODE.Settings.DefaultHiddenTokens.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.DefaultHiddenTokens.Hint'),
    scope: 'world', config: false, type: Boolean,
    default: false, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.EMBED_CLIP_HOST_CHROME, {
    name: game.i18n.localize('TABLE_MODE.Settings.EmbedClipHostChrome.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.EmbedClipHostChrome.Hint'),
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

  game.settings.register(MODULE_ID, SETTINGS.PRESERVE_SELECTORS, {
    name: game.i18n.localize('TABLE_MODE.Settings.PreserveSelectors.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.PreserveSelectors.Hint'),
    scope: 'world', config: false, type: String,
    default: DEFAULT_PRESERVE_SELECTORS, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.TV_WIDTH_MM, {
    name: game.i18n.localize('TABLE_MODE.Settings.TvWidthMm.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.TvWidthMm.Hint'),
    scope: 'world', config: true, type: Number,
    default: 0, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.SQUARE_MM, {
    name: game.i18n.localize('TABLE_MODE.Settings.SquareMm.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.SquareMm.Hint'),
    scope: 'world', config: true, type: Number,
    default: 35, requiresReload: false
  });

  // Hidden: toggled by macro / API. World scope so the VTT client sees it.
  game.settings.register(MODULE_ID, SETTINGS.RINGS_FORCED, {
    scope: 'world', config: false, type: Boolean, default: false
  });

  // Client: rotate this client's view (GM on the short side of the table). Never applies on the VTT client.
  game.settings.register(MODULE_ID, SETTINGS.VIEW_ROTATION, {
    name: game.i18n.localize('TABLE_MODE.Settings.ViewRotation.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.ViewRotation.Hint'),
    scope: 'client', config: true, type: String,
    choices: {
      '0': game.i18n.localize('TABLE_MODE.Settings.ViewRotation.Choice.Off'),
      '-90': game.i18n.localize('TABLE_MODE.Settings.ViewRotation.Choice.Left'),
      '90': game.i18n.localize('TABLE_MODE.Settings.ViewRotation.Choice.Right'),
      '180': game.i18n.localize('TABLE_MODE.Settings.ViewRotation.Choice.Flip')
    },
    default: '0',
    onChange: () => Hooks.callAll(`${MODULE_ID}.viewRotationSetting`)
  });

  // Hidden: TV volume set by the GM (API / Stream Deck dials), applied on the VTT client only.
  game.settings.register(MODULE_ID, SETTINGS.TV_VOLUME, {
    scope: 'world', config: false, type: Object, default: {}
  });

  game.settings.register(MODULE_ID, SETTINGS.NEVER_PAUSE, {
    name: game.i18n.localize('TABLE_MODE.Settings.NeverPause.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.NeverPause.Hint'),
    scope: 'world', config: true, type: Boolean, default: false
  });

  game.settings.register(MODULE_ID, SETTINGS.NOTE_LABELS_MODE, {
    name: game.i18n.localize('TABLE_MODE.Settings.NoteLabelsMode.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.NoteLabelsMode.Hint'),
    scope: 'world', config: true, type: String,
    choices: {
      [NOTE_LABELS_MODES.OFF]: game.i18n.localize('TABLE_MODE.Settings.NoteLabelsMode.Choice.Off'),
      [NOTE_LABELS_MODES.ALWAYS]: game.i18n.localize('TABLE_MODE.Settings.NoteLabelsMode.Choice.Always'),
      [NOTE_LABELS_MODES.ON_GM_HOVER]: game.i18n.localize('TABLE_MODE.Settings.NoteLabelsMode.Choice.OnGmHover')
    },
    default: NOTE_LABELS_MODES.ON_GM_HOVER, requiresReload: false
  });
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
export function isStopMusicOnSceneEnabled() { return true; }
export function isPlacementRingsEnabled() { return true; }
export function isQuietMoveEnabled() { return true; }

export function isNeverPauseEnabled() {
  try { return !!game.settings.get(MODULE_ID, SETTINGS.NEVER_PAUSE); } catch { return false; }
}

export function isRingsForced() {
  return !!game.settings.get(MODULE_ID, SETTINGS.RINGS_FORCED);
}
