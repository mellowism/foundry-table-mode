import { MODULE_ID } from './socket-protocol.js';
import { getVttUserId, registerDynamicChoices } from './settings.js';
import { menuEntry } from './tv-show.js';
import { log } from './log.js';

/**
 * Fog Reveal Brush v2 — actor-linked paint-mode brush.
 *
 * Lessons from the v0.10/v0.11 attempts:
 *   - Actor-less brush tokens don't share vision to non-owners → fog never
 *     revealed on the VTT client. Fixed by linking the brush to a managed
 *     `_FogBrush` actor with `ownership.default = OBSERVER` so all users
 *     see through it.
 *   - Hiding the brush sprite client-side is what works. The vtt-token-hide
 *     pipeline now treats the `fogBrush` flag as "hide for everyone, GM
 *     included".
 *   - Programmatic position updates with `{animate: false}` skip Foundry's
 *     drag-ruler — so the painted reveal appears instantly without a ghost
 *     measurement on the VTT.
 *
 * Toolbar UX:
 *   - Paintbrush toggle → enter paint mode
 *   - In paint mode: native cursor hidden over canvas, PIXI circle follows
 *     the mouse. Click/drag to reveal fog. Cursor reverts over toolbars.
 *   - Brush size cycles 10/30/60/120 ft live
 *   - Reset Fog wraps Foundry's native scene fog reset (with a confirm)
 */

const FOG_BRUSH_FLAG = 'fogBrush';
const PARTY_MARKER_FLAG = 'partyMarker';
const VTT_HIDDEN_FLAG = 'vttHidden';
const BRUSH_SIZE_SETTING = 'fogBrushSize';
const BRUSH_ACTOR_ID_SETTING = 'fogBrushActorId';
const PARTY_MARKER_ACTOR_ID_SETTING = 'partyMarkerActorId';
// Actor the GM chose as party marker (FR7). Empty = the managed _PartyMarker.
const PARTY_MARKER_SOURCE_SETTING = 'partyMarkerSource';

const ACTOR_NAME = '_FogBrush';
const PARTY_MARKER_ACTOR_NAME = '_PartyMarker';
// Brush size is now in GRID SQUARES (not feet) — works across any scene
// regardless of grid.distance/units. 1 square = grid.size pixels.
const MIN_BRUSH_SIZE = 1;
const MAX_BRUSH_SIZE = 20;
const DEFAULT_BRUSH_SIZE = 3;
const PAINT_THROTTLE_MS = 40;

const state = {
  active: false,
  brushTokenId: null,
  cursorGfx: null,
  pointerDown: false,
  lastMoveTs: 0,
  handlers: null,
  sizeDialog: null,
  closingDialog: false,
  savedLongPress: null
};

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export function registerBrushSettings() {
  game.settings.register(MODULE_ID, BRUSH_SIZE_SETTING, {
    scope: 'world',
    config: false,
    type: Number,
    default: DEFAULT_BRUSH_SIZE
  });
  game.settings.register(MODULE_ID, BRUSH_ACTOR_ID_SETTING, {
    scope: 'world',
    config: false,
    type: String,
    default: ''
  });
  game.settings.register(MODULE_ID, PARTY_MARKER_ACTOR_ID_SETTING, {
    scope: 'world',
    config: false,
    type: String,
    default: ''
  });
  game.settings.register(MODULE_ID, PARTY_MARKER_SOURCE_SETTING, {
    name: 'TABLE_MODE.Settings.PartyMarkerSource.Name',
    hint: 'TABLE_MODE.Settings.PartyMarkerSource.Hint',
    scope: 'world',
    config: true,
    type: String,
    choices: partyMarkerChoices(),
    default: '',
    onChange: () => adoptPartyMarkerTokens()
  });
  registerDynamicChoices(PARTY_MARKER_SOURCE_SETTING, partyMarkerChoices);
}

/**
 * Choices for the party-marker setting: none, then group actors (dnd5e
 * Party / Encounter), then the rest. The module's own helper actors are
 * left out. Rebuilt when Configure Settings opens, so actors made after
 * the world loaded are listed; the Actors directory context menu works too.
 */
