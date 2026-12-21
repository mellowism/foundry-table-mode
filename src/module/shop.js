import { MODULE_ID } from './socket-protocol.js';
import { showOnTv, isOnTv, currentShow, addHeaderButton, menuEntry, sortedPages, currentPageId } from './tv-show.js';

/**
 * Shops: a journal text page you make a shop. The page keeps its text (your notes);
 * the shop is data on the page — wares, quantity, price, markup, shopkeeper — edited in
 * a panel under the page (GM only) and shown on the TV as a price board.
 *
 *   flags.foundry-table-mode.shop = {
 *     markup: 0,                                   // % on top of item prices
 *     keeper: { uuid, img, name } | null,          // an actor, or just a picture
 *     items: [{ uuid, qty: 1, price: '' }]         // price '' = automatic
 *   }
 *
 * Automatic price: the item's own price, else by rarity (DMG 2024: common 100,
 * uncommon 400, rare 4 000, very rare 40 000, legendary 200 000 gp; potions and
 * scrolls half). A written price ("300 gp", "5 sp", "12") is final: no markup.
 */

const tt = (key, data) => (data ? game.i18n.format(`TABLE_MODE.Shop.${key}`, data) : game.i18n.localize(`TABLE_MODE.Shop.${key}`));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (x) => foundry.utils.deepClone(x);
// Prices, coins, rarity and item types below are dnd5e's. Other systems get no shop UI.
const isDnd5e = () => game.system?.id === 'dnd5e';

const COIN_CP = { pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 };
const RARITY_GP = { common: 100, uncommon: 400, rare: 4000, veryRare: 40000, legendary: 200000 };
const RARITY_ORDER = ['', 'common', 'uncommon', 'rare', 'veryRare', 'legendary', 'artifact'];
const HALF_PRICE = ['potion', 'scroll', 'ammo', 'poison'];

/* ---------- data ---------- */

export function getShop(page) {
  const s = page?.getFlag?.(MODULE_ID, 'shop');
  if (!s || typeof s !== 'object') return null;
  return {
    markup: Number.isFinite(Number(s.markup)) ? Number(s.markup) : 0,
    keeper: s.keeper && (s.keeper.uuid || s.keeper.img) ? { uuid: s.keeper.uuid ?? '', img: s.keeper.img ?? '', name: s.keeper.name ?? '' } : null,
    items: (Array.isArray(s.items) ? s.items : []).filter(i => i?.uuid)
      .map(i => ({ uuid: i.uuid, qty: Math.max(0, Math.round(Number(i.qty ?? 1))) || 0, price: String(i.price ?? '').trim() }))
  };
}

export const isShopPage = (page) => page?.type === 'text' && !!getShop(page);

function saveShop(page, shop) {
  return page.setFlag(MODULE_ID, 'shop', clone(shop));
}

/** Make a page a shop. Item links already in its text become the first wares; the first actor link or picture the shopkeeper. */
export async function makeShop(page) {
  if (!page || page.type !== 'text') return;
  const content = page.text?.content ?? '';
  const uuids = [...content.matchAll(/@UUID\[([^\]]+)\]/g)].map(m => m[1]);
  const items = [];
  let keeper = null;
  for (const uuid of [...new Set(uuids)]) {
    let d = null;
    try { d = await fromUuid(uuid); } catch (_) { d = null; }
    if (d?.documentName === 'Item') items.push({ uuid, qty: 1, price: '' });
    else if (!keeper && d?.documentName === 'Actor') keeper = { uuid, img: d.img, name: d.name };
  }
  if (!keeper) {
    const img = content.match(/<img[^>]+src="([^"]+)"/i)?.[1];
    if (img) keeper = { uuid: '', img, name: '' };
  }
  await saveShop(page, { markup: 0, keeper, items });
}

export async function unmakeShop(page) {
  await page?.unsetFlag?.(MODULE_ID, 'shop');
}

