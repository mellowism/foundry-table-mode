import { MODULE_ID } from './socket-protocol.js';
import { setPartyMarkerSource } from './fog-brush.js';
import { TOKEN_MENU_ITEMS } from './customize-lists.js';

/**
 * Token menu (GM): right-click a token for a clear list of the actions used
 * at the table, instead of Foundry's small icon HUD. Alt + right-click
 * still opens Foundry's own HUD. Which entries show is chosen under
 * Settings → Table Mode → Customize… (`tokenMenuItems`).
 */

const VTT_HIDDEN_FLAG = 'vttHidden';
const MENU_ID = 'table-mode-token-menu';

const TORCH_LIGHT = {
  bright: 20,
  dim: 40,
  color: '#ff9b42',
  alpha: 0.35,
  animation: { type: 'torch', speed: 3, intensity: 3 }
};

function t(key, data) {
  const k = `TABLE_MODE.TokenMenu.${key}`;
  return data ? game.i18n.format(k, data) : game.i18n.localize(k);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

function enabledItems() {
  let chosen = {};
  try {
    chosen = game.settings.get(MODULE_ID, 'tokenMenuItems') ?? {};
  } catch (_) { /* before settings register */ }
  return TOKEN_MENU_ITEMS.filter(i => chosen[i.key] ?? i.on).map(i => i.key);
}

/**
 * Tokens an action applies to: the clicked one, plus every other
 * controlled token when the clicked one is part of the selection.
 */
function selectionFor(token) {
  const controlled = canvas.tokens?.controlled ?? [];
  return controlled.includes(token) ? controlled : [token];
}

/* ------------------------------------------------------------------ */
/* Menu model                                                          */
/* ------------------------------------------------------------------ */

function buildEntries(token) {
  const doc = token.document;
  const actor = token.actor;
  const entries = [];
  for (const key of enabledItems()) {
    switch (key) {
      case 'tv': {
        const hidden = !!doc.getFlag(MODULE_ID, VTT_HIDDEN_FLAG);
        entries.push({
          icon: hidden ? 'fa-tv' : 'fa-tv-retro', label: hidden ? t('ShowOnTv') : t('HideOnTv'),
          active: !hidden,
          run: () => Promise.all(selectionFor(token).map(tk => tk.document.setFlag(MODULE_ID, VTT_HIDDEN_FLAG, !hidden)))
        });
        break;
      }
      case 'hidden':
        entries.push({
          icon: doc.hidden ? 'fa-eye' : 'fa-eye-slash', label: doc.hidden ? t('ShowToPlayers') : t('HideFromPlayers'),
          run: () => Promise.all(selectionFor(token).map(tk => tk.document.update({ hidden: !doc.hidden })))
        });
        break;
      case 'hp': {
        const hp = actor?.system?.attributes?.hp;
        if (!hp || !Number.isFinite(Number(hp.max))) break;
        const temp = Number(hp.temp) > 0 ? ` (+${hp.temp})` : '';
        entries.push({
          icon: 'fa-heart', label: `HP ${hp.value}/${hp.max}${temp}`,
          input: { placeholder: t('HpPlaceholder'), apply: (v) => applyHp(token, v) }
        });
        break;
      }
      case 'conditions':
        if (!actor) break;
        entries.push({ icon: 'fa-bolt', label: t('Conditions'), submenu: () => conditionEntries(token), filter: true });
        break;
      case 'spells': {
        // Mellow Spell Launcher's palette (id until 0.8.4: foundry-spell-launcher); its own button sits in the token HUD this menu replaces.
        const launcher = ['mellow-spell-launcher', 'foundry-spell-launcher'].map(id => game.modules.get(id)).find(m => m?.active);
        const api = launcher?.api ?? null;
        if (!api?.openPalette || !actor?.items?.some(i => i.type === 'spell')) break;
        entries.push({ icon: 'fa-wand-sparkles', label: t('Spells'), run: () => api.openPalette(token, menuPosition()) });
        break;
      }
      case 'target': {
        const targeted = token.isTargeted ?? token.targeted?.has(game.user);
        entries.push({
          icon: 'fa-bullseye', label: targeted ? t('Untarget') : t('Target'), active: targeted,
          run: () => token.setTarget(!targeted, { releaseOthers: false })
        });
        break;
      }
      case 'combat': {
        const inCombat = doc.inCombat;
        entries.push({
          icon: 'fa-swords', label: inCombat ? t('RemoveFromCombat') : t('AddToCombat'), active: inCombat,
          run: () => Promise.all(selectionFor(token).map(tk => tk.document.toggleCombatant({ active: !inCombat })))
        });
        break;
      }
      case 'light': {
        const lit = (doc.light?.bright ?? 0) > 0 || (doc.light?.dim ?? 0) > 0;
        entries.push({
          icon: 'fa-fire', label: lit ? t('LightOff') : t('LightOn'), active: lit,
          run: () => Promise.all(selectionFor(token).map(tk => toggleTorch(tk.document, !lit)))
        });
        break;
      }
      case 'movement': {
        const actions = CONFIG.Token?.movement?.actions;
        if (!actions) break;
        const current = actions[doc.movementAction];
        entries.push({
          icon: 'fa-person-running',
          label: `${t('Movement')}: ${game.i18n.localize(current?.label ?? doc.movementAction ?? '')}`,
          submenu: () => movementEntries(token)
        });
        break;
      }
      case 'elevation':
        entries.push({
          icon: 'fa-arrows-up-down', label: `${t('Elevation')}: ${doc.elevation ?? 0}`,
          input: { placeholder: String(doc.elevation ?? 0), apply: (v) => doc.update({ elevation: Number(v) || 0 }) }
        });
        break;
      case 'sheet':
        if (!actor) break;
        entries.push({ icon: 'fa-id-card', label: t('OpenSheet'), run: () => actor.sheet?.render(true) });
        break;
      case 'configure':
        entries.push({ icon: 'fa-gear', label: t('ConfigureToken'), run: () => doc.sheet?.render(true) });
        break;
      case 'partyMarker':
        if (!doc.actorId) break;
        entries.push({ icon: 'fa-map-pin', label: t('UseAsPartyMarker'), run: () => setPartyMarkerSource(doc.actorId) });
        break;
      case 'delete':
        entries.push({ icon: 'fa-trash', label: t('Delete'), danger: true, run: () => deleteTokens(selectionFor(token)) });
        break;
    }
  }
  return entries;
}

function conditionEntries(token) {
  const actor = token.actor;
  return (CONFIG.statusEffects ?? [])
    .filter(e => e.id && e.hud !== false)
    .map(e => {
      const active = actor?.statuses?.has(e.id) ?? token.document.hasStatusEffect?.(e.id);
      return {
        img: e.img ?? e.icon, label: game.i18n.localize(e.name ?? e.label ?? e.id), active,
        keepOpen: true,
        run: () => actor?.toggleStatusEffect(e.id)
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
}

function movementEntries(token) {
  const doc = token.document;
  const actions = CONFIG.Token?.movement?.actions ?? {};
  return Object.entries(actions)
    .filter(([, a]) => {
      try { return a.canSelect ? a.canSelect(doc) !== false : true; } catch (_) { return true; }
    })
    .map(([id, a]) => ({
      icon: (a.icon ?? 'fa-person-walking').replace(/^fa-solid\s+/, ''),
      label: game.i18n.localize(a.label ?? id),
      active: doc.movementAction === id,
      run: () => doc.update({ movementAction: id })
    }));
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

/** "-7" or "7" = 7 damage, "+5" = heal 5. Uses dnd5e's own damage rules (temp HP first). */
async function applyHp(token, raw) {
  const text = String(raw ?? '').trim();
  if (!text) return;
  const n = Number(text.replace(/^\+/, ''));
  if (!Number.isFinite(n) || n === 0) return;
  const amount = text.startsWith('+') ? -Math.abs(n) : Math.abs(n);
  const actor = token.actor;
  if (typeof actor?.applyDamage === 'function') return actor.applyDamage(amount);
  const hp = actor?.system?.attributes?.hp;
  if (hp) return actor.update({ 'system.attributes.hp.value': Math.max(0, Math.min(hp.max, hp.value - amount)) });
}

/** Torch: warm flickering 20/40 ft light on the token, or no light. */
function toggleTorch(doc, on) {
  return doc.update({ light: on ? TORCH_LIGHT : { bright: 0, dim: 0 } });
}

async function deleteTokens(tokens) {
  const names = tokens.map(tk => tk.document.name).join(', ');
  const ok = await foundry.applications.api.DialogV2.confirm({
    window: { title: t('Delete') },
    content: `<p>${escapeHtml(t('DeleteConfirm', { names }))}</p>`,
    rejectClose: false
  });
  if (!ok) return;
  await canvas.scene.deleteEmbeddedDocuments('Token', tokens.map(tk => tk.id));
}

// Injected from the (versioned) JS bundle rather than the module stylesheet,
// whose fixed URL can be served stale by the CDN after an update.
const MENU_CSS = `
#${MENU_ID} { position: fixed; z-index: 10000; min-width: 230px; max-width: 320px;
  background: rgba(22, 20, 26, 0.97); border: 1px solid #5a5060; border-radius: 6px;
  box-shadow: 0 6px 24px rgba(0,0,0,0.6); color: #e8e2d8; font-size: 14px; padding: 4px 0; user-select: none; }
#${MENU_ID} .tm-title { padding: 6px 12px 7px; font-weight: 700; color: #f0c674; border-bottom: 1px solid #3a3440;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#${MENU_ID} .tm-list { list-style: none; margin: 0; padding: 4px 0; }
#${MENU_ID} .tm-sub { position: absolute; min-width: 210px; max-height: 60vh; overflow-y: auto;
  background: rgba(22, 20, 26, 0.97); border: 1px solid #5a5060; border-radius: 6px; box-shadow: 0 6px 24px rgba(0,0,0,0.6); }
#${MENU_ID} .tm-entry { display: flex; align-items: center; gap: 10px; height: 34px; padding: 0 12px; cursor: pointer; }
#${MENU_ID} .tm-entry:hover, #${MENU_ID} .tm-entry.open { background: rgba(240, 198, 116, 0.15); }
#${MENU_ID} .tm-entry.active .tm-label { color: #f0c674; }
#${MENU_ID} .tm-entry.danger { color: #e07a6a; }
#${MENU_ID} .tm-icon { width: 20px; text-align: center; flex: 0 0 20px; }
#${MENU_ID} img.tm-icon { height: 20px; border: 0; object-fit: contain; }
#${MENU_ID} .tm-label { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#${MENU_ID} .tm-input { width: 70px; height: 24px; padding: 0 6px; background: #111; border: 1px solid #5a5060;
  border-radius: 3px; color: #fff; font-size: 13px; text-align: right; }
#${MENU_ID} .tm-check, #${MENU_ID} .tm-chevron { opacity: 0.8; font-size: 12px; }
#${MENU_ID} .tm-filter { position: sticky; top: 0; z-index: 1; padding: 6px 8px; background: rgba(22, 20, 26, 0.98); border-bottom: 1px solid #3a3440; }
#${MENU_ID} .tm-filter input { width: 100%; height: 28px; box-sizing: border-box; padding: 0 8px; background: #111; border: 1px solid #5a5060;
  border-radius: 3px; color: #fff; font-size: 13px; }
.table-mode-check-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; }
.table-mode-check { display: flex; align-items: center; gap: 6px; }
`;

function ensureMenuStyle() {
  if (document.getElementById(`${MENU_ID}-style`)) return;
  const style = document.createElement('style');
  style.id = `${MENU_ID}-style`;
  style.textContent = MENU_CSS;
  document.head.appendChild(style);
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

let openMenu = null;

/** Screen position just right of the open menu, for windows opened from it. */
function menuPosition() {
  const rect = openMenu?.el.getBoundingClientRect();
  return rect ? { left: rect.right + 8, top: rect.top } : undefined;
}

export function closeTokenMenu() {
  if (!openMenu) return;
  openMenu.cleanup();
  openMenu.el.remove();
  openMenu = null;
}

function entryHtml(e, i) {
  const icon = e.img
    ? `<img class="tm-icon" src="${escapeHtml(e.img)}" alt="">`
    : `<i class="tm-icon fas ${escapeHtml(e.icon ?? '')}"></i>`;
  const cls = ['tm-entry', e.active ? 'active' : '', e.danger ? 'danger' : '', e.submenu ? 'has-sub' : ''].filter(Boolean).join(' ');
  const input = e.input
    ? `<input class="tm-input" type="text" inputmode="numeric" placeholder="${escapeHtml(e.input.placeholder)}">`
    : '';
  const chevron = e.submenu ? '<i class="tm-chevron fas fa-chevron-right"></i>' : '';
  const check = e.active && !e.submenu ? '<i class="tm-check fas fa-check"></i>' : '';
  return `<li class="${cls}" data-index="${i}">${icon}<span class="tm-label">${escapeHtml(e.label)}</span>${input}${check}${chevron}</li>`;
}

function renderList(container, entries, onDone, { isSub = false } = {}) {
  container.innerHTML = entries.map(entryHtml).join('');
  container.querySelectorAll('.tm-entry').forEach(li => {
    const entry = entries[Number(li.dataset.index)];
    if (entry.input) {
      const input = li.querySelector('.tm-input');
      li.addEventListener('click', () => input.focus());
      input.addEventListener('keydown', async (ev) => {
        if (ev.key === 'Escape') return closeTokenMenu();
        if (ev.key !== 'Enter') return;
        ev.preventDefault();
        try { await entry.input.apply(input.value); } catch (e) { console.error(`[${MODULE_ID}] token menu`, e); }
        onDone();
      });
      return;
    }
    if (entry.submenu) {
      li.addEventListener('click', () => openSubmenu(li, entry));
      li.addEventListener('pointerenter', () => openSubmenu(li, entry));
      return;
    }
    // Only main-list entries close an open submenu; entries inside it must not.
    if (!isSub) li.addEventListener('pointerenter', () => closeSubmenu());
    li.addEventListener('click', async () => {
      try { await entry.run?.(); } catch (e) { console.error(`[${MODULE_ID}] token menu`, e); }
      if (entry.keepOpen) {
        entry.active = !entry.active;
        li.classList.toggle('active', entry.active);
        li.querySelector('.tm-check')?.remove();
        if (entry.active) li.insertAdjacentHTML('beforeend', '<i class="tm-check fas fa-check"></i>');
      } else {
        onDone();
      }
    });
  });
}

function closeSubmenu() {
  openMenu?.el.querySelector('.tm-sub')?.remove();
  openMenu?.el.querySelectorAll('.tm-entry.open').forEach(li => li.classList.remove('open'));
}

function openSubmenu(li, entry) {
  if (li.classList.contains('open')) return;
  closeSubmenu();
  li.classList.add('open');
  const sub = document.createElement('ul');
  sub.className = 'tm-list tm-sub';
  openMenu.el.appendChild(sub);
  renderList(sub, entry.submenu(), closeTokenMenu, { isSub: true });
  const filter = entry.filter ? addFilter(sub) : null;
  // Beside the parent entry; flip to the left when there is no room.
  const menuRect = openMenu.el.getBoundingClientRect();
  const liRect = li.getBoundingClientRect();
  const subRect = sub.getBoundingClientRect();
  const left = menuRect.right + subRect.width + 8 > window.innerWidth ? -subRect.width - 4 : menuRect.width + 4;
  const top = Math.min(liRect.top - menuRect.top, window.innerHeight - menuRect.top - subRect.height - 8);
  sub.style.left = `${left}px`;
  sub.style.top = `${Math.max(-menuRect.top + 8, top)}px`;
  filter?.focus({ preventScroll: true });
}

/** A "Filter…" field on top of a long submenu: type to narrow it, Enter toggles the first match. */
function addFilter(sub) {
  const li = document.createElement('li');
  li.className = 'tm-filter';
  li.innerHTML = `<input type="text" placeholder="${escapeHtml(t('Filter'))}" aria-label="${escapeHtml(t('Filter'))}">`;
  sub.prepend(li);
  const input = li.querySelector('input');
  const entries = () => [...sub.querySelectorAll('.tm-entry')];
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    for (const e of entries()) {
      const label = e.querySelector('.tm-label')?.textContent.toLowerCase() ?? '';
      e.style.display = !q || label.includes(q) ? '' : 'none';
    }
  });
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); closeTokenMenu(); return; }
    if (ev.key !== 'Enter') return;
    ev.preventDefault();
    entries().find(e => e.style.display !== 'none')?.click();
    input.select();
  });
  return input;
}

