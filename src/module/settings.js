import { MODULE_ID } from './socket-protocol.js';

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
  VIEW_ROTATION: 'viewRotation'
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

  game.settings.register(MODULE_ID, SETTINGS.VTT_ASPECT, {
    name: game.i18n.localize('TABLE_MODE.Settings.VttAspect.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.VttAspect.Hint'),
    scope: 'world', config: true, type: String,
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
    scope: 'world', config: true, type: Number,
    range: { min: 0, max: 2000, step: 50 }, default: 250, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.HIDE_UI, {
    name: game.i18n.localize('TABLE_MODE.Settings.HideUi.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.HideUi.Hint'),
    scope: 'world', config: true, type: Boolean,
    default: false, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.HIDE_GM_CURSOR, {
    name: game.i18n.localize('TABLE_MODE.Settings.HideGmCursor.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.HideGmCursor.Hint'),
    scope: 'world', config: true, type: Boolean,
    default: true, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.DEFAULT_HIDDEN_TOKENS, {
    name: game.i18n.localize('TABLE_MODE.Settings.DefaultHiddenTokens.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.DefaultHiddenTokens.Hint'),
    scope: 'world', config: true, type: Boolean,
    default: false, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.EMBED_CLIP_HOST_CHROME, {
    name: game.i18n.localize('TABLE_MODE.Settings.EmbedClipHostChrome.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.EmbedClipHostChrome.Hint'),
    scope: 'world', config: true, type: Boolean,
    default: true, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.PRESERVE_SELECTORS, {
    name: game.i18n.localize('TABLE_MODE.Settings.PreserveSelectors.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.PreserveSelectors.Hint'),
    scope: 'world', config: true, type: String,
    default: DEFAULT_PRESERVE_SELECTORS, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.HIDE_TEMPLATES_ON_VTT, {
    name: game.i18n.localize('TABLE_MODE.Settings.HideTemplatesOnVtt.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.HideTemplatesOnVtt.Hint'),
    scope: 'world', config: true, type: Boolean,
    default: true, requiresReload: false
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

  game.settings.register(MODULE_ID, SETTINGS.STOP_MUSIC_ON_SCENE, {
    name: game.i18n.localize('TABLE_MODE.Settings.StopMusicOnScene.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.StopMusicOnScene.Hint'),
    scope: 'world', config: true, type: Boolean,
    default: true, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.PLACEMENT_RINGS, {
    name: game.i18n.localize('TABLE_MODE.Settings.PlacementRings.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.PlacementRings.Hint'),
    scope: 'world', config: true, type: Boolean,
    default: true, requiresReload: false
  });

  game.settings.register(MODULE_ID, SETTINGS.QUIET_MOVE, {
    name: game.i18n.localize('TABLE_MODE.Settings.QuietMove.Name'),
    hint: game.i18n.localize('TABLE_MODE.Settings.QuietMove.Hint'),
    scope: 'world', config: true, type: Boolean,
    default: true, requiresReload: false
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
export function isHideUiEnabled() {
  return game.settings.get(MODULE_ID, SETTINGS.HIDE_UI);
}
export function isHideGmCursorEnabled() {
  return game.settings.get(MODULE_ID, SETTINGS.HIDE_GM_CURSOR);
}
export function isDefaultHiddenTokensEnabled() {
  return game.settings.get(MODULE_ID, SETTINGS.DEFAULT_HIDDEN_TOKENS);
}
export function isEmbedClipChromeEnabled() {
  return game.settings.get(MODULE_ID, SETTINGS.EMBED_CLIP_HOST_CHROME);
}
export function isHideTemplatesOnVttEnabled() {
  try {
    return game.settings.get(MODULE_ID, SETTINGS.HIDE_TEMPLATES_ON_VTT);
  } catch {
    return true;
  }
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

export function isStopMusicOnSceneEnabled() {
  try { return !!game.settings.get(MODULE_ID, SETTINGS.STOP_MUSIC_ON_SCENE); } catch { return false; }
}

export function isPlacementRingsEnabled() {
  return !!game.settings.get(MODULE_ID, SETTINGS.PLACEMENT_RINGS);
}

export function isQuietMoveEnabled() {
  return !!game.settings.get(MODULE_ID, SETTINGS.QUIET_MOVE);
}

export function isRingsForced() {
  return !!game.settings.get(MODULE_ID, SETTINGS.RINGS_FORCED);
}
