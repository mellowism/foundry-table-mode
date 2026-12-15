import { MODULE_ID } from './socket-protocol.js';

let NoteHUDClass = null;

// Map notes without a journal entry (B2) have no ownership to toggle, and
// Foundry hides a GM-authored entry-less note from players outright. This
// note flag says whether the table sees it: true = shown, false = hidden,
// unset = Foundry's default.
const ENTRYLESS_SHOWN_FLAG = 'shownOnTable';

function visibilityTarget(noteDoc) {
  return noteDoc?.page ?? noteDoc?.entry ?? null;
}

function isEntrylessShown(noteDoc) {
  return noteDoc?.getFlag?.(MODULE_ID, ENTRYLESS_SHOWN_FLAG) === true;
}

/** Whether players currently see this note's icon (for the HUD state). */
function isShownToPlayers(noteDoc) {
  const target = visibilityTarget(noteDoc);
  if (!target) return isEntrylessShown(noteDoc);
  const LEVELS = CONST.DOCUMENT_OWNERSHIP_LEVELS;
  return (target.ownership?.default ?? LEVELS.NONE) >= LEVELS.OBSERVER;
}

function buildNoteHUDClass() {
  const Base = foundry.applications.hud.BasePlaceableHUD;
  const HMixin = foundry.applications.api.HandlebarsApplicationMixin;

  class NoteHUD extends HMixin(Base) {
    static async _onToggleVisibility(event) {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      const target = visibilityTarget(this.document);
      if (!target) {
        try {
          await this.document.setFlag(MODULE_ID, ENTRYLESS_SHOWN_FLAG, !isEntrylessShown(this.document));
        } catch (e) {
          console.error(`[${MODULE_ID}] Visibility update failed`, e);
          return;
        }
        this.render();
        return;
      }
      const LEVELS = CONST.DOCUMENT_OWNERSHIP_LEVELS;
      const ownership = foundry.utils.deepClone(target.ownership ?? {});
      const current = ownership.default ?? LEVELS.NONE;
      const isHidden = current < LEVELS.OBSERVER;
      ownership.default = isHidden ? LEVELS.OBSERVER : LEVELS.NONE;
      try {
        await target.update({ ownership });
      } catch (e) {
        console.error(`[${MODULE_ID}] Visibility update failed`, e);
        return;
      }
      this.render();
    }

    static DEFAULT_OPTIONS = {
      id: 'note-hud-{id}',
      classes: ['placeable-hud', 'table-mode-note-hud'],
      actions: {
        visibility: NoteHUD._onToggleVisibility
      }
    };

    static PARTS = {
      form: {
        template: `modules/${MODULE_ID}/src/templates/note-hud.html`,
        root: true
      }
    };

    async _prepareContext() {
      const isHidden = !isShownToPlayers(this.document);
      return {
        id: this.id,
        appId: this.appId,
        isGM: game.user.isGM,
        visibilityClass: isHidden ? 'active' : ''
      };
    }

    _updatePosition(position) {
      const out = super._updatePosition?.(position) ?? position;
      const iconSize = this.document?.iconSize ?? 40;
      // Place HUD overlapping the upper-left of the note icon. Wrapper has
      // pointer-events:none so the note remains right-clickable underneath.
      if (typeof out.left === 'number') out.left -= iconSize / 2;
      if (typeof out.top === 'number') out.top -= iconSize / 2;
      return out;
    }
  }

  return NoteHUD;
}

