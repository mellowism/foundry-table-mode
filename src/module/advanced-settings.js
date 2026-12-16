import { MODULE_ID } from './socket-protocol.js';

// Set-once or troubleshooting settings, kept out of the main settings list.
const ADVANCED_KEYS = [
  'trimUnusedTools',
  'defaultHiddenTokens',
  'embedClipHostChrome',
  'vttAspect',
  'animationDuration',
  'preserveSelectors'
];

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

/** Settings → Table Mode → Advanced… : a small form over ADVANCED_KEYS. */
export class AdvancedSettings extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: 'table-mode-advanced-settings',
    tag: 'form',
    window: { title: 'TABLE_MODE.Settings.Advanced.Name', icon: 'fas fa-sliders' },
    position: { width: 460, height: 'auto' },
    form: {
      handler: AdvancedSettings.#onSubmit,
      closeOnSubmit: true
    }
  };

  async _renderHTML() {
    const rows = ADVANCED_KEYS.map((key) => {
      const cfg = game.settings.settings.get(`${MODULE_ID}.${key}`);
      if (!cfg) return '';
      const value = game.settings.get(MODULE_ID, key);
      const name = escapeHtml(game.i18n.localize(cfg.name ?? key));
      const hint = cfg.hint ? `<p class="hint">${escapeHtml(game.i18n.localize(cfg.hint))}</p>` : '';
      let input;
      if (cfg.type === Boolean) {
        input = `<input type="checkbox" name="${key}" ${value ? 'checked' : ''}>`;
      } else if (cfg.choices) {
        const opts = Object.entries(cfg.choices).map(([v, label]) =>
          `<option value="${escapeHtml(v)}" ${String(v) === String(value) ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('');
        input = `<select name="${key}">${opts}</select>`;
      } else if (cfg.type === Number) {
        input = `<input type="number" name="${key}" value="${escapeHtml(value)}">`;
      } else {
        input = `<input type="text" name="${key}" value="${escapeHtml(value)}">`;
      }
      return `<div class="form-group"><label>${name}</label><div class="form-fields">${input}</div>${hint}</div>`;
    }).join('');
    return `${rows}<footer class="form-footer"><button type="submit"><i class="fas fa-save"></i> ${game.i18n.localize('TABLE_MODE.Settings.Advanced.Save')}</button></footer>`;
  }

  _replaceHTML(html, content) {
    content.innerHTML = html;
  }

  static async #onSubmit(_event, _form, formData) {
    const data = formData.object;
    for (const key of ADVANCED_KEYS) {
      const cfg = game.settings.settings.get(`${MODULE_ID}.${key}`);
      if (!cfg) continue;
      let value = data[key];
      if (cfg.type === Boolean) value = !!value;
      else if (cfg.type === Number) value = Number(value);
      if (value === game.settings.get(MODULE_ID, key)) continue;
      await game.settings.set(MODULE_ID, key, value);
    }
  }
}