function partyMarkerChoices() {
  const choices = { '': game.i18n.localize('TABLE_MODE.Settings.PartyMarkerSource.None') };
  const actors = (game.actors?.contents ?? [])
    .filter(a => ![ACTOR_NAME, PARTY_MARKER_ACTOR_NAME].includes(a.name))
    .sort((a, b) => ((b.type === 'group') - (a.type === 'group')) || a.name.localeCompare(b.name));
  for (const a of actors) choices[a.id] = a.type === 'group' ? `★ ${a.name}` : a.name;
  return choices;
}

function getPartyMarkerSource() {
  try {
    return game.settings.get(MODULE_ID, PARTY_MARKER_SOURCE_SETTING) ?? '';
  } catch (_) {
    return '';
  }
}

/** Make `actorId` the party marker actor ('' = none). */
export async function setPartyMarkerSource(actorId) {
  await game.settings.set(MODULE_ID, PARTY_MARKER_SOURCE_SETTING, actorId ?? '');
  const actor = actorId ? game.actors.get(actorId) : null;
  ui.notifications.info(actor
    ? game.i18n.format('TABLE_MODE.Notifications.PartyMarkerSourceSet', { name: actor.name })
    : game.i18n.localize('TABLE_MODE.Notifications.PartyMarkerSourceNone'));
}

/**
 * "Use as party marker" in the Actors directory context menu. Foundry passes
 * the entry element; its data-entry-id is the actor id.
 */
export function registerPartyMarkerContextMenu() {
  Hooks.on('getActorContextOptions', (_app, options) => {
    const idOf = (li) => li?.dataset?.entryId ?? li?.[0]?.dataset?.entryId;
    options.push(menuEntry(game.i18n.localize('TABLE_MODE.PartyMarker.UseAsMarker'), 'fas fa-map-pin',
      (li) => setPartyMarkerSource(idOf(li)),
      (li) => game.user.isGM && idOf(li) !== getPartyMarkerSource()));
    options.push(menuEntry(game.i18n.localize('TABLE_MODE.PartyMarker.ResetMarker'), 'fas fa-undo',
      () => setPartyMarkerSource(''),
      (li) => game.user.isGM && idOf(li) === getPartyMarkerSource()));
  });
}

export function getBrushSize() {
  try {
    return game.settings.get(MODULE_ID, BRUSH_SIZE_SETTING) ?? DEFAULT_BRUSH_SIZE;
  } catch (_) {
    return DEFAULT_BRUSH_SIZE;
  }
}

export function isBrushSpawned() {
  return state.active;
}

/* ------------------------------------------------------------------ */
/* Actor management                                                    */
/* ------------------------------------------------------------------ */

async function ensureBrushActor() {
  let actorId;
  try {
    actorId = game.settings.get(MODULE_ID, BRUSH_ACTOR_ID_SETTING);
  } catch (_) {
    actorId = '';
  }
  if (actorId) {
    const existing = game.actors.get(actorId);
    if (existing) return existing;
  }
  // Create the brush actor. Type is system-dependent — use whatever the system
  // exposes as a generic NPC type, falling back to the first registered type.
  const types = game.documentTypes?.Actor ?? ['npc'];
  const type = types.includes('npc') ? 'npc' : (types.includes('character') ? 'character' : types[0]);

  const ownerDisplayNone = CONST?.TOKEN_DISPLAY_MODES?.NONE ?? 0;
  const observerLevel = CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OBSERVER ?? 2;
  const folder = await ensureModuleFolder();

  const actorData = {
    name: ACTOR_NAME,
    type,
    folder: folder?.id ?? null,
    ownership: { default: observerLevel },
    prototypeToken: {
      name: '',
      width: 0.5,
      height: 0.5,
      displayName: ownerDisplayNone,
      texture: { src: 'icons/svg/light.svg' },
      sight: { enabled: false, range: DEFAULT_BRUSH_SIZE, visionMode: 'basic' },
      flags: {
        [MODULE_ID]: {
          [VTT_HIDDEN_FLAG]: true,
          [FOG_BRUSH_FLAG]: true
        }
      }
    }
  };

  let actor;
  try {
    actor = await Actor.create(actorData);
  } catch (e) {
    console.error(`[${MODULE_ID}] Failed to create FogBrush actor`, e);
    return null;
  }
  await game.settings.set(MODULE_ID, BRUSH_ACTOR_ID_SETTING, actor.id);
  return actor;
}