/** A new page "Shop" in a journal, already a shop, opened on that page. */
export async function addShopPage(journal) {
  if (!journal) return;
  const [page] = await journal.createEmbeddedDocuments('JournalEntryPage', [{
    name: tt('NewPage'), type: 'text', text: { content: '' },
    sort: (sortedPages(journal).at(-1)?.sort ?? 0) + 100000,
    flags: { [MODULE_ID]: { shop: { markup: 0, keeper: null, items: [] } } }
  }]);
  journal.sheet?.render(true, { pageId: page?.id });
}

/* ---------- prices ---------- */

/** "300 gp", "5 sp", "1,5 gp", "12" (gp) → copper; null when it isn't a price. */
export function parsePrice(text) {
  const m = String(text ?? '').trim().match(/^(\d+(?:[.,]\d+)?)\s*(pp|gp|ep|sp|cp)?$/i);
  if (!m) return null;
  return Math.round(Number(m[1].replace(',', '.')) * COIN_CP[(m[2] ?? 'gp').toLowerCase()]);
}

/** "16 gp 5 sp" from copper; at most two coins. */
export function formatPrice(cp) {
  if (!cp) return '';
  const parts = [];
  let rest = Math.round(cp);
  for (const [coin, value] of [['gp', 100], ['sp', 10], ['cp', 1]]) {
    const n = Math.floor(rest / value);
    if (n) parts.push(`${n} ${coin}`);
    rest -= n * value;
  }
  return parts.slice(0, 2).join(' ');
}

/** { cp, source: 'written'|'item'|'rarity'|'' } for one ware. */
export function priceOf(item, written, markup) {
  const own = parsePrice(written);
  if (own !== null) return { cp: own, source: 'written' };
  const factor = 1 + (Number(markup) || 0) / 100;
  const p = item?.system?.price;
  const base = (Number(p?.value) || 0) * (COIN_CP[p?.denomination] ?? 100);
  if (base > 0) return { cp: Math.round(base * factor), source: 'item' };
  const gp = RARITY_GP[item?.system?.rarity];
  if (gp) {
    const half = item.type === 'consumable' && HALF_PRICE.includes(item.system?.type?.value);
    return { cp: Math.round(gp * 100 * (half ? 0.5 : 1) * factor), source: 'rarity' };
  }
  return { cp: 0, source: '' };
}

async function resolveWares(shop) {
  const out = [];
  for (const w of shop.items) {
    let item = null;
    try { item = await fromUuid(w.uuid); } catch (_) { item = null; }
    const { cp, source } = priceOf(item, w.price, shop.markup);
    out.push({ ...w, item, name: item?.name ?? w.uuid, img: item?.img ?? 'icons/svg/item-bag.svg', cp, source, missing: !item });
  }
  return out;
}

/* ---------- on the TV ---------- */

export async function showShop(page, { toggle = true } = {}) {
  const shop = getShop(page);
  if (!shop) return;
  const wares = await resolveWares(shop);
  const keeper = shop.keeper?.uuid ? (await fromUuid(shop.keeper.uuid).catch(() => null)) : null;
  const payload = {
    kind: 'shop',
    name: shopName(page),
    img: keeper?.img ?? shop.keeper?.img ?? '',
    keeper: keeper?.name ?? shop.keeper?.name ?? '',
    items: wares.filter(w => !w.missing && w.qty > 0).map(w => ({ name: w.name, img: w.img, price: formatPrice(w.cp), qty: w.qty > 1 ? w.qty : 0 }))
  };
  showOnTv({ key: `shop:${page.uuid}`, title: payload.name, shopPageUuid: page.uuid, itemUuids: shop.items.map(i => i.uuid), payload }, { toggle });
}

/** The page's name ("Dewdrop Apothecary:" → "Dewdrop Apothecary"); a page still called "Shop" uses the journal's name. */
function shopName(page) {
  const trim = (s) => String(s ?? '').replace(/[:\s]+$/, '').trim();
  const name = trim(page.name);
  return !name || name === tt('NewPage') ? trim(page.parent?.name) : name;
}

