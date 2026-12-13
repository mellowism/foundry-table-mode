import { MODULE_ID, SOCKET_NAME, MSG } from './socket-protocol.js';
import { getVttUserId, getAspectOverride, getMiniScale } from './settings.js';
import { ViewboxOverlay } from './viewbox-overlay.js';

const FLAG_KEY = 'viewbox';
const FALLBACK_ASPECT = 16 / 9;

let overlay = null;
// The viewbox is always present for the GM (passive outline) and the VTT always
// follows it. `editing` = the toolbar toggle: full frame with move/resize.
let editing = false;
let vttAspect = FALLBACK_ASPECT;

function effectiveAspect() {
  let override = null;
  try { override = getAspectOverride(); } catch (_) { /* settings not ready yet */ }
  return override ?? vttAspect ?? FALLBACK_ASPECT;
}

function log(...args) { console.log(`[${MODULE_ID}]`, ...args); }

/** Viewbox size so one grid square = squareMm on the TV, or null if not configured. */
function miniScaleSize(scene) {
  const ms = getMiniScale();
  const gridPx = scene?.grid?.size ?? canvas?.grid?.size;
  if (!ms || !gridPx) return null;
  const width = Math.round((ms.tvWidthMm / ms.squareMm) * gridPx);
  return { width, height: Math.round(width / effectiveAspect()) };
}

/** Apply miniature scale to a viewbox unless the GM resized it by hand (keeps its centre). */
function withMiniScale(scene, data) {
  if (data?.custom) return data;
  const size = miniScaleSize(scene);
  return size ? { ...data, ...size } : data;
}

/** Only the geometry — never pass `custom` into the overlay state. */
function geom({ x, y, width, height }) { return { x, y, width, height }; }

function defaultViewbox(scene) {
  const sw = scene?.dimensions?.width ?? scene?.width ?? 4000;
  const sh = scene?.dimensions?.height ?? scene?.height ?? 3000;
  const w = Math.round(sw * 0.5);
  const h = Math.round(w / effectiveAspect());
  return {
    x: Math.round(sw / 2),
    y: Math.round(sh / 2),
    width: w,
    height: h
  };
}

function readFlag() {
  return canvas?.scene?.getFlag(MODULE_ID, FLAG_KEY) ?? null;
}

async function writeFlag(data) {
  const scene = canvas?.scene;
  if (!scene) return;
  await scene.setFlag(MODULE_ID, FLAG_KEY, data);
}

function emit(type, payload) {
  game.socket.emit(SOCKET_NAME, { type, payload, senderId: game.user.id });
}

function broadcastCurrent() {
  if (!overlay) return;
  let targetUserId;
  try { targetUserId = getVttUserId(); } catch (_) { return; } // settings not ready yet
  if (!targetUserId) return;
  emit(MSG.VIEWBOX_UPDATE, {
    sceneId: canvas?.scene?.id ?? null,
    targetUserId,
    ...overlay.getState()
  });
}

async function createOverlay(initial) {
  overlay = new ViewboxOverlay({
    ...initial,
    ...geom(initial),
    aspect: effectiveAspect(),
    editable: editing,
    onChange: async (next, kind) => {
      // A hand resize makes the size "custom" (no longer follows miniature scale).
      const custom = kind === 'resize' ? true : !!readFlag()?.custom;
      await writeFlag({ ...geom(next), custom });
      broadcastCurrent();
    },
    onReset: () => resetToMiniScale()
  });
  canvas.stage.addChild(overlay);
}

export function applyAspectNow() {
  if (overlay) overlay.setAspect(effectiveAspect());
  applyMiniScaleNow();
}

/** Re-apply miniature scale after a settings change (or aspect change), unless custom. */
export function applyMiniScaleNow() {
  if (!overlay || !game.user?.isGM) return;
  if (readFlag()?.custom) return;
  const size = miniScaleSize(canvas?.scene);
  if (!size) return;
  const cur = overlay.getState();
  if (cur.width === size.width && cur.height === size.height) return;
  overlay.setState(size);
  writeFlag({ ...overlay.getState(), custom: false }).then(broadcastCurrent);
}