/* ------------------------------------------------------------------ */
/* Party Marker — persistent "the party is here" token                 */
/* ------------------------------------------------------------------ */

/**
 * Migrate any pre-existing _FogBrush / _PartyMarker actors into the module
 * folder. Runs on ready hook — older versions created these in the root.
 * The folder is only made when there is a helper actor to put in it; a world
 * that never used the fog brush gets no folder.
 */
export async function migrateActorsToFolder() {
  if (!game.user?.isGM) return;
  const existing = findModuleFolder();
  const strays = [ACTOR_NAME, PARTY_MARKER_ACTOR_NAME]
    .map(name => game.actors.find(a => a.name === name))
    .filter(actor => actor && (!existing || actor.folder?.id !== existing.id));
  if (!strays.length) return;
  const folder = existing ?? await ensureModuleFolder();
  if (!folder) return;
  const updates = strays.map(actor => ({ _id: actor.id, folder: folder.id }));
  if (updates.length) {
    try {
      await Actor.updateDocuments(updates);
    } catch (e) {
      console.warn(`[${MODULE_ID}] Migrate actors to folder failed`, e);
    }
  }
}

/**
 * Ensure a hidden Actor folder exists to keep the module's helper actors
 * (_FogBrush, _PartyMarker) out of the main actor sidebar listing.
 */
function findModuleFolder() {
  return game.folders.find(f => f.type === 'Actor' && f.name === '_FoundryTableMode') ?? null;
}

async function ensureModuleFolder() {
  const existing = findModuleFolder();
  if (existing) return existing;
  try {
    return await Folder.create({
      name: '_FoundryTableMode',
      type: 'Actor',
      sorting: 'a',
      color: '#444444'
    });
  } catch (e) {
    console.warn(`[${MODULE_ID}] Could not create module folder`, e);
    return null;
  }
}

// Sight radius for the party marker, in grid squares (12 = 60 ft on a 5 ft
// grid). Only limits vision in the dark; under global illumination the TV
// sees everything in line of sight.
const PARTY_MARKER_SIGHT_SQUARES = 12;

function isPartyMarkerActorId(actorId) {
  const source = getPartyMarkerSource();
  return !!source && actorId === source;
}

/**
 * Token changes that make a token of the chosen actor the party marker.
 * Keeps a vision range already set on the token (e.g. on the actor's
 * prototype token); colour vision is forced, since darkvision is greyscale.
 */
function partyMarkerTokenChanges(tokenDoc) {
  const range = Number(tokenDoc?.sight?.range) > 0
    ? tokenDoc.sight.range
    : squaresToSceneUnits(PARTY_MARKER_SIGHT_SQUARES);
  return {
    sight: { enabled: true, range, visionMode: 'basic' },
    [`flags.${MODULE_ID}.${VTT_HIDDEN_FLAG}`]: true,
    [`flags.${MODULE_ID}.${PARTY_MARKER_FLAG}`]: true
  };
}

/**
 * FR7: the party marker is simply a token of the chosen actor. Dragging it
 * onto the map makes it the marker (hidden on the TV, colour vision there);
 * deleting the token removes it. Registered on all clients; only the
 * creating client changes the data.
 */
export function registerPartyMarkerHooks() {
  Hooks.on('preCreateToken', (tokenDoc, data, _options, userId) => {
    if (userId !== game.user.id) return;
    if (!isPartyMarkerActorId(data.actorId ?? tokenDoc.actorId)) return;
    tokenDoc.updateSource(partyMarkerTokenChanges(tokenDoc));
  });
  Hooks.on('createToken', (tokenDoc, _options, userId) => {
    if (userId !== game.user.id || !tokenDoc.getFlag(MODULE_ID, PARTY_MARKER_FLAG)) return;
    ensureVttObserver(tokenDoc.baseActor ?? game.actors.get(tokenDoc.actorId));
  });
}

