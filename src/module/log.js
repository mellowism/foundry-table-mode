import { MODULE_ID } from './socket-protocol.js';

/** Client setting: chatty console output for troubleshooting. Off by default. */
export const DEBUG_SETTING = 'debugLogging';

export function isDebugLogging() {
  try { return !!game.settings.get(MODULE_ID, DEBUG_SETTING); } catch { return false; }
}

/** console.log behind the "Debug logging" setting. Use console.warn / console.error for problems. */
export function log(...args) {
  if (isDebugLogging()) console.log(`[${MODULE_ID}]`, ...args);
}
