import { MODULE_ID } from './socket-protocol.js';
import { isQuietMoveEnabled } from './settings.js';

/**
 * Quiet move — GM only.
 *
 * Ctrl + drag that STARTS ON A TOKEN moves the token(s) directly:
 * no drag ruler, no movement path, no walls/cost, no animation.
 * Controlled tokens move together by the same offset.
 * Snaps the moved token's top-left to the grid; hold Shift as well to place freely.
 * Ctrl + drag on empty canvas keeps Foundry's own ruler.
 *
 * Implemented with DOM capture listeners so Foundry's own token drag never starts.
 */

const DRAG_THRESHOLD_PX = 4;
const GHOST_COLOR = 0xffc107;

let drag = null;   // { startClient, startScene, tokens: [{doc, x, y, w, h}], ghost, moved }

function sceneFromClient(ev) {
  if (typeof canvas.canvasCoordinatesFromClient === 'function') {
    return canvas.canvasCoordinatesFromClient({ x: ev.clientX, y: ev.clientY });
  }
  const t = canvas.stage.worldTransform;
  return { x: (ev.clientX - t.tx) / t.a, y: (ev.clientY - t.ty) / t.d };
}

function tokenAt(point) {
  const list = canvas.tokens?.placeables ?? [];
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i];
    if (!t.visible && !game.user.isGM) continue;
    const b = t.bounds ?? new PIXI.Rectangle(t.document.x, t.document.y, t.w, t.h);
    if (b.contains(point.x, point.y)) return t;
  }
  return null;
}

function drawGhost(dx, dy) {
  const g = drag.ghost;
  g.clear();
  for (const t of drag.tokens) {
    g.lineStyle(Math.max(3, canvas.grid.size * 0.05), GHOST_COLOR, 0.9);
    g.beginFill(GHOST_COLOR, 0.12);
    g.drawRect(t.x + dx, t.y + dy, t.w, t.h);
    g.endFill();
  }
}

function snapDelta(tokens, dx, dy, free) {
  if (free) return { dx: Math.round(dx), dy: Math.round(dy) };
  const lead = tokens[0];
  const size = canvas.grid.size;
  const nx = Math.round((lead.x + dx) / size) * size;
  const ny = Math.round((lead.y + dy) / size) * size;
  return { dx: nx - lead.x, dy: ny - lead.y };
}

function onPointerDown(ev) {
  if (ev.button !== 0 || !(ev.ctrlKey || ev.metaKey)) return;
  if (!game.user?.isGM || !canvas?.ready || !canvas.tokens?.active) return;
  if (ev.target !== canvas.app?.view && ev.target?.id !== 'board') return;
  let enabled = true;
  try { enabled = isQuietMoveEnabled(); } catch (_) {}
  if (!enabled) return;

  const startScene = sceneFromClient(ev);
  const hit = tokenAt(startScene);
  if (!hit) return; // empty canvas → Foundry's ruler as usual

  ev.stopImmediatePropagation();
  ev.preventDefault();

  const controlled = canvas.tokens.controlled.includes(hit) ? canvas.tokens.controlled : [hit];
  const ghost = new PIXI.Graphics();
  ghost.eventMode = 'none';
  (canvas.controls ?? canvas.interface ?? canvas.stage).addChild(ghost);

  drag = {
    hit,
    startClient: { x: ev.clientX, y: ev.clientY },
    startScene,
    moved: false,
    ghost,
    tokens: controlled.map(t => ({ doc: t.document, x: t.document.x, y: t.document.y, w: t.w, h: t.h }))
  };
  window.addEventListener('pointermove', onPointerMove, true);
  window.addEventListener('pointerup', onPointerUp, true);
}

function onPointerMove(ev) {
  if (!drag) return;
  ev.stopImmediatePropagation();
  const far = Math.hypot(ev.clientX - drag.startClient.x, ev.clientY - drag.startClient.y) > DRAG_THRESHOLD_PX;
  if (!drag.moved && !far) return;
  drag.moved = true;
  const p = sceneFromClient(ev);
  const { dx, dy } = snapDelta(drag.tokens, p.x - drag.startScene.x, p.y - drag.startScene.y, ev.shiftKey);
  drawGhost(dx, dy);
}

async function onPointerUp(ev) {
  if (!drag) return;
  ev.stopImmediatePropagation();
  window.removeEventListener('pointermove', onPointerMove, true);
  window.removeEventListener('pointerup', onPointerUp, true);
  const d = drag;
  drag = null;
  try { d.ghost.destroy(); } catch (_) {}

  if (!d.moved) {
    // Plain Ctrl+click on a token → just select it (keep others selected).
    d.hit.control?.({ releaseOthers: false });
    return;
  }
  const p = sceneFromClient(ev);
  const { dx, dy } = snapDelta(d.tokens, p.x - d.startScene.x, p.y - d.startScene.y, ev.shiftKey);
  if (!dx && !dy) return;
  const updates = d.tokens.map(t => ({ _id: t.doc.id, x: t.x + dx, y: t.y + dy }));
  try {
    // "displace" = jump straight there (v13+ replacement for the deprecated `teleport: true`).
    const movement = Object.fromEntries(updates.map(u => [u._id, { waypoints: [{ x: u.x, y: u.y, action: 'displace' }], method: 'api' }]));
    await canvas.scene.updateEmbeddedDocuments('Token', updates, { animate: false, movement });
  } catch (e) {
    console.error(`[${MODULE_ID}] quiet move failed`, e);
  }
}

export function registerQuietMove() {
  document.addEventListener('pointerdown', onPointerDown, true);
}
