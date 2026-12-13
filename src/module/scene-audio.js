import { isStopMusicOnSceneEnabled } from './settings.js';

/**
 * When the GM activates a scene, stop everything on the Music channel
 * (e.g. combat music started by a macro). Ambience/Environment keeps
 * playing, and the new scene's own playlist is left alone so core can start it.
 */
export function onUpdateSceneAudio(scene, change) {
  if (!game.user?.isGM) return;
  if (change?.active !== true) return;
  if (!isStopMusicOnSceneEnabled()) return;
  const keepId = scene.playlist?.id ?? scene.playlist ?? null;
  for (const p of game.playlists?.playing ?? []) {
    if (p.channel !== 'music') continue;
    if (p.id === keepId) continue;
    p.stopAll().catch(() => {});
  }
}
