import { MODULE_ID } from './socket-protocol.js';
import { getVttUserId, SETTINGS } from './settings.js';

/**
 * TV volume (FR8a) — the GM sets the VTT client's own volume, separate from the
 * GM's. Foundry's volume settings are client-scoped, so a GM-side slider or a
 * Material Deck volume dial only changes the GM's own speakers.
 *
 * State lives in a hidden world setting:
 *   { music: 0..1, environment: 0..1, interface: 0..1,
 *     muted: { music: bool, environment: bool, interface: bool } }
 * Values are slider positions (0..1), the same scale as Foundry's own volume
 * sliders. The VTT client converts them to gain and writes its own core client
 * settings on ready and on every change. Types never set by the GM are left alone.
 *
 * API (GM): game.modules.get('foundry-table-mode').api.tvVolume
 *   .get(type)            → slider position 0..1 (0.5 if never set)
 *   .set(type, value)     → clamps, saves, returns the new value
 *   .nudge(type, delta)   → adds delta (e.g. dial ticks × 0.02), returns the new value
 *   .toggleMute(type)     → returns true when now muted
 *   .label(type)          → short text for a key/dial title, e.g. "TV Music\n60%" (from the lang file)
 * Writes are debounced, so a fast-turning dial produces one save, not dozens.
 */

export const TV_TYPES = ['music', 'environment', 'interface'];

const CORE_KEYS = {
  music: 'globalPlaylistVolume',
  environment: 'globalAmbientVolume',
  interface: 'globalInterfaceVolume'
};

const LABEL_KEYS = {
  music: 'TABLE_MODE.TvVolume.Music',
  environment: 'TABLE_MODE.TvVolume.Ambience',
  interface: 'TABLE_MODE.TvVolume.Effects'
};
const DEFAULT_POSITION = 0.5;
const WRITE_DELAY_MS = 200;

let pending = null;      // GM-side working copy while a write is scheduled
let writeTimer = null;

function isVtt() {
  try { return !!game.user?.id && game.user.id === getVttUserId(); } catch (_) { return false; }
}

function audioHelper() {
  return foundry.audio?.AudioHelper ?? globalThis.AudioHelper ?? null;
}

/** Slider position (0..1) → gain, using Foundry's own curve when available. */
function toGain(position) {
  const helper = audioHelper();
  return helper?.inputToVolume ? helper.inputToVolume(position) : position;
}

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return DEFAULT_POSITION;
  return Math.min(1, Math.max(0, Math.round(n * 100) / 100));
}

function checkType(type) {
  if (!TV_TYPES.includes(type)) throw new Error(`[${MODULE_ID}] tvVolume: unknown type "${type}" (use ${TV_TYPES.join(', ')})`);
}

function readState() {
  let raw;
  try { raw = game.settings.get(MODULE_ID, SETTINGS.TV_VOLUME); } catch (_) { raw = null; }
  const state = { muted: {} };
  for (const t of TV_TYPES) {
    if (raw && typeof raw[t] === 'number') state[t] = clamp01(raw[t]);
    state.muted[t] = !!raw?.muted?.[t];
  }
  return state;
}

function workingState() {
  if (!pending) pending = readState();
  return pending;
}

function scheduleWrite() {
  clearTimeout(writeTimer);
  writeTimer = setTimeout(async () => {
    const toSave = pending;
    pending = null;
    writeTimer = null;
    try { await game.settings.set(MODULE_ID, SETTINGS.TV_VOLUME, toSave); }
    catch (e) { console.error(`[${MODULE_ID}] tvVolume save failed`, e); }
  }, WRITE_DELAY_MS);
}

function requireGm() {
  if (!game.user?.isGM) {
    console.warn(`[${MODULE_ID}] tvVolume: only the GM can change the TV volume`);
    return false;
  }
  return true;
}

export function getTvVolume(type) {
  checkType(type);
  const s = pending ?? readState();
  return s[type] ?? DEFAULT_POSITION;
}

export function setTvVolume(type, value) {
  checkType(type);
  if (!requireGm()) return getTvVolume(type);
  const s = workingState();
  s[type] = clamp01(value);
  s.muted[type] = false;
  scheduleWrite();
  return s[type];
}

export function nudgeTvVolume(type, delta) {
  checkType(type);
  return setTvVolume(type, getTvVolume(type) + Number(delta || 0));
}

export function toggleTvMute(type) {
  checkType(type);
  if (!requireGm()) return readState().muted[type];
  const s = workingState();
  if (typeof s[type] !== 'number') s[type] = DEFAULT_POSITION;
  s.muted[type] = !s.muted[type];
  scheduleWrite();
  return s.muted[type];
}

export function tvVolumeLabel(type) {
  checkType(type);
  const s = pending ?? readState();
  const pct = s.muted[type]
    ? game.i18n.localize('TABLE_MODE.TvVolume.Off')
    : `${Math.round((s[type] ?? DEFAULT_POSITION) * 100)}%`;
  return `${game.i18n.localize(LABEL_KEYS[type])}\n${pct}`;
}

/** VTT client: write the TV volumes into this client's own core settings. */
export async function applyTvVolume() {
  if (!isVtt()) return;
  const s = readState();
  for (const t of TV_TYPES) {
    if (typeof s[t] !== 'number') continue;                 // never set → leave the client alone
    const key = CORE_KEYS[t];
    if (!game.settings.settings.has(`core.${key}`)) {
      console.warn(`[${MODULE_ID}] tvVolume: core.${key} not found in this Foundry version`);
      continue;
    }
    const gain = s.muted[t] ? 0 : toGain(s[t]);
    try {
      if (game.settings.get('core', key) !== gain) await game.settings.set('core', key, gain);
    } catch (e) {
      console.error(`[${MODULE_ID}] tvVolume apply ${t} failed`, e);
    }
  }
}

export const tvVolumeApi = {
  types: TV_TYPES,
  get: getTvVolume,
  set: setTvVolume,
  nudge: nudgeTvVolume,
  toggleMute: toggleTvMute,
  label: tvVolumeLabel
};
