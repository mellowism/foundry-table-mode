import { isStopMusicOnSceneEnabled } from './settings.js';

/**
 * When the GM activates a scene, start from silence: stop every playlist
 * that is playing — music, ambience, loop layers and effects — except the
 * new scene's own playlist, which core then starts.
 */
export function onUpdateSceneAudio(scene, change) {
  if (!game.user?.isGM) return;
  if (change?.active !== true) return;
  if (!isStopMusicOnSceneEnabled()) return;
  const keepId = scene.playlist?.id ?? scene.playlist ?? null;
  for (const p of game.playlists ?? []) {
    if (p.id === keepId) continue;
    if (!p.playing && !p.sounds.some(s => s.playing)) continue;
    p.stopAll().catch(() => {});
  }
}