/**
 * Turn tokens of the chosen actor already on `scene` into party markers.
 * For a Party token placed before it was chosen (or before v0.25).
 */
export async function adoptPartyMarkerTokens(scene = canvas?.scene) {
  if (!game.user.isGM || !scene) return;
  const updates = scene.tokens
    .filter(t => isPartyMarkerActorId(t.actorId) && !t.getFlag(MODULE_ID, PARTY_MARKER_FLAG))
    .map(t => ({ _id: t.id, ...partyMarkerTokenChanges(t) }));
  if (!updates.length) return;
  try {
    await scene.updateEmbeddedDocuments('Token', updates);
    const actor = game.actors.get(getPartyMarkerSource());
    if (actor) await ensureVttObserver(actor);
  } catch (e) {
    console.error(`[${MODULE_ID}] Making party tokens markers failed`, e);
  }
}

/**
 * Remove the hidden `_PartyMarker` tokens earlier versions placed. They
 * stay on scenes with stale sight data (darkvision, range 0), which turned
 * the whole TV grey. Module-made helpers, so removed without asking.
 */
export async function removeLegacyPartyMarkers() {
  if (!game.user.isGM) return;
  const legacy = game.actors.find(a => a.name === PARTY_MARKER_ACTOR_NAME);
  if (!legacy) return;
  let removed = 0;
  for (const scene of game.scenes) {
    const ids = scene.tokens.filter(t => t.actorId === legacy.id).map(t => t.id);
    if (!ids.length) continue;
    try {
      await scene.deleteEmbeddedDocuments('Token', ids);
      removed += ids.length;
    } catch (e) {
      console.warn(`[${MODULE_ID}] Removing old party marker on ${scene.name} failed`, e);
    }
  }
  if (removed) log(`removed ${removed} old _PartyMarker token(s)`);
}

/**
 * The TV only gets the marker's vision if the TV user can observe the
 * actor. The GM chose this actor as party marker, so grant just that one
 * user Observer and say so.
 */