function refreshIf(test) {
  const cur = currentShow();
  if (!cur?.shopPageUuid || !test(cur)) return;
  const page = fromUuidSync(cur.shopPageUuid);
  if (page && isShopPage(page)) showShop(page, { toggle: false });
}

/* ---------- Fill wares… ---------- */

const PRESETS = {
  apothecary: (e) => e.type === 'consumable' && ['potion', 'poison'].includes(e.system?.type?.value),
  scrolls: (e) => e.type === 'consumable' && e.system?.type?.value === 'scroll',
  smith: (e) => e.type === 'weapon' || (e.type === 'equipment' && ['light', 'medium', 'heavy', 'shield'].includes(e.system?.type?.value)),
  general: (e) => ['loot', 'tool', 'container'].includes(e.type) || (e.type === 'consumable' && ['ammo', 'food', 'trinket'].includes(e.system?.type?.value)),
  magic: (e) => !!e.system?.rarity && e.system.rarity !== 'common' && ['equipment', 'consumable', 'weapon'].includes(e.type)
    && !['potion', 'scroll', 'poison', 'ammo', 'food'].includes(e.system?.type?.value)
};

/** Random wares of a kind from the world's item compendiums, up to a rarity. */
export async function pickWares(preset, count, maxRarity) {
  const match = PRESETS[preset];
  const cap = RARITY_ORDER.indexOf(maxRarity);
  const seen = new Set();
  const pool = [];
  for (const pack of game.packs.filter(p => p.documentName === 'Item')) {
    let index;
    try { index = await pack.getIndex({ fields: ['type', 'system.rarity', 'system.type.value', 'system.price'] }); } catch (_) { continue; }
    for (const e of index) {
      const r = RARITY_ORDER.indexOf(e.system?.rarity ?? '');
      if (!match?.(e) || (cap >= 0 && r > cap) || seen.has(e.name)) continue;
      seen.add(e.name);
      pool.push(e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`);
    }
  }
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, count);
}

async function promptFill(page) {
  const shop = getShop(page);
  if (!shop) return;
  const opt = (v, label, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${esc(label)}</option>`;
  const result = await foundry.applications.api.DialogV2.prompt({
    window: { title: tt('Fill'), icon: 'fa-solid fa-dice' },
    content: `
      <div class="form-group"><label>${esc(tt('Kind'))}</label><div class="form-fields"><select name="preset">
        ${Object.keys(PRESETS).map((k, i) => opt(k, tt(`Preset.${k}`), i === 0)).join('')}</select></div></div>
      <div class="form-group"><label>${esc(tt('Count'))}</label><div class="form-fields"><input type="number" name="count" value="8" min="1" max="40"></div></div>
      <div class="form-group"><label>${esc(tt('MaxRarity'))}</label><div class="form-fields"><select name="rarity">
        ${['common', 'uncommon', 'rare', 'veryRare', 'legendary'].map(r => opt(r, tt(`Rarity.${r}`), r === 'uncommon')).join('')}</select></div></div>
      <div class="form-group"><label>${esc(tt('Replace'))}</label><div class="form-fields"><input type="checkbox" name="replace"></div></div>`,
    ok: { label: tt('FillButton'), icon: 'fa-solid fa-dice', callback: (_ev, b) => ({ preset: b.form.elements.preset.value, count: Number(b.form.elements.count.value) || 8, rarity: b.form.elements.rarity.value, replace: b.form.elements.replace.checked }) },
    rejectClose: false
  });
  if (!result) return;
  const picked = await pickWares(result.preset, result.count, result.rarity);
  if (!picked.length) return ui.notifications.warn(tt('NothingFound'));
  const keep = result.replace ? [] : shop.items;
  const have = new Set(keep.map(i => i.uuid));
  shop.items = [...keep, ...picked.filter(u => !have.has(u)).map(uuid => ({ uuid, qty: 1, price: '' }))];
  await saveShop(page, shop);
}

/* ---------- the panel under a shop page (GM) ---------- */

const PANEL = 'tm-shop-panel';

async function renderPanel(page, article) {
  article.querySelector(`.${PANEL}`)?.remove();
  const shop = getShop(page);
  if (!shop) return;
  ensureCss();
  const wares = await resolveWares(shop);
  if (!article.isConnected) return;
  article.querySelector(`.${PANEL}`)?.remove();
  const on = isOnTv(`shop:${page.uuid}`);
  const rows = wares.map((w, i) => `
    <li class="tm-ware${w.missing ? ' missing' : ''}" data-i="${i}">
      <img src="${esc(w.img)}" alt="">
      <span class="tm-ware-name" data-tooltip="${esc(w.missing ? tt('Missing') : w.name)}">${esc(w.name)}</span>
      <input type="number" min="0" class="tm-ware-qty" data-field="qty" value="${w.qty}" aria-label="${esc(tt('Qty'))}" data-tooltip="${esc(tt('Qty'))}">
      <input type="text" class="tm-ware-price" data-field="price" value="${esc(w.price)}" placeholder="${esc(formatPrice(w.cp) || tt('NoPrice'))}"
        aria-label="${esc(tt('Price'))}" data-tooltip="${esc(w.source === 'rarity' ? tt('ByRarity') : tt('PriceHint'))}">
      <button type="button" class="tm-ware-x" data-act="remove" aria-label="${esc(tt('Remove'))}"><i class="fa-solid fa-xmark"></i></button>
    </li>`).join('');
  const keeper = shop.keeper ? `<img src="${esc(shop.keeper.img)}" alt=""><span>${esc(shop.keeper.name || tt('Picture'))}</span>
      <button type="button" class="tm-ware-x" data-act="keeper-clear" aria-label="${esc(tt('Remove'))}"><i class="fa-solid fa-xmark"></i></button>`
    : `<span class="tm-hint">${esc(tt('KeeperDrop'))}</span><button type="button" data-act="keeper-pick">${esc(tt('Picture'))}…</button>`;
  const panel = document.createElement('section');
  panel.className = PANEL;
  panel.innerHTML = `
    <header><i class="fa-solid fa-shop"></i><h3>${esc(tt('Title'))}</h3>
      <button type="button" data-act="fill"><i class="fa-solid fa-dice"></i> ${esc(tt('Fill'))}</button>
      <button type="button" data-act="show" class="${on ? 'on' : ''}"><i class="fa-solid fa-tv"></i> ${esc(on ? tt('HideFromTv') : tt('ShowOnTv'))}</button></header>
    <div class="tm-shop-meta">
      <label>${esc(tt('Markup'))} <input type="number" step="5" data-field="markup" value="${shop.markup}"> %</label>
      <div class="tm-keeper" data-drop="keeper">${keeper}</div>
    </div>
    <ul class="tm-wares">${rows}</ul>
    <div class="tm-drop" data-drop="items">${esc(tt('Drop'))}</div>`;
  article.appendChild(panel);
  bindPanel(page, panel);
}

function bindPanel(page, panel) {
  const update = async (fn) => { const shop = getShop(page); if (!shop) return; fn(shop); await saveShop(page, shop); };
  panel.addEventListener('change', (ev) => {
    const el = ev.target;
    const field = el.dataset.field;
    if (!field) return;
    if (field === 'markup') return update(s => { s.markup = Number(el.value) || 0; });
    const i = Number(el.closest('[data-i]')?.dataset.i);
    if (field === 'qty') return update(s => { s.items[i].qty = Math.max(0, Math.round(Number(el.value) || 0)); });
    if (field === 'price') {
      if (el.value.trim() && parsePrice(el.value) === null) { ui.notifications.warn(tt('BadPrice')); el.value = ''; return; }
      return update(s => { s.items[i].price = el.value.trim(); });
    }
  });
  panel.addEventListener('click', async (ev) => {
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    ev.preventDefault();
    if (act === 'remove') { const i = Number(ev.target.closest('[data-i]').dataset.i); return update(s => { s.items.splice(i, 1); }); }
    if (act === 'keeper-clear') return update(s => { s.keeper = null; });
    if (act === 'keeper-pick') {
      const FP = foundry.applications.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
      return new FP({ type: 'image', callback: (path) => update(s => { s.keeper = { uuid: '', img: path, name: '' }; }) }).render(true);
    }
    if (act === 'fill') return promptFill(page);
    if (act === 'show') return showShop(page);
  });
  for (const zone of panel.querySelectorAll('[data-drop]')) {
    zone.addEventListener('dragover', (ev) => { ev.preventDefault(); ev.stopPropagation(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', async (ev) => {
      ev.preventDefault(); ev.stopPropagation(); zone.classList.remove('over');
      const data = dragData(ev);
      if (!data?.uuid && !data?.src) return;
      if (data.type === 'Item') return update(s => { if (!s.items.some(i => i.uuid === data.uuid)) s.items.push({ uuid: data.uuid, qty: 1, price: '' }); });
      if (data.type === 'Actor') {
        const actor = await fromUuid(data.uuid);
        return update(s => { s.keeper = { uuid: data.uuid, img: actor?.img ?? '', name: actor?.name ?? '' }; });
      }
      if (data.type === 'Tile' || data.src) return update(s => { s.keeper = { uuid: '', img: data.src ?? data.texture?.src, name: '' }; });
      ui.notifications.info(tt('DropHint'));
    });
  }
}

function dragData(ev) {
  const TE = foundry.applications.ux?.TextEditor?.implementation ?? globalThis.TextEditor;
  try { return TE?.getDragEventData ? TE.getDragEventData(ev) : JSON.parse(ev.dataTransfer.getData('text/plain')); } catch (_) { return null; }
}

/** Put the panel under each shop page the journal shows, plus the shop icon in the title bar. */
function onRenderJournalSheet(app, html) {
  if (!game.user?.isGM || !isDnd5e()) return;
  const doc = app?.document;
  if (doc?.documentName !== 'JournalEntry') return;
  const root = html?.jquery ? html[0] : (html instanceof HTMLElement ? html : app.element);
  for (const panel of root?.querySelectorAll?.(`.${PANEL}`) ?? []) {
    const id = panel.closest('[data-page-id]')?.dataset.pageId;
    if (!isShopPage(doc.pages.get(id))) panel.remove();
  }
  for (const page of sortedPages(doc)) {
    if (!isShopPage(page)) continue;
    const article = root?.querySelector?.(`article[data-page-id="${page.id}"], .journal-entry-page[data-page-id="${page.id}"]`);
    if (article) renderPanel(page, article);
  }
  const pageId = currentPageId(app);
  const page = pageId ? doc.pages.get(pageId) : sortedPages(doc)[0];
  if (isShopPage(page)) {
    addHeaderButton(app, html, `shop:${page.uuid}`, () => showShop(page), { slot: 'shop', icon: 'fa-shop', label: tt('ShowOnTv') });
  } else {
    root?.querySelector?.(`[data-${MODULE_ID}-tv="shop"]`)?.remove();
  }
}

/* ---------- install ---------- */

export function installShop() {
  Hooks.on('renderJournalEntrySheet', onRenderJournalSheet);
  Hooks.on('renderJournalSheet', onRenderJournalSheet);

  // The journal's ⋮ menu: make the open page a shop, or stop
  Hooks.on('getHeaderControlsJournalEntrySheet', (app, controls) => {
    if (!game.user?.isGM || !isDnd5e()) return;
    const pageOf = () => { const id = currentPageId(app); return id ? app.document.pages.get(id) : sortedPages(app.document)[0]; };
    const run = async () => { const page = pageOf(); if (!page) return; if (isShopPage(page)) await unmakeShop(page); else await makeShop(page); };
    if (app.options?.actions) app.options.actions.tableModeShopToggle = run;
    controls.push({ icon: 'fa-solid fa-shop', label: tt('Toggle'), action: 'tableModeShopToggle', onClick: run, visible: true });
  });

  // Journal sidebar: add a shop page
  Hooks.on('getJournalEntryContextOptions', (_app, items) => {
    if (!game.user?.isGM || !isDnd5e()) return;
    items.push(menuEntry(tt('AddPage'), 'fa-solid fa-shop', (li) => addShopPage(game.journal.get(li?.dataset?.entryId ?? li?.dataset?.documentId))));
  });

  // A journal's page list: make this page a shop, or stop
  Hooks.on('getJournalEntryPageContextOptions', (app, items) => {
    if (!game.user?.isGM || !isDnd5e()) return;
    items.push(menuEntry(tt('Toggle'), 'fa-solid fa-shop', async (li) => {
      const page = app.document?.pages?.get(li?.dataset?.pageId ?? li?.closest?.('[data-page-id]')?.dataset?.pageId);
      if (!page) return;
      if (isShopPage(page)) await unmakeShop(page); else await makeShop(page);
    }));
  });

  // The board on the TV follows the shop and its items' prices
  Hooks.on('updateJournalEntryPage', (page) => { if (game.user?.isGM && isDnd5e()) refreshIf(c => c.shopPageUuid === page.uuid); });
  Hooks.on('updateItem', (item) => { if (game.user?.isGM && isDnd5e()) refreshIf(c => c.itemUuids?.includes(item.uuid)); });
}

/* ---------- styles ---------- */

const CSS = `
.${PANEL} { margin: 16px 0 8px; padding: 10px 12px; border: 1px solid #8c7346; border-radius: 6px; background: rgba(240, 198, 116, 0.05); font-size: 13px; }
.${PANEL} header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.${PANEL} header h3 { flex: 1; margin: 0; border: 0; font-size: 15px; }
.${PANEL} header button { flex: 0 0 auto; width: auto; height: 28px; padding: 0 10px; font-size: 13px; }
.${PANEL} header button.on { border-color: #ffc107; color: #ffc107; }
.${PANEL} .tm-shop-meta { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
.${PANEL} .tm-shop-meta input { width: 56px; height: 26px; text-align: right; }
.${PANEL} .tm-keeper { flex: 1; display: flex; align-items: center; gap: 6px; min-height: 32px; padding: 2px 6px; border: 1px dashed #5a5060; border-radius: 4px; }
.${PANEL} .tm-keeper img { width: 28px; height: 28px; object-fit: cover; border-radius: 50%; border: 0; }
.${PANEL} .tm-keeper span { flex: 1; }
.${PANEL} .tm-keeper button { width: auto; height: 24px; padding: 0 8px; font-size: 12px; }
.${PANEL} .tm-hint { opacity: 0.75; }
.${PANEL} .tm-wares { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; }
.${PANEL} .tm-ware { display: flex; align-items: center; gap: 6px; padding: 2px 4px; border-radius: 4px; background: rgba(255, 255, 255, 0.04); }
.${PANEL} .tm-ware.missing { opacity: 0.5; }
.${PANEL} .tm-ware img { width: 28px; height: 28px; object-fit: contain; border: 0; }
.${PANEL} .tm-ware-name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.${PANEL} .tm-ware-qty { width: 46px; height: 26px; text-align: right; }
.${PANEL} .tm-ware-price { width: 96px; height: 26px; text-align: right; }
.${PANEL} .tm-ware-x { all: unset; cursor: pointer; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; opacity: 0.7; }
.${PANEL} .tm-ware-x:hover { opacity: 1; }
.${PANEL} .tm-drop { margin-top: 6px; padding: 10px; text-align: center; border: 1px dashed #8c7346; border-radius: 4px; opacity: 0.8; }
.${PANEL} [data-drop].over { background: rgba(240, 198, 116, 0.15); }
`;

function ensureCss() {
  if (document.getElementById(`${MODULE_ID}-shop-css`)) return;
  const style = document.createElement('style');
  style.id = `${MODULE_ID}-shop-css`;
  style.textContent = CSS;
  document.head.appendChild(style);
}
