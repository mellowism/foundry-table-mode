import { MODULE_ID } from './socket-protocol.js';
import { getVttUserId, SETTINGS } from './settings.js';

/**
 * Rotate my view (FR9) — client setting for a GM who sits at the short side of
 * the table, so the map on the laptop matches the TV as seen from that seat.
 *
 * Foundry has no view rotation. We rotate `canvas.stage` on this client only;
 * PIXI maps pointer events through the rotation, so dragging, clicking, the ruler
 * and the viewbox keep working (verified by Carl with a console test 2026-12-14).
 * What we fix on top:
 *   - token images stay upright (mesh angle counter-rotated, token rotation kept)
 *   - token name and tooltip stay upright, on the screen-bottom / screen-top side
 *   - map-note labels stay upright
 *   - the viewbox resize handle sits in the screen's bottom-right corner
 *     (handled in viewbox-overlay.js via getViewRotation()).
 * The VTT client never rotates. Turning the setting off redraws the canvas.
 */

export const ROTATION_CHOICES = { '0': 0, '-90': -90, '90': 90, '180': 180 };

function isVtt() {
  try { return !!game.user?.id && game.user.id === getVttUserId(); } catch (_) { return false; }
}

/** View rotation in degrees for this client (0 when off, or on the VTT client). */
export function getViewRotationDeg() {
  if (isVtt()) return 0;
  let v;
  try { v = game.settings.get(MODULE_ID, SETTINGS.VIEW_ROTATION); } catch (_) { return 0; }
  return ROTATION_CHOICES[String(v)] ?? 0;
}

/** View rotation in radians (PIXI: positive = clockwise on screen). */
export function getViewRotation() {
  return getViewRotationDeg() * Math.PI / 180;
}

/**
 * Turn a screen direction into the scene direction that shows up there.
 * Rounded to whole steps, since we only rotate by multiples of 90°.
 */
export function sceneDirForScreen(sx, sy) {
  const phi = -getViewRotation();
  const c = Math.round(Math.cos(phi));
  const s = Math.round(Math.sin(phi));
  return { x: sx * c - sy * s, y: sx * s + sy * c };
}

/** Keep one token's image, name and tooltip upright on this client. */
export function applyUprightToken(token) {
  const deg = getViewRotationDeg();
  if (!deg || !token?.mesh || token.destroyed) return;
  const doc = token.document;
  token.mesh.angle = (doc.lockRotation ? 0 : doc.rotation) - deg;

  const { width, height } = doc.getSize();
  const cx = width / 2;
  const cy = height / 2;
  const offset = CONFIG.Canvas.objectBorderThickness * 0.75 * canvas.dimensions.uiScale;
  const down = sceneDirForScreen(0, 1);
  const halfDown = Math.abs(down.x) ? width / 2 : height / 2;

  if (token.nameplate) {
    token.nameplate.rotation = -getViewRotation();
    token.nameplate.position.set(cx + down.x * (halfDown + offset), cy + down.y * (halfDown + offset));
  }
  if (token.tooltip) {
    token.tooltip.rotation = -getViewRotation();
    token.tooltip.position.set(cx - down.x * (halfDown + offset), cy - down.y * (halfDown + offset));
  }
}

function applyUprightNote(note) {
  const deg = getViewRotationDeg();
  if (!deg || !note?.tooltip || note.destroyed) return;
  note.tooltip.rotation = -getViewRotation();
}

/** Apply the stage rotation and straighten everything already drawn. */
export function applyViewRotation() {
  if (!canvas?.ready || !canvas.stage) return;
  canvas.stage.rotation = getViewRotation();
  for (const t of canvas.tokens?.placeables ?? []) applyUprightToken(t);
  for (const n of canvas.notes?.placeables ?? []) applyUprightNote(n);
  Hooks.callAll(`${MODULE_ID}.viewRotation`, getViewRotationDeg());
}

/** Setting changed: redraw so Foundry restores its own layout, then re-apply. */
export function onViewRotationSettingChange() {
  if (!canvas?.ready) return;
  if (!getViewRotationDeg()) {
    canvas.stage.rotation = 0;
    canvas.draw();               // canvasReady → applyViewRotation (no-op at 0)
    return;
  }
  applyViewRotation();
}

export function registerViewRotationHooks() {
  Hooks.on('refreshToken', (token) => applyUprightToken(token));
  Hooks.on('refreshNote', (note) => applyUprightNote(note));
  Hooks.on('canvasReady', () => applyViewRotation());
}