/** Double-click in edit mode → back to miniature scale (keeps the centre). */
async function resetToMiniScale() {
  if (!overlay) return;
  const size = miniScaleSize(canvas?.scene);
  if (!size) {
    ui.notifications.info(game.i18n.localize('TABLE_MODE.Notifications.MiniScaleNotSet'));
    return;
  }
  overlay.setState(size);
  await writeFlag({ ...overlay.getState(), custom: false });
  broadcastCurrent();
}

export function isEnabled() { return editing; }

/** Create the (passive) overlay for the current scene if missing, and push it to the VTT. */
async function ensureOverlay() {
  if (!game.user?.isGM || !canvas?.stage) return;
  const scene = canvas.scene;
  if (!scene) return;
  if (!overlay) {
    const stored = readFlag();
    const data = withMiniScale(scene, stored ?? defaultViewbox(scene));
    await createOverlay(data);
    const changed = !stored || stored.width !== data.width || stored.height !== data.height;
    if (changed) await writeFlag({ ...geom(data), custom: !!data.custom });
  }
  broadcastCurrent();
}

/** Toolbar ON → edit mode (move/resize). */
export async function enableViewbox() {
  editing = true;
  await ensureOverlay();
  overlay?.setEditable(true);
  log('Viewbox edit mode on');
}

/** Toolbar OFF → back to passive outline. The VTT keeps following it. */
export function disableViewbox() {
  editing = false;
  overlay?.setEditable(false);
  log('Viewbox edit mode off (passive)');
}

export async function toggleViewbox() {
  if (editing) disableViewbox();
  else await enableViewbox();
}

export function onCanvasTeardown() {
  if (!overlay) return;
  try {
    canvas.stage.removeChild(overlay);
    overlay.destroy();
  } catch (_) {}
  overlay = null;
}

/** World `ready`: first canvasReady runs before settings are readable — catch up here. */
export async function onReady() {
  if (game.user?.isGM) await ensureOverlay();
}

/** Every scene load: GM gets the passive outline, VTT jumps to the saved view. */
export async function onCanvasReady() {
  if (!game.user.isGM) {
    // VTT may finish loading the scene after the GM broadcast → ask again.
    if (game.user.id === getVttUserId()) announceClientAspect();
    return;
  }
  await ensureOverlay();
}

/** VTT client sends its window aspect on ready. GM stores it for viewbox sizing. */
export function announceClientAspect() {
  emit(MSG.CLIENT_HELLO, {
    userId: game.user.id,
    aspect: window.innerWidth / window.innerHeight,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight
  });
}

/** GM-side: receive VTT's aspect. */
export function handleClientHello(msg) {
  if (!game.user.isGM) return;
  const { payload } = msg;
  if (!payload?.userId || payload.userId !== getVttUserId()) return;
  const aspect = payload.aspect;
  if (!aspect || !isFinite(aspect) || aspect <= 0) return;
  vttAspect = aspect;
  log(`VTT aspect received: ${aspect.toFixed(3)} (${payload.innerWidth}×${payload.innerHeight})`);
  if (overlay && getAspectOverride() == null) { overlay.setAspect(aspect); applyMiniScaleNow(); }
  // VTT (re)loaded → send it the current view right away.
  broadcastCurrent();
}

/** VTT-side: apply incoming viewbox as pan+scale. Uses MAX scale so viewbox fills screen. */
export function handleIncomingViewbox(msg) {
  const { type, payload, senderId } = msg;
  if (payload?.targetUserId && payload.targetUserId !== game.user.id) return;
  if (senderId === game.user.id) return;
  if (!canvas?.ready) return;

  if (type === MSG.VIEWBOX_UPDATE) {
    if (payload.sceneId && canvas.scene?.id !== payload.sceneId) return;
    // Max → viewbox just fits screen; aspect lock on GM side ensures no cropping
    const scale = Math.max(
      window.innerWidth / payload.width,
      window.innerHeight / payload.height
    );
    canvas.animatePan({
      x: payload.x,
      y: payload.y,
      scale,
      duration: 250
    }).catch((e) => console.warn(`[${MODULE_ID}] animatePan failed`, e));
  } else if (type === MSG.VIEWBOX_CLEAR) {
    log('Viewbox cleared by GM');
  }
}
