import { MODULE_ID } from './socket-protocol.js';
import { TOKEN_MENU_ITEMS, HIDEABLE_TOOLS } from './customize-lists.js';

/**
 * Settings → Table Mode → Customize… : two lists of checkboxes — what the
 * token menu shows, and which Foundry tools are hidden for the GM.
 */
export class CustomizeSettings extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: 'table-mode-customize',
    tag: 'form',
    window: { title: 'TABLE_MODE.Customize.Title', icon: 'fas fa-list-check' },
    position: { width: 420, height: 'auto' },
    form: { handler: CustomizeSettings.#onSubmit, closeOnSubmit: true }
  };

  async _renderHTML() {
    const menu = game.settings.get(MODULE_ID, 'tokenMenuItems') ?? {};
    const hidden = game.settings.get(MODULE_ID, 'hiddenTools') ?? {};
    const box = (group, key, checked, label) => `
      <label class="table-mode-check">
        <input type="checkbox" name="${group}.${key}" ${checked ? 'checked' : ''}> ${label}
      </label>`;
    const menuBoxes = TOKEN_MENU_ITEMS.map(i =>
      box('menu', i.key, menu[i.key] ?? i.on, game.i18n.localize(`TABLE_MODE.Customize.Menu.${i.key}`))).join('');
    const hideBoxes = (kind) => HIDEABLE_TOOLS.filter(i => i.kind === kind).map(i =>
      box('hide', i.key, hidden[i.key] ?? i.on, game.i18n.localize(`TABLE_MODE.Customize.Hide.${i.key}`))).join('');
    return `
      <fieldset><legend>${game.i18n.localize('TABLE_MODE.Customize.MenuLegend')}</legend>
        <div class="table-mode-check-grid">${menuBoxes}</div></fieldset>
      <fieldset><legend>${game.i18n.localize('TABLE_MODE.Customize.HideControlsLegend')}</legend>
        <div class="table-mode-check-grid">${hideBoxes('control')}</div></fieldset>
      <fieldset><legend>${game.i18n.localize('TABLE_MODE.Customize.HideTabsLegend')}</legend>
        <div class="table-mode-check-grid">${hideBoxes('tab')}</div></fieldset>
      <footer class="form-footer"><button type="submit"><i class="fas fa-save"></i> ${game.i18n.localize('TABLE_MODE.Settings.Advanced.Save')}</button></footer>`;
  }

  _replaceHTML(html, content) {
    content.innerHTML = html;
  }

  static async #onSubmit(_event, form) {
    const read = (group, items) => Object.fromEntries(items.map(i =>
      [i.key, !!form.querySelector(`[name="${group}.${i.key}"]`)?.checked]));
    await game.settings.set(MODULE_ID, 'tokenMenuItems', read('menu', TOKEN_MENU_ITEMS));
    await game.settings.set(MODULE_ID, 'hiddenTools', read('hide', HIDEABLE_TOOLS));
  }
}