export function installNoteHud() {
  const NoteCls = foundry.canvas.placeables.Note;

  NoteCls.prototype._canHUD = function () {
    return game.user.isGM;
  };

  // Entry-less notes: honour our flag for players. Shown notes still obey
  // fog of war and token vision the way Foundry treats linked notes.
  const baseIsVisible = Object.getOwnPropertyDescriptor(NoteCls.prototype, 'isVisible')?.get;
  if (baseIsVisible) {
    Object.defineProperty(NoteCls.prototype, 'isVisible', {
      configurable: true,
      get() {
        const doc = this.document;
        const flag = doc?.getFlag?.(MODULE_ID, ENTRYLESS_SHOWN_FLAG);
        if (game.user.isGM || this.isPreview || visibilityTarget(doc) || typeof flag !== 'boolean') {
          return baseIsVisible.call(this);
        }
        if (!flag || this.isFilteredOut) return false;
        if (!canvas.visibility?.tokenVision || doc.global) return true;
        const point = { x: doc.x, y: doc.y };
        const tolerance = doc.iconSize / 4;
        return canvas.fog.isPointExplored(point) || canvas.visibility.testVisibility(point, { tolerance, object: this });
      }
    });
  }

  // Flag changes don't trigger Foundry's visibility refresh on their own.
  Hooks.on('updateNote', (doc, change) => {
    if (!foundry.utils.hasProperty(change, `flags.${MODULE_ID}.${ENTRYLESS_SHOWN_FLAG}`)) return;
    doc.object?.renderFlags?.set({ refreshState: true });
  });

  // Default Foundry _onClickRight assumes layer.hud is non-null. On some V13
  // builds NotesLayer.hud returns null, which crashes the default impl. Bind
  // canvas.hud.note ourselves to bypass the layer indirection.
  // We must preventDefault + stopPropagation, otherwise V13's right-button
  // pan-drag gesture continues and the canvas drags around even after our
  // handler runs.
  const handleRight = function (event) {
    if (!this._canHUD?.(game.user, event)) return;
    const hud = canvas?.hud?.note;
    if (!hud) return;
    if (hud.object === this) {
      (hud.close ?? hud.clear).call(hud);
    } else {
      hud.bind(this);
    }
    event?.preventDefault?.();
    event?.stopPropagation?.();
    if (event?.data?.originalEvent) {
      event.data.originalEvent.preventDefault?.();
      event.data.originalEvent.stopPropagation?.();
    }
    return false;
  };
  NoteCls.prototype._onClickRight = handleRight;
  NoteCls.prototype._onClickRight2 = handleRight;
}

export function onCanvasReady() {
  if (!canvas?.hud || canvas.hud.note) return;
  if (!NoteHUDClass) NoteHUDClass = buildNoteHUDClass();
  if (!NoteHUDClass) return;
  try {
    canvas.hud.note = new NoteHUDClass();
  } catch (e) {
    console.error(`[${MODULE_ID}] Failed to instantiate NoteHUD`, e);
  }
}

/**
 * Toolbar action: toggle visibility of every map note on the current scene.
 * Mirrors the per-note semantics — updates the linked page (or entry) ownership.
 * If any target is visible, hides all. Otherwise shows all.
 */
export async function toggleAllVisibility() {
  if (!game.user.isGM) return;
  const notes = canvas?.notes?.placeables ?? [];
  if (!notes.length) {
    ui.notifications.info(game.i18n.localize('TABLE_MODE.Notifications.NoNotes'));
    return;
  }

  const targets = new Map();
  const entryless = [];
  for (const n of notes) {
    const t = visibilityTarget(n.document);
    if (!t) entryless.push(n.document);
    else if (!targets.has(t.id)) targets.set(t.id, t);
  }

  if (!targets.size && !entryless.length) {
    ui.notifications.warn(game.i18n.localize('TABLE_MODE.Notifications.NoLinkedEntries'));
    return;
  }

  const LEVELS = CONST.DOCUMENT_OWNERSHIP_LEVELS;
  const anyVisible = [...targets.values()].some(
    t => (t.ownership?.default ?? LEVELS.NONE) >= LEVELS.OBSERVER
  ) || entryless.some(isEntrylessShown);
  const newLevel = anyVisible ? LEVELS.NONE : LEVELS.OBSERVER;

  try {
    await Promise.all([...targets.values()].map(t => {
      const ownership = foundry.utils.deepClone(t.ownership ?? {});
      ownership.default = newLevel;
      return t.update({ ownership });
    }));
    if (entryless.length) {
      await canvas.scene.updateEmbeddedDocuments('Note', entryless.map(d => ({
        _id: d.id, [`flags.${MODULE_ID}.${ENTRYLESS_SHOWN_FLAG}`]: !anyVisible
      })));
    }
  } catch (e) {
    console.error(`[${MODULE_ID}] Bulk visibility toggle failed`, e);
    ui.notifications.error(game.i18n.localize('TABLE_MODE.Notifications.BulkToggleFailed'));
    return;
  }

  const key = anyVisible ? 'TABLE_MODE.Notifications.NotesHidden' : 'TABLE_MODE.Notifications.NotesShown';
  ui.notifications.info(game.i18n.format(key, { count: targets.size + entryless.length }));

  if (canvas.hud.note?.rendered) canvas.hud.note.render();
}
