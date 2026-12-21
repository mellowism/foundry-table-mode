import { MODULE_ID } from './socket-protocol.js';
import { log } from './log.js';
import { getVttUserId, isPlacementRingsEnabled, isRingsForced, SETTINGS } from './settings.js';

/**
 * Placement rings — VTT client only.
 *
 * While a combat on this scene exists but has NOT started (round 0, i.e. after
 * the combatants are added and before "Begin Combat"), draw a faint ring under every
 * visible combatant token so the GM can put the physical miniatures in the
 * right place. Red = hostile, blue = friendly, yellow = neutral.
 * The rings vanish as soon as the combat starts or ends.
 *
 * "Show rings now" (macro / API toggle): rings stay on at any time — mid-combat
 * (all combatants) or outside combat (all visible actor tokens) — until toggled off.
 */

const COLORS = { [-1]: 0xff5a3c, 0: 0xffd54f, 1: 0x4fc3f7 };
const RING_ALPHA = 0.7;
const FILL_ALPHA = 0.08;

let layer = null;
let pending = false;

function isVtt() {
  try { return game.user?.id && game.user.id === getVttUserId(); } catch (_) { return false; }
}

function setupCombat() {
  const combat = game.combats?.viewed ?? game.combat;
  if (!combat) return null;
  if (combat.started) return null;                       // round ≥ 1 → no rings
  const sceneId = combat.scene?.id ?? combat.scene;
  if (sceneId && sceneId !== canvas?.scene?.id) return null;
  return combat;
}

/**
 * Only ring tokens the TV can actually see right now (party marker / PC vision).
 * If the scene has no token vision, everything counts as seen.
 */
function seenByVtt(doc, x, y, tolerance) {
  const vis = canvas.visibility;
  if (!vis || typeof vis.testVisibility !== 'function') return true;
  if (canvas.scene && canvas.scene.tokenVision === false) return true;
  try {
    return vis.testVisibility({ x, y }, { tolerance, object: doc.object ?? null });
  } catch (_) {
    return true;
  }
}

function ensureLayer() {
  if (layer && !layer.destroyed) return layer;
  const parent = canvas?.interface ?? canvas?.stage;
  if (!parent) return null;
  layer = new PIXI.Graphics();
  layer.eventMode = 'none';
  layer.zIndex = 1000;
  parent.addChild(layer);
  return layer;
}

function draw() {
  pending = false;
  if (!isVtt() || !canvas?.ready) return;
  const g = ensureLayer();
  if (!g) return;
  g.clear();

  let enabled = true, forced = false;
  try { enabled = isPlacementRingsEnabled(); } catch (_) {}
  try { forced = isRingsForced(); } catch (_) {}

  let docs = [];
  const setup = enabled ? setupCombat() : null;
  if (setup) {
    docs = setup.combatants.map(c => c.token ?? canvas.scene?.tokens?.get(c.tokenId));
  } else if (forced) {
    const combat = game.combats?.viewed ?? game.combat;
    const onScene = combat && (combat.scene?.id ?? combat.scene) === canvas.scene?.id;
    docs = onScene
      ? combat.combatants.map(c => c.token ?? canvas.scene?.tokens?.get(c.tokenId))
      : (canvas.scene?.tokens?.contents ?? []).filter(d => d.actor && !d.getFlag?.(MODULE_ID, 'partyMarker') && !d.getFlag?.(MODULE_ID, 'fogBrush'));
  }
  if (!docs.length) return;

  const grid = canvas.grid?.size ?? canvas.dimensions?.size ?? 100;
  for (const doc of docs) {
    if (!doc || doc.hidden) continue;
    const w = (doc.width ?? 1) * grid;
    const h = (doc.height ?? 1) * grid;
    const cx = doc.x + w / 2;
    const cy = doc.y + h / 2;
    const r = Math.min(w, h) / 2 * 0.9;
    if (!seenByVtt(doc, cx, cy, Math.min(w, h) / 4)) continue;   // respect fog / vision
    const color = COLORS[doc.disposition] ?? COLORS[0];
    g.lineStyle(Math.max(3, grid * 0.06), color, RING_ALPHA);
    g.beginFill(color, FILL_ALPHA);
    g.drawCircle(cx, cy, r);
    g.endFill();
  }
}

/** Coalesce many hook calls into one redraw per frame. */
export function refreshPlacementRings() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(draw);
}

export function onCanvasTeardownRings() {
  try { layer?.destroy(); } catch (_) {}
  layer = null;
}

export function registerPlacementRingHooks() {
  const r = () => refreshPlacementRings();
  for (const h of ['canvasReady', 'createCombat', 'updateCombat', 'deleteCombat',
                   'combatStart', 'createCombatant', 'updateCombatant', 'deleteCombatant',
                   'createToken', 'deleteToken', 'sightRefresh', 'visibilityRefresh']) {
    Hooks.on(h, r);
  }
  Hooks.on('updateToken', (_doc, change) => {
    if (['x', 'y', 'hidden', 'width', 'height', 'disposition'].some(k => k in (change ?? {}))) r();
  });
  Hooks.on('canvasTearDown', onCanvasTeardownRings);
  log('placement rings ready');
}

/** GM: toggle "show rings now". Returns the new state. */
export async function toggleRingsNow(force) {
  if (!game.user?.isGM) return null;
  const next = typeof force === 'boolean' ? force : !isRingsForced();
  await game.settings.set(MODULE_ID, SETTINGS.RINGS_FORCED, next);
  ui.notifications.info(game.i18n.localize(next ? 'TABLE_MODE.Notifications.RingsOn' : 'TABLE_MODE.Notifications.RingsOff'));
  return next;
}