function showTokenMenu(token, x, y) {
  closeTokenMenu();
  const entries = buildEntries(token);
  if (!entries.length) return;
  const el = document.createElement('div');
  el.id = MENU_ID;
  el.innerHTML = `<div class="tm-title">${escapeHtml(token.document.name)}</div><ul class="tm-list tm-main"></ul>`;
  document.body.appendChild(el);
  renderList(el.querySelector('.tm-main'), entries, closeTokenMenu);

  const rect = el.getBoundingClientRect();
  el.style.left = `${Math.min(x, window.innerWidth - rect.width - 8)}px`;
  el.style.top = `${Math.min(y, window.innerHeight - rect.height - 8)}px`;

  const onPointerDown = (ev) => { if (!el.contains(ev.target)) closeTokenMenu(); };
  const onKey = (ev) => { if (ev.key === 'Escape') closeTokenMenu(); };
  const panHook = Hooks.on('canvasPan', () => closeTokenMenu());
  const deleteHook = Hooks.on('deleteToken', (doc) => { if (doc.id === token.id) closeTokenMenu(); });
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKey, true);
  openMenu = {
    el,
    cleanup: () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKey, true);
      Hooks.off('canvasPan', panHook);
      Hooks.off('deleteToken', deleteHook);
    }
  };
}

/**
 * Replace the GM's token right-click with the token menu. Alt + right-click
 * (and any non-GM user) keeps Foundry's own HUD.
 */
export function installTokenMenu() {
  ensureMenuStyle();
  const TokenCls = foundry.canvas.placeables.Token;
  const original = TokenCls.prototype._onClickRight;
  TokenCls.prototype._onClickRight = function (event) {
    if (!game.user?.isGM || event?.altKey || !enabledItems().length) return original.call(this, event);
    if (!this.controlled) this.control({ releaseOthers: !event?.shiftKey });
    if (this.hasActiveHUD) this.layer.hud.close();
    const x = event?.clientX ?? event?.data?.originalEvent?.clientX ?? 0;
    const y = event?.clientY ?? event?.data?.originalEvent?.clientY ?? 0;
    showTokenMenu(this, x, y);
    event?.stopPropagation?.();
  };
}
