import { MODULE_ID, SOCKET_NAME, MSG } from './socket-protocol.js';
import { getVttUserId } from './settings.js';

/**
 * Spell area preview on the TV.
 *
 * While the GM places an area (a spell template: dnd5e 6 places these as
 * Scene Regions through RegionLayer#placeRegions), the GM client sends the
 * preview's outline and the grid spaces it covers to the TV, which draws
 * them live. The players see which squares a fireball will hit while the
 * GM aims it. When the placement ends (placed, skipped or cancelled) the
 * TV drawing goes away; the placed template itself stays hidden on the TV
 * as before.
 */

const SEND_INTERVAL_MS = 60;     // at most ~16 updates a second
const HEARTBEAT_MS = 2000;       // resend while the GM holds still
const TV_TIMEOUT_MS = 6000;      // TV clears if the GM goes quiet (disconnect)
const FILL_ALPHA = 0.3;
const LINE_ALPHA = 0.9;

let lastSig = '';
let lastSent = 0;
let sending = false;      // a preview is currently shown on the TV

let gfx = null;
let tvTimer = null;

function isVtt() {
  try { return !!game.user?.id && game.user.id === getVttUserId(); } catch (_) { return false; }
}

function emit(type, payload) {
  game.socket.emit(SOCKET_NAME, { type, payload, senderId: game.user.id });
}

/* ------------------------------------------------------------------ */
/* GM side                                                             */
/* ------------------------------------------------------------------ */

function colorOf(doc) {
  const c = doc?.color ?? game.user?.color;
  const n = Number(c);
  return Number.isFinite(n) ? n : 0xff9b42;
}

function buildPayload(preview) {
  const doc = preview.document;
  const polys = (doc.polygons ?? []).map(p => Array.from(p.points, v => Math.round(v)));
  let cells = null;
  try {
    if (doc.highlightMode === 'coverage' && !canvas.grid.isGridless && typeof preview._getCoveredGridSpaceOffsets === 'function') {
      cells = preview._getCoveredGridSpaceOffsets().map(o => [o.i, o.j]);
    }
  } catch (_) { cells = null; }
  return { sceneId: canvas.scene?.id, color: colorOf(doc), polys, cells };
}

function tick() {
  if (!game.user?.isGM || !canvas?.ready) return;
  const preview = canvas.regions?._placementContext?.preview;
  const now = performance.now();

  if (!preview || preview.destroyed) {
    if (sending) {
      sending = false;
      lastSig = '';
      emit(MSG.PLACEMENT_CLEAR, { sceneId: canvas.scene?.id });
    }
    return;
  }

  if (now - lastSent < SEND_INTERVAL_MS) return;
  let payload;
  try { payload = buildPayload(preview); } catch (_) { return; }
  if (!payload.polys.length) return;
  const sig = JSON.stringify([payload.polys, payload.cells, payload.color]);
  if (sig === lastSig && now - lastSent < HEARTBEAT_MS) return;
  lastSig = sig;
  lastSent = now;
  sending = true;
  emit(MSG.PLACEMENT_PREVIEW, payload);
}

/* ------------------------------------------------------------------ */
/* TV side                                                             */
/* ------------------------------------------------------------------ */

function ensureGfx() {
  if (gfx && !gfx.destroyed) return gfx;
  const parent = canvas?.interface ?? canvas?.stage;
  if (!parent) return null;
  gfx = new PIXI.Graphics();
  gfx.eventMode = 'none';
  gfx.zIndex = 1100;
  parent.addChild(gfx);
  return gfx;
}

function clearTv() {
  if (tvTimer) { clearTimeout(tvTimer); tvTimer = null; }
  if (gfx && !gfx.destroyed) gfx.clear();
}

function drawTv(payload) {
  if (!payload || payload.sceneId !== canvas?.scene?.id) { clearTv(); return; }
  const g = ensureGfx();
  if (!g) return;
  g.clear();
  const color = Number(payload.color) || 0xff9b42;
  const size = canvas.grid?.size ?? 100;

  if (Array.isArray(payload.cells) && payload.cells.length) {
    g.beginFill(color, FILL_ALPHA);
    for (const [i, j] of payload.cells) {
      const verts = canvas.grid.getVertices({ i, j });
      g.drawPolygon(verts.flatMap(v => [v.x, v.y]));
    }
    g.endFill();
  } else {
    g.beginFill(color, FILL_ALPHA);
    for (const p of payload.polys ?? []) g.drawPolygon(p);
    g.endFill();
  }

  g.lineStyle(Math.max(3, size * 0.05), color, LINE_ALPHA);
  for (const p of payload.polys ?? []) g.drawPolygon(p);
  g.lineStyle(0);

  if (tvTimer) clearTimeout(tvTimer);
  tvTimer = setTimeout(clearTv, TV_TIMEOUT_MS);
}

/** Socket handler (all clients; only the TV draws). */
export function handlePlacementMessage(msg) {
  if (!isVtt()) return;
  if (msg.type === MSG.PLACEMENT_PREVIEW) drawTv(msg.payload);
  else clearTv();
}

export function registerPlacementPreview() {
  Hooks.on('canvasReady', () => {
    if (!game.user?.isGM) return;
    canvas.app?.ticker?.remove(tick);
    canvas.app?.ticker?.add(tick);
  });
  Hooks.on('canvasTearDown', () => {
    try { gfx?.destroy(); } catch (_) {}
    gfx = null;
    if (tvTimer) { clearTimeout(tvTimer); tvTimer = null; }
    sending = false;
    lastSig = '';
  });
}
