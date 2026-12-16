import { isStopMusicOnSceneEnabled } from './settings.js';

/**
 * When the GM activates a scene, start from silence: stop every playlist
 * that is playing — music, ambience, loop layers and effects — except the
 * new scene's own playlist, which core then starts.
 *
 * Afterwards — also when nothing had to stop — it calls the hook
 * `tableMode.sceneAudioStopped(scene)` on this GM client, so other modules
 * that start sound on scene activation (e.g. a mood module) can wait for it
 * instead of racing it.
 */
export async function onUpdateSceneAudio(scene, change) {
  if (!game.user?.isGM) return;
  if (change?.active !== true) return;
  if (isStopMusicOnSceneEnabled()) {
    const keepId = scene.playlist?.id ?? scene.playlist ?? null;
    const stops = [];
    for (const p of game.playlists ?? []) {
      if (p.id === keepId) continue;
      if (!p.playing && !p.sounds.some(s => s.playing)) continue;
      stops.push(p.stopAll());
    }
    await Promise.allSettled(stops);
  }
  Hooks.callAll('tableMode.sceneAudioStopped', scene);
}