async function ensureVttObserver(actor) {
  const vttUserId = getVttUserId();
  const vttUser = vttUserId ? game.users.get(vttUserId) : null;
  if (!actor || !vttUser || actor.testUserPermission(vttUser, 'OBSERVER')) return;
  try {
    await actor.update({ [`ownership.${vttUserId}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER });
    ui.notifications.info(game.i18n.format('TABLE_MODE.Notifications.PartyMarkerObserver', { actor: actor.name, user: vttUser.name }));
  } catch (e) {
    console.error(`[${MODULE_ID}] Granting TV user Observer on ${actor.name} failed`, e);
  }
}

/* ------------------------------------------------------------------ */
/* Toolbar handlers                                                    */
/* ------------------------------------------------------------------ */

export async function toggleBrush() {
  if (!game.user.isGM) return;
  if (state.active) return exitPaintMode();
  await enterPaintMode();
  // Auto-open the size dialog as a non-modal floating menu. User can adjust
  // size while painting; closing the dialog exits paint mode.
  if (state.active) openBrushSizeMenu();
}

/**
 * Open a non-modal floating popup with a brush-size slider.
 * Stays open during paint mode; closing the dialog exits paint mode.
 */
export async function openBrushSizeMenu() {
  if (!game.user.isGM) return;
  // Don't double-open
  if (state.sizeDialog) return;

  const current = getBrushSize();
  const DialogV2 = foundry.applications?.api?.DialogV2;
  if (!DialogV2) {
    // Fallback: cycle through presets
    const presets = [1, 3, 6, 12];
    const idx = presets.indexOf(current);
    const next = presets[(idx + 1) % presets.length];
    await setBrushSize(next);
    return;
  }

  const html = `
    <div class="table-mode-brush-size-menu">
      <label style="display:block; margin-bottom:6px;">
        <strong>${game.i18n.localize('TABLE_MODE.FogBrush.SizeLabel')}</strong>:
        <span class="table-mode-brush-size-value">${current}</span>
        <span style="opacity:0.7;">${game.i18n.localize('TABLE_MODE.FogBrush.SizeUnit')}</span>
      </label>
      <input type="range" min="${MIN_BRUSH_SIZE}" max="${MAX_BRUSH_SIZE}" step="1"
             value="${current}" class="table-mode-brush-size-slider"
             style="width:100%;" />
      <button type="button" class="table-mode-fog-reset"
              style="width:100%; margin-top:10px;">
        <i class="fas fa-eraser"></i>
        ${game.i18n.localize('TABLE_MODE.Controls.FogReset')}
      </button>
    </div>
  `;

  const dialog = new DialogV2({
    window: {
      title: game.i18n.localize('TABLE_MODE.FogBrush.SizeMenuTitle'),
      icon: 'fas fa-paintbrush'
    },
    position: { width: 280, top: 80, left: 100 },
    content: html,
    buttons: [{
      action: 'done',
      label: game.i18n.localize('TABLE_MODE.FogBrush.SizeMenuClose'),
      icon: 'fas fa-check',
      default: true,
      callback: () => true
    }],
    modal: false,
    rejectClose: false
  });

  state.sizeDialog = dialog;

  // Hook the close lifecycle to exit paint mode when dialog is closed
  const origClose = dialog.close.bind(dialog);
  dialog.close = async (...args) => {
    const wasClosingFromExit = state.closingDialog;
    state.sizeDialog = null;
    const result = await origClose(...args);
    if (!wasClosingFromExit && state.active) {
      // User closed the dialog manually → exit paint mode too
      await exitPaintMode();
    }
    return result;
  };

  dialog.render({ force: true }).then(() => {
    const root = dialog.element;
    if (!root) return;
    const slider = root.querySelector('.table-mode-brush-size-slider');
    const label = root.querySelector('.table-mode-brush-size-value');
    const resetBtn = root.querySelector('.table-mode-fog-reset');
    if (slider) {
      slider.addEventListener('input', async (ev) => {
        const v = Number(ev.target.value);
        if (label) label.textContent = String(v);
        await setBrushSize(v);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', async (ev) => {
        ev.preventDefault();
        await resetFog();
      });
    }
  });
}

async function setBrushSize(size) {
  const clamped = Math.max(MIN_BRUSH_SIZE, Math.min(MAX_BRUSH_SIZE, Math.round(size)));
  try {
    await game.settings.set(MODULE_ID, BRUSH_SIZE_SETTING, clamped);
  } catch (e) {
    console.error(`[${MODULE_ID}] Set brush size failed`, e);
    return;
  }
  // Live update of running paint mode
  const tokenDoc = state.brushTokenId ? canvas?.scene?.tokens.get(state.brushTokenId) : null;
  if (tokenDoc) {
    const sceneRange = squaresToSceneUnits(clamped);
    try {
      await tokenDoc.update({ 'sight.range': sceneRange });
    } catch (e) {
      console.error(`[${MODULE_ID}] Update brush sight range failed`, e);
    }
  }
  if (state.cursorGfx) {
    drawBrushCircle(state.cursorGfx, squaresToPixels(clamped));
  }
}

export async function resetFog() {
  if (!game.user.isGM) return;
  const scene = canvas?.scene;
  if (!scene) return;

  const title = game.i18n.localize('TABLE_MODE.FogBrush.ResetTitle');
  const content = `<p>${game.i18n.localize('TABLE_MODE.FogBrush.ResetConfirm')}</p>`;

  let confirmed = false;
  const DialogV2 = foundry.applications?.api?.DialogV2;
  try {
    if (DialogV2?.confirm) {
      confirmed = await DialogV2.confirm({
        window: { title },
        content,
        rejectClose: false,
        modal: true
      });
    } else if (globalThis.Dialog?.confirm) {
      confirmed = await globalThis.Dialog.confirm({ title, content });
    } else {
      confirmed = window.confirm(`${title}\n\n${content.replace(/<[^>]+>/g, '')}`);
    }
  } catch (_) {
    confirmed = false;
  }
  if (!confirmed) return;

  try {
    // Three-step reset: clear local fog data, broadcast to other clients via
    // scene field update, then trigger a perception refresh so the canvas
    // actually redraws. Any one of these alone misses something.
    await canvas.fog.reset();
    await canvas.scene.update({ 'fog.reset': Date.now() });
    canvas.perception?.update?.(
      { refreshVision: true, refreshLighting: true, refreshOcclusion: true },
      true
    );
    ui.notifications.info(game.i18n.localize('TABLE_MODE.Notifications.FogReset'));
  } catch (e) {
    console.error(`[${MODULE_ID}] Reset fog failed`, e);
    ui.notifications.error(game.i18n.localize('TABLE_MODE.Notifications.FogResetFailed'));
  }
}

/* ------------------------------------------------------------------ */
/* Paint-mode lifecycle                                                */
/* ------------------------------------------------------------------ */

async function enterPaintMode() {
  const scene = canvas?.scene;
  if (!scene) {
    ui.notifications.warn(game.i18n.localize('TABLE_MODE.Notifications.NoScene'));
    return;
  }

  const actor = await ensureBrushActor();
  if (!actor) {
    ui.notifications.error(game.i18n.localize('TABLE_MODE.Notifications.BrushSpawnFailed'));
    return;
  }

  const sizeSquares = getBrushSize();
  const sightRange = squaresToSceneUnits(sizeSquares);
  const dims = scene.dimensions ?? canvas.dimensions ?? {};
  const spawnX = (dims.sceneX ?? 0) + ((dims.sceneWidth ?? dims.width ?? 4000) / 2);
  const spawnY = (dims.sceneY ?? 0) + ((dims.sceneHeight ?? dims.height ?? 3000) / 2);

  // Build token data from the actor's prototype, then override what we need.
  const proto = actor.prototypeToken.toObject();
  const tokenData = {
    ...proto,
    actorId: actor.id,
    actorLink: false,
    x: Math.round(spawnX),
    y: Math.round(spawnY),
    sight: {
      ...(proto.sight ?? {}),
      enabled: false,
      range: sightRange,
      visionMode: 'basic'
    },
    flags: foundry.utils.mergeObject(
      proto.flags ?? {},
      { [MODULE_ID]: { [VTT_HIDDEN_FLAG]: true, [FOG_BRUSH_FLAG]: true } },
      { inplace: false }
    )
  };

  let docs;
  try {
    docs = await scene.createEmbeddedDocuments('Token', [tokenData]);
  } catch (e) {
    console.error(`[${MODULE_ID}] Spawn brush token failed`, e);
    ui.notifications.error(game.i18n.localize('TABLE_MODE.Notifications.BrushSpawnFailed'));
    return;
  }
  const tokenDoc = docs?.[0];
  if (!tokenDoc) return;

  state.brushTokenId = tokenDoc.id;
  state.active = true;
  state.pointerDown = false;
  state.lastMoveTs = 0;

  installCursorOverlay(sizeSquares);
  installCanvasListeners();
  suppressCanvasPings();
  document.body.classList.add('table-mode-fog-paint-active');

  ui.notifications.info(
    game.i18n.format('TABLE_MODE.Notifications.PaintModeEntered', { size: sizeSquares })
  );
}

async function exitPaintMode() {
  removeCanvasListeners();
  removeCursorOverlay();
  restoreCanvasPings();
  document.body.classList.remove('table-mode-fog-paint-active');

  // Close size dialog if still open. Flag prevents the close-handler from
  // recursing into exitPaintMode().
  if (state.sizeDialog) {
    state.closingDialog = true;
    try { await state.sizeDialog.close(); } catch (_) {}
    state.closingDialog = false;
    state.sizeDialog = null;
  }

  const scene = canvas?.scene;
  if (scene && state.brushTokenId) {
    try {
      await scene.deleteEmbeddedDocuments('Token', [state.brushTokenId]);
    } catch (e) {
      console.error(`[${MODULE_ID}] Despawn brush token failed`, e);
    }
  }

  state.brushTokenId = null;
  state.active = false;
  state.pointerDown = false;

  ui.notifications.info(game.i18n.localize('TABLE_MODE.Notifications.PaintModeExited'));
}

/* ------------------------------------------------------------------ */
/* Suppress Foundry's canvas long-press → ping while paint mode active */
/* ------------------------------------------------------------------ */

function suppressCanvasPings() {
  if (!canvas) return;
  // Override Canvas#ping which is the actual ping-fire entry point in V13.
  // Both long-press and Ctrl+click pings funnel through it, so a single
  // override catches all of them. Save and restore on exit.
  const proto = canvas.constructor?.prototype;
  if (proto && typeof proto.ping === 'function' && !state.savedLongPress) {
    state.savedLongPress = proto.ping;
    proto.ping = function () {
      if (state.active) return Promise.resolve(false);
      return state.savedLongPress.apply(this, arguments);
    };
  }
}

function restoreCanvasPings() {
  if (state.savedLongPress) {
    const proto = canvas?.constructor?.prototype;
    if (proto) proto.ping = state.savedLongPress;
  }
  state.savedLongPress = null;
}

/* ------------------------------------------------------------------ */
/* Cursor overlay (PIXI graphics following the mouse)                  */
/* ------------------------------------------------------------------ */

/** Convert brush size (in grid squares) to canvas pixels. */
function squaresToPixels(squares) {
  const scene = canvas?.scene;
  const gridSize = scene?.grid?.size ?? 100;
  return squares * gridSize;
}

/** Convert brush size (in grid squares) to scene units (for sight.range). */
function squaresToSceneUnits(squares) {
  const scene = canvas?.scene;
  const distance = scene?.grid?.distance ?? 1;
  return squares * distance;
}

function drawBrushCircle(gfx, radius) {
  gfx.clear();
  gfx.lineStyle(3, 0xffd700, 1);
  gfx.beginFill(0xffd700, 0.12);
  gfx.drawCircle(0, 0, radius);
  gfx.endFill();
}

function installCursorOverlay(sizeSquares) {
  const gfx = new PIXI.Graphics();
  gfx.eventMode = 'none';
  drawBrushCircle(gfx, squaresToPixels(sizeSquares));
  gfx.visible = false;
  canvas.stage.addChild(gfx);
  state.cursorGfx = gfx;
}

function removeCursorOverlay() {
  if (state.cursorGfx) {
    try {
      canvas.stage.removeChild(state.cursorGfx);
      state.cursorGfx.destroy();
    } catch (_) {}
    state.cursorGfx = null;
  }
}

/* ------------------------------------------------------------------ */
/* Canvas pointer listeners                                            */
/* ------------------------------------------------------------------ */

function installCanvasListeners() {
  const view = canvas?.app?.view;
  if (!view) return;
  const handlers = {
    move: (ev) => onMouseMove(ev),
    down: (ev) => onMouseDown(ev),
    up: (ev) => onMouseUp(ev),
    leave: (ev) => onMouseLeave(ev),
    contextmenu: (ev) => ev.preventDefault()
  };
  view.addEventListener('mousemove', handlers.move, true);
  view.addEventListener('mousedown', handlers.down, true);
  window.addEventListener('mouseup', handlers.up, true);
  view.addEventListener('mouseleave', handlers.leave, true);
  view.addEventListener('contextmenu', handlers.contextmenu, true);
  state.handlers = handlers;
}

function removeCanvasListeners() {
  if (!state.handlers) return;
  const view = canvas?.app?.view;
  if (view) {
    view.removeEventListener('mousemove', state.handlers.move, true);
    view.removeEventListener('mousedown', state.handlers.down, true);
    view.removeEventListener('mouseleave', state.handlers.leave, true);
    view.removeEventListener('contextmenu', state.handlers.contextmenu, true);
  }
  window.removeEventListener('mouseup', state.handlers.up, true);
  state.handlers = null;
}

function clientToSceneCoords(clientEvent) {
  const view = canvas.app.view;
  const rect = view.getBoundingClientRect();
  return canvas.stage.toLocal(
    new PIXI.Point(clientEvent.clientX - rect.left, clientEvent.clientY - rect.top)
  );
}

function onMouseMove(ev) {
  if (!state.active) return;
  const local = clientToSceneCoords(ev);
  if (state.cursorGfx) {
    state.cursorGfx.x = local.x;
    state.cursorGfx.y = local.y;
    state.cursorGfx.visible = true;
  }
  if (state.pointerDown && (ev.buttons & 1)) {
    paintAt(local.x, local.y);
  }
}

function onMouseDown(ev) {
  if (!state.active) return;
  if (ev.button !== 0) return;
  ev.preventDefault();
  ev.stopPropagation();
  state.pointerDown = true;
  const local = clientToSceneCoords(ev);
  paintAt(local.x, local.y, true);
}

async function onMouseUp(_ev) {
  if (!state.pointerDown) return;
  state.pointerDown = false;
  // Park the brush (disable sight) so the area around the last paint spot
  // doesn't show as "currently lit" — falls back to "explored but out of
  // sight" matching the rest of the painted fog.
  if (!state.brushTokenId) return;
  const tokenDoc = canvas?.scene?.tokens.get(state.brushTokenId);
  if (!tokenDoc) return;
  try {
    await tokenDoc.update({ 'sight.enabled': false }, { animate: false });
  } catch (e) {
    console.error(`[${MODULE_ID}] Park brush failed`, e);
  }
}

function onMouseLeave(_ev) {
  if (state.cursorGfx) state.cursorGfx.visible = false;
  state.pointerDown = false;
}

async function paintAt(x, y, force = false) {
  const now = Date.now();
  if (!force && now - state.lastMoveTs < PAINT_THROTTLE_MS) return;
  state.lastMoveTs = now;

  if (!state.brushTokenId) return;
  const tokenDoc = canvas?.scene?.tokens.get(state.brushTokenId);
  if (!tokenDoc) return;

  // Token x/y is the top-left corner. Center the token under the cursor.
  const half = (canvas.scene.grid?.size ?? 100) * 0.25;
  const update = {
    x: Math.round(x - half),
    y: Math.round(y - half)
  };
  // Each new stroke re-enables sight (mouseup disables it to "park" the brush)
  if (!tokenDoc.sight?.enabled) {
    update['sight.enabled'] = true;
  }
  try {
    await tokenDoc.update(update, { animate: false });
  } catch (e) {
    console.error(`[${MODULE_ID}] Paint move failed`, e);
  }
}

/* ------------------------------------------------------------------ */
/* Disable token-move animation for our flagged tokens                 */
/* ------------------------------------------------------------------ */

/**
 * Hooked on preUpdateToken. When the GM drags a fogBrush or partyMarker
 * token via the standard token-drag UX, Foundry would normally animate the
 * movement and show the drag-ruler. Force `animate: false` in the operation
 * options so the move is instantaneous, matching the brush's programmatic
 * teleport behavior.
 */
export function onPreUpdateTableModeToken(tokenDoc, _change, options) {
  const isMarker = tokenDoc.getFlag?.(MODULE_ID, PARTY_MARKER_FLAG);
  const isBrush = tokenDoc.getFlag?.(MODULE_ID, FOG_BRUSH_FLAG);
  if (isMarker || isBrush) {
    options.animate = false;
  }
}

/* ------------------------------------------------------------------ */
/* Cleanup if the canvas tears down while paint mode is active        */
/* ------------------------------------------------------------------ */

export function onCanvasTeardown() {
  if (!state.active) return;
  removeCanvasListeners();
  removeCursorOverlay();
  restoreCanvasPings();
  document.body.classList.remove('table-mode-fog-paint-active');
  if (state.sizeDialog) {
    state.closingDialog = true;
    try { state.sizeDialog.close(); } catch (_) {}
    state.closingDialog = false;
    state.sizeDialog = null;
  }
  state.active = false;
  state.pointerDown = false;
  state.brushTokenId = null;
}
