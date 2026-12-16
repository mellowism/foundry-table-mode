import { MODULE_ID } from './socket-protocol.js';
import { isNeverPauseEnabled } from './settings.js';

/**
 * "Never pause": Foundry starts a world paused, and at the table the first thing
 * the GM does is unpause it. With this on, the world starts unpaused and any pause
 * (Space, the pause button) is lifted again at once. Only one GM acts.
 */

function isLeadGM() {
  const gm = game.users?.activeGM;
  return gm ? gm.isSelf : !!game.user?.isGM;
}

function unpause() {
  if (!game.paused || !isLeadGM() || !isNeverPauseEnabled()) return;
  try {
    game.togglePause(false, { broadcast: true });
  } catch (e) {
    console.warn(`[${MODULE_ID}] could not unpause`, e);
  }
}

export function installNoPause() {
  unpause();
  Hooks.on('pauseGame', (paused) => { if (paused) setTimeout(unpause, 0); });
}
