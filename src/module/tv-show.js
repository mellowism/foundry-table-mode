import { MODULE_ID, SOCKET_NAME, MSG } from './socket-protocol.js';
import { getVttUserId, isEmbedClipChromeEnabled } from './settings.js';

/**
 * Show on TV: one thing at a time — an image, a journal page, a PDF, a web page — in a large
 * box over the map on the TV client. The GM sends finished content (enriched HTML,
 * file paths), so the TV user needs no access to the documents.
 *
 * GM side: "Show on TV" in the image window, the Journal sidebar's context menu,
 * a journal's page list and the TV icon in a journal's title bar; a small
 * "On TV" pill with ◀ ▶ (pages, or scrolling) and ✕; "Clear TV" in the toolbar.
 * TV side: the box. The GM re-sends what's shown when the TV (re)loads.
 */

const tt = (key, data) => (data ? game.i18n.format(`TABLE_MODE.Tv.${key}`, data) : game.i18n.localize(`TABLE_MODE.Tv.${key}`));
const isV14 = () => (game.release?.generation ?? 13) >= 14;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function emit(type, payload) {
  game.socket.emit(SOCKET_NAME, { type, payload, senderId: game.user.id });
}

/* =========================================================
 * GM side
 * ========================================================= */

/** What the TV shows: { key, title, payload, journalId?, pageIds?, pageIndex? } */
let current = null;

export function isOnTv(key) {
  return current?.key === key;
}

function targetUserId() {
  const id = getVttUserId();
  if (!id) ui.notifications.warn(game.i18n.localize('TABLE_MODE.Notifications.NoVttUser'));
  return id;
}

function send() {
  const target = getVttUserId();
  if (!current || !target) return;
  emit(MSG.TV_SHOW, { ...current.payload, title: current.title, key: current.key, targetUserId: target });
}

/** Show something, or hide it when that same thing is on the TV already. */
export function showOnTv(entry, { toggle = true } = {}) {
  if (!game.user.isGM || !targetUserId()) return;
  if (toggle && current?.key === entry.key) return clearTv();
  current = entry;
  send();
  afterChange();
}

export function clearTv() {
  if (!game.user.isGM) return;
  const target = getVttUserId();
  if (target) emit(MSG.TV_CLEAR, { targetUserId: target });
  current = null;
  afterChange();
}

/** The TV (re)loaded: show it what it should be showing. */
export function resendToTv() {
  if (game.user.isGM && current) send();
}

function afterChange() {
  renderPill();
  for (const app of foundry.applications.instances?.values?.() ?? []) {
    if (!app.rendered) continue;
    if (app.document?.documentName === 'JournalEntry') app.render(false);
    else if (popoutSrc(app)) addHeaderButton(app, app.element, `image:${popoutSrc(app)}`, () => showImage(popoutSrc(app), popoutTitle(app)));
  }
}

const popoutSrc = (app) => (app?.constructor?.name === 'ImagePopout' || app?.options?.classes?.includes?.('image-popout') ? (app.options?.src ?? app.src ?? null) : null);
const popoutTitle = (app) => app.options?.caption || app.title || '';

const IMAGE_RE = /\.(png|jpe?g|gif|webp|svg|avif|bmp)(\?|#|$)/i;
const VIDEO_RE = /\.(webm|mp4|m4v|ogv)(\?|#|$)/i;
const PDF_RE = /\.pdf(\?|#|$)/i;

/** Homebrewery's menu bar is trimmed off the top (setting "Trim Homebrewery menu bar"). */
function clipTopFor(url) {
  try { if (isEmbedClipChromeEnabled() && new URL(url, window.location.href).hostname === 'homebrewery.naturalcrit.com') return 90; } catch (_) { /* not a URL */ }
  return 0;
}

/** Anything by address: an image, a video, a PDF or a web page. */
export function showLink(address, title = '') {
  const src = String(address ?? '').trim();
  if (!src) return;
  const name = title || decodeURIComponent(src.split('/').pop().split(/[?#]/)[0]) || src;
  if (IMAGE_RE.test(src)) return showImage(src, title);
  if (VIDEO_RE.test(src)) return showOnTv({ key: `video:${src}`, title: name, payload: { kind: 'video', src } });
  if (PDF_RE.test(src)) return showOnTv({ key: `pdf:${src}`, title: name, payload: { kind: 'pdf', src, page: 1 } });
  showOnTv({ key: `url:${src}`, title: name, payload: { kind: 'url', src, clipTop: clipTopFor(src) } });
}

export function showImage(src, title) {
  if (!src) return;
  showOnTv({ key: `image:${src}`, title: title || src.split('/').pop(), payload: { kind: 'image', src, caption: title || '' } });
}

async function pagePayload(page) {
  switch (page.type) {
    case 'text': {
      const TextEditor = foundry.applications.ux?.TextEditor?.implementation ?? globalThis.TextEditor;
      const html = await TextEditor.enrichHTML(page.text?.content ?? '', { secrets: false, relativeTo: page });
      return { kind: 'html', html, heading: page.title?.show === false ? '' : page.name };
    }
    case 'image':
      return { kind: 'image', src: page.src, caption: page.image?.caption || '' };
    case 'pdf':
      return { kind: 'pdf', src: page.src, page: 1 };
    case 'video':
      return { kind: 'video', src: page.src };
    default:
      return { kind: 'html', html: `<p>${esc(page.name)}</p>`, heading: page.name };
  }
}

const sortedPages = (journal) => [...(journal?.pages?.contents ?? [])].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));

/** Show a journal page (the first one when none is given). Pressing it again hides it. */
export async function showJournal(journal, pageId = null, { toggle = true } = {}) {
  if (!journal) return;
  const pages = sortedPages(journal);
  let index = pageId ? pages.findIndex(p => p.id === pageId) : 0;
  if (index < 0) index = 0;
  const page = pages[index];
  if (!page) return;

  // A page with an old "Push to TV as iframe" link shows that link.
  const embedUrl = page.getFlag?.(MODULE_ID, 'embedUrl');
  const payload = embedUrl ? { kind: 'url', src: embedUrl, clipTop: clipTopFor(embedUrl) } : await pagePayload(page);
  showOnTv({
    key: `page:${page.uuid}`,
    title: pages.length > 1 ? `${journal.name} — ${page.name}` : journal.name,
    payload, journalId: journal.id, pageIds: pages.map(p => p.id), pageIndex: index
  }, { toggle });
}

/** ◀ ▶ in the pill: the journal's other pages, or scroll long content on the TV. */
async function step(dir) {
  if (!current) return;
  if (current.journalId && current.pageIds?.length > 1 && current.payload?.kind !== 'pdf') {
    const next = current.pageIndex + dir;
    if (next < 0 || next >= current.pageIds.length) return;
    return showJournal(game.journal.get(current.journalId), current.pageIds[next], { toggle: false });
  }
  const target = getVttUserId();
  if (target) emit(MSG.TV_NAV, { dir, targetUserId: target });
}

/** The TV tells where it is in a PDF ("3 / 12"), for the pill. */
export function handleTvState(msg) {
  if (!game.user.isGM || !current || msg.payload?.key !== current.key) return;
  current.pdfPage = msg.payload.page;
  current.pdfPages = msg.payload.pages;
  renderPill();
}

/* ---------- the shop board: a journal page with item links ---------- */

const COIN_CP = { pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 };
const ITEM_LINK_RE = /@UUID\[[^\]]*Item\.[^\]]+\]|@Item\[/;

/** "16 gp 5 sp" from copper; at most two coins. */
function formatPrice(cp) {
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

/** A text page is a shop when it links to items (drag items from a compendium into the text). */
export function isShopPage(page) {
  return page?.type === 'text' && ITEM_LINK_RE.test(page.text?.content ?? '');
}

const shopPageOf = (journal) => sortedPages(journal).find(isShopPage) ?? null;

export function shopMarkup(page) {
  const m = Number(page?.getFlag?.(MODULE_ID, 'shopMarkup'));
  return Number.isFinite(m) ? m : 0;
}

/**
 * The board: the page's item links in the order written (secret blocks left out),
 * with each item's own icon and price plus the page's markup; the first person
 * linked on the page is the shopkeeper whose portrait heads the board.
 */
async function shopPayload(page) {
  const TextEditor = foundry.applications.ux?.TextEditor?.implementation ?? globalThis.TextEditor;
  const html = await TextEditor.enrichHTML(page.text?.content ?? '', { secrets: false, relativeTo: page });
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const uuids = [...new Set([...doc.querySelectorAll('a.content-link[data-uuid]')].map(el => el.dataset.uuid))];
  const markup = shopMarkup(page);
  const items = [];
  const itemUuids = [];
  let keeper = null;
  for (const uuid of uuids) {
    let d = null;
    try { d = await fromUuid(uuid); } catch (_) { d = null; }
    if (!d) continue;
    if (d.documentName === 'Item') {
      const price = d.system?.price;
      const cp = (Number(price?.value) || 0) * (COIN_CP[price?.denomination] ?? 100) * (1 + markup / 100);
      items.push({ name: d.name, img: d.img, price: formatPrice(cp) });
      itemUuids.push(uuid);
    } else if (!keeper && d.documentName === 'Actor') keeper = d;
  }
  const name = String(page.name ?? '').replace(/[:\s]+$/, '') || page.parent?.name || '';
  return { payload: { kind: 'shop', name, img: keeper?.img ?? '', keeper: keeper?.name ?? '', items }, itemUuids };
}

export async function showShop(page, { toggle = true } = {}) {
  if (!page) return;
  const { payload, itemUuids } = await shopPayload(page);
  showOnTv({ key: `shop:${page.uuid}`, title: payload.name, shopPageUuid: page.uuid, itemUuids, payload }, { toggle });
}

/** Edit the page (sell = remove a link) or an item's price, and the board on the TV follows. */
function refreshShopIf(test) {
  if (!current?.shopPageUuid || !test(current)) return;
  const page = fromUuidSync(current.shopPageUuid);
  if (page) showShop(page, { toggle: false });
}

async function promptMarkup(page) {
  const value = await foundry.applications.api.DialogV2.prompt({
    window: { title: `${String(page.name).replace(/[:\s]+$/, '')} — ${tt('Markup')}`, icon: 'fa-solid fa-percent' },
    content: `<div class="form-group"><label>${esc(tt('Markup'))}</label><div class="form-fields">
      <input type="number" name="markup" step="5" value="${shopMarkup(page)}" style="text-align:right"> %</div>
      <p class="hint">${esc(tt('MarkupHint'))}</p></div>`,
    ok: { label: tt('Save'), callback: (_ev, button) => button.form.elements.markup.value },
    rejectClose: false
  });
  if (value === null || value === undefined || value === '') return;
  await page.setFlag(MODULE_ID, 'shopMarkup', Number(value) || 0);
}

/* ---------- the "On TV" pill ---------- */

const PILL_ID = `${MODULE_ID}-tv-pill`;

function renderPill() {
  document.getElementById(PILL_ID)?.remove();
  if (!current || !game.user.isGM) return;
  ensureCss();
  const pdf = current.payload?.kind === 'pdf';
  const pages = current.pageIds?.length > 1 && !pdf ? ` · ${current.pageIndex + 1} / ${current.pageIds.length}`
    : pdf && current.pdfPages ? ` · ${current.pdfPage} / ${current.pdfPages}` : '';
  const canStep = pages || pdf || ['html', 'shop'].includes(current.payload?.kind);
  const el = document.createElement('div');
  el.id = PILL_ID;
  el.innerHTML = `
    <i class="fa-solid fa-tv" aria-hidden="true"></i>
    <span class="tm-tv-pill-text">${esc(tt('OnTv'))}: <b>${esc(current.title)}</b>${pages}</span>
    ${canStep ? `<button type="button" data-step="-1" aria-label="${esc(tt('Prev'))}" data-tooltip="${esc(tt('Prev'))}"><i class="fa-solid fa-chevron-left"></i></button>
    <button type="button" data-step="1" aria-label="${esc(tt('Next'))}" data-tooltip="${esc(tt('Next'))}"><i class="fa-solid fa-chevron-right"></i></button>` : ''}
    <button type="button" data-clear aria-label="${esc(tt('Hide'))}" data-tooltip="${esc(tt('Hide'))}"><i class="fa-solid fa-xmark"></i></button>`;
  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-clear')) clearTv();
    else step(Number(b.dataset.step));
  });
  document.body.appendChild(el);
}

/* ---------- Show on TV… (toolbar): a link or a file ---------- */

const RECENT_KEY = `${MODULE_ID}.tvRecent`;
const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); } catch (_) { return []; } };

export async function promptShowOnTv() {
  if (!game.user?.isGM) return;
  const list = recent();
  const content = `
    <div class="form-group"><label>${esc(tt('LinkOrFile'))}</label>
      <div class="form-fields"><input type="text" name="address" list="${MODULE_ID}-tv-recent" placeholder="https://homebrewery.naturalcrit.com/share/…" autofocus>
      <button type="button" data-browse style="flex:0 0 auto;width:auto"><i class="fa-solid fa-folder-open"></i> ${esc(tt('Browse'))}</button></div>
      <datalist id="${MODULE_ID}-tv-recent">${list.map(a => `<option value="${esc(a)}">`).join('')}</datalist>
    </div>`;
  const address = await foundry.applications.api.DialogV2.prompt({
    window: { title: tt('ShowLink'), icon: 'fa-solid fa-tv' },
    position: { width: 520 },
    content,
    ok: { label: tt('ShowButton'), icon: 'fa-solid fa-tv', callback: (_ev, button) => button.form.elements.address.value },
    render: (_ev, dialog) => {
      const el = dialog.element ?? dialog;
      el.querySelector('[data-browse]')?.addEventListener('click', () => {
        const FP = foundry.applications.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
        new FP({ type: 'any', callback: (path) => { el.querySelector('[name="address"]').value = path; } }).render(true);
      });
    },
    rejectClose: false
  });
  const value = String(address ?? '').trim();
  if (!value) return;
  localStorage.setItem(RECENT_KEY, JSON.stringify([value, ...list.filter(a => a !== value)].slice(0, 8)));
  showLink(value);
}

/**
 * The old "Push to TV as iframe" field only shows on pages that still have a link,
 * so the link can be read and removed. New links go through Show on TV… instead.
 */
function onRenderPageSheet(app, html) {
  if (!game.user?.isGM) return;
  const page = app?.document;
  const url = page?.getFlag?.(MODULE_ID, 'embedUrl');
  if (!url || page.type !== 'text') return;
  const root = html?.jquery ? html[0] : (html instanceof HTMLElement ? html : app.element);
  if (!root?.querySelector || root.querySelector(`[data-${MODULE_ID}-embed-url]`)) return;
  const form = root.querySelector('form') ?? root;
  const group = document.createElement('div');
  group.className = 'form-group';
  group.setAttribute(`data-${MODULE_ID}-embed-url`, '');
  group.innerHTML = `<label><i class="fa-solid fa-tv"></i> ${esc(tt('OldLink'))}</label>
    <div class="form-fields"><input type="url" name="flags.${MODULE_ID}.embedUrl" value="${esc(url)}"></div>
    <p class="hint">${esc(tt('OldLinkHint'))}</p>`;
  form.insertBefore(group, form.firstChild);
}

/* ---------- where "Show on TV" lives ---------- */

function menuEntry(label, icon, run) {
  const html = `<i class="${icon}"></i>`;
  const el = (t) => (t?.jquery ? t[0] : t);
  return isV14()
    ? { label, icon: html, onClick: (_ev, target) => run(el(target)) }
    : { name: label, icon: html, callback: (li) => run(el(li)) };
}

function currentPageId(app) {
  const doc = app?.document;
  if (Array.isArray(app?._pages) && Number.isInteger(app.pageIndex)) {
    const id = app._pages[app.pageIndex]?.pageId ?? app._pages[app.pageIndex]?.id;
    if (id && doc?.pages?.get(id)) return id;
  }
  const direct = app?.pageId ?? app?._pageId;
  return direct && doc?.pages?.get(direct) ? direct : null;
}

/** A TV icon in a window's title bar, before the close button; gold while that thing is on the TV. */
function addHeaderButton(app, html, key, run, { slot = 'tv', icon = 'fa-tv', label: showLabel = null } = {}) {
  const root = html?.jquery ? html[0] : (html instanceof HTMLElement ? html : app.element);
  const header = root?.querySelector?.('.window-header') ?? app.element?.querySelector?.('.window-header');
  if (!header) return;
  header.querySelector(`[data-${MODULE_ID}-tv="${slot}"]`)?.remove();
  const on = !!key && isOnTv(key);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute(`data-${MODULE_ID}-tv`, slot);
  btn.className = `header-control icon fa-solid ${icon}`;
  btn.style.cssText = `background: transparent; border: none; cursor: pointer; padding: 0 6px; font-size: inherit; color: ${on ? '#ffc107' : 'inherit'};`;
  const label = on ? tt('HideFromTv') : (showLabel ?? tt('Show'));
  btn.setAttribute('aria-label', label);
  btn.setAttribute('data-tooltip', label);
  btn.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); run(); });
  const close = header.querySelector('[data-action="close"]');
  if (close) header.insertBefore(btn, close); else header.appendChild(btn);
}

/* ---------- right-click on any image ---------- */

const IMG_MENU_ID = `${MODULE_ID}-tv-imgmenu`;

function closeImageMenu() {
  document.getElementById(IMG_MENU_ID)?.remove();
}

/** The image a right-click is on, if it's one worth showing: in a window, a sheet or the chat. */
function imageAt(target) {
  const img = target?.closest?.('img');
  if (!img?.getAttribute('src')) return null;
  if (img.closest('#board, canvas, .directory-item, .directory-list, #hotbar, #scene-controls, #players, nav')) return null;
  // Rows with menus of their own (dnd5e items, effects, documents) keep them.
  if (img.closest('[data-item-id], [data-effect-id], [data-entry-id], [data-activity-id], .item-list, .items-list, .inventory, .effects-list, .context-menu')) return null;
  if (!img.closest('.application, .app, .window-app, #chat-log, .chat-message, .journal-entry-page, #sidebar')) return null;
  const rect = img.getBoundingClientRect?.();
  if (rect?.width && rect.width < 48 && rect.height < 48) return null;   // icons, not pictures
  return img;
}

function onContextMenu(ev) {
  if (!game.user?.isGM || ev.altKey) return;
  const img = imageAt(ev.target);
  if (!img) return;
  ev.preventDefault();
  ev.stopPropagation();
  closeImageMenu();
  ensureCss();
  const src = img.getAttribute('src');
  const title = img.getAttribute('alt') || img.getAttribute('title') || img.dataset.tooltip || '';
  const on = isOnTv(`image:${src}`);
  const menu = document.createElement('div');
  menu.id = IMG_MENU_ID;
  menu.innerHTML = `<button type="button"><i class="fa-solid fa-tv"></i> ${esc(on ? tt('HideFromTv') : tt('Show'))}</button>`;
  menu.style.left = `${Math.min(ev.clientX, window.innerWidth - 200)}px`;
  menu.style.top = `${Math.min(ev.clientY, window.innerHeight - 50)}px`;
  menu.querySelector('button').addEventListener('click', () => { closeImageMenu(); showImage(src, title); });
  document.body.appendChild(menu);
  const away = (e) => { if (!menu.contains(e.target)) { closeImageMenu(); document.removeEventListener('pointerdown', away, true); } };
  setTimeout(() => document.addEventListener('pointerdown', away, true), 0);
}

/** The TV icon in a journal's title bar: show / hide the page that's open. */
function onRenderJournalSheet(app, html) {
  if (!game.user.isGM) return;
  const doc = app?.document;
  if (doc?.documentName !== 'JournalEntry') return;
  const pageId = currentPageId(app);
  const page = pageId ? doc.pages.get(pageId) : sortedPages(doc)[0];
  addHeaderButton(app, html, page ? `page:${page.uuid}` : null, () => showJournal(doc, currentPageId(app)));
  if (isShopPage(page)) {
    addHeaderButton(app, html, `shop:${page.uuid}`, () => showShop(page), { slot: 'shop', icon: 'fa-shop', label: tt('ShowShop') });
  } else {
    (html?.jquery ? html[0] : (html instanceof HTMLElement ? html : app.element))?.querySelector?.(`[data-${MODULE_ID}-tv="shop"]`)?.remove();
  }
}

export function installTvShow() {
  // Image window (portraits, item images, image pages, chat images)
  Hooks.on('getHeaderControlsImagePopout', (app, controls) => {
    if (!game.user?.isGM) return;
    const run = () => showImage(app.options?.src ?? app.src, app.options?.caption || app.title);
    if (app.options?.actions) app.options.actions.tableModeShowOnTv = run;   // v13 header controls go through actions
    controls.push({ icon: 'fa-solid fa-tv', label: tt('Show'), action: 'tableModeShowOnTv', onClick: run, visible: true });
  });

  // Journal sidebar: right-click a journal
  Hooks.on('getJournalEntryContextOptions', (_app, items) => {
    if (!game.user?.isGM) return;
    const journalOf = (li) => game.journal.get(li?.dataset?.entryId ?? li?.dataset?.documentId);
    items.push(menuEntry(tt('ShowToggle'), 'fa-solid fa-tv', (li) => showJournal(journalOf(li))));
    items.push(menuEntry(tt('ShowShop'), 'fa-solid fa-shop', (li) => {
      const page = shopPageOf(journalOf(li));
      if (page) showShop(page); else ui.notifications.info(tt('NotAShop'));
    }));
    items.push(menuEntry(tt('Markup'), 'fa-solid fa-percent', (li) => {
      const page = shopPageOf(journalOf(li));
      if (page) promptMarkup(page); else ui.notifications.info(tt('NotAShop'));
    }));
  });

  // A journal's page list: right-click a page
  Hooks.on('getJournalEntryPageContextOptions', (app, items) => {
    if (!game.user?.isGM) return;
    const pageOf = (li) => app.document?.pages?.get(li?.dataset?.pageId ?? li?.closest?.('[data-page-id]')?.dataset?.pageId);
    items.push(menuEntry(tt('ShowToggle'), 'fa-solid fa-tv', (li) => showJournal(app.document, pageOf(li)?.id)));
    items.push(menuEntry(tt('ShowShop'), 'fa-solid fa-shop', (li) => {
      const page = pageOf(li);
      if (isShopPage(page)) showShop(page); else ui.notifications.info(tt('NotAShop'));
    }));
  });

  Hooks.on('renderJournalEntrySheet', onRenderJournalSheet);
  Hooks.on('renderJournalSheet', onRenderJournalSheet);

  // Pages that still carry an old iframe link
  Hooks.on('renderJournalEntryPageSheet', onRenderPageSheet);
  Hooks.on('renderJournalPageSheet', onRenderPageSheet);
  Hooks.on('renderJournalTextPageSheet', onRenderPageSheet);

  // TV icon in the image window's title bar too
  Hooks.on('renderImagePopout', (app, html) => {
    if (!game.user?.isGM) return;
    const src = app.options?.src ?? app.src;
    if (src) addHeaderButton(app, html, `image:${src}`, () => showImage(src, popoutTitle(app)));
  });

  // Right-click any picture in a window, a sheet or the chat (Alt + right-click: the browser's own menu)
  document.addEventListener('contextmenu', onContextMenu, true);

  // Actors sidebar: the portrait
  Hooks.on('getActorContextOptions', (_app, items) => {
    if (!game.user?.isGM) return;
    items.push(menuEntry(tt('ShowPortrait'), 'fa-solid fa-tv', (li) => {
      const actor = game.actors.get(li?.dataset?.entryId ?? li?.dataset?.documentId);
      if (actor?.img) showImage(actor.img, actor.name);
    }));
  });

  // The shop on the TV follows its page (sell = remove the link) and its items' prices
  Hooks.on('updateJournalEntryPage', (page) => { if (game.user?.isGM) refreshShopIf(c => c.shopPageUuid === page.uuid); });
  Hooks.on('updateItem', (item) => { if (game.user?.isGM) refreshShopIf(c => c.itemUuids?.includes(item.uuid)); });
}

/* =========================================================
 * TV side
 * ========================================================= */

const BOX_ID = `${MODULE_ID}-tv-box`;

/** A Data path as an address from the site root (route prefix included); full URLs pass through. */
function route(path) {
  const s = String(path ?? '');
  if (/^(https?:|data:|blob:)/i.test(s) || s.startsWith('/')) return s;
  return foundry.utils?.getRoute ? foundry.utils.getRoute(s) : `/${s}`;
}

function isForMe(msg) {
  const { payload, senderId } = msg;
  if (senderId === game.user.id) return false;
  return !payload?.targetUserId || payload.targetUserId === game.user.id;
}

let showSeq = 0;

export function handleTvShow(msg) {
  if (!isForMe(msg)) return;
  const p = msg.payload;
  const seq = ++showSeq;
  // A link may be a picture without a file ending: try it as a picture first.
  if (p.kind === 'url' && !p.notImage && typeof Image !== 'undefined') {
    let settled = false;
    const done = (asImage) => {
      if (settled || seq !== showSeq) return;
      settled = true;
      showSeq--;   // the re-entry below takes this number again
      handleTvShow({ ...msg, payload: asImage ? { ...p, kind: 'image', caption: '' } : { ...p, notImage: true } });
    };
    const probe = new Image();
    probe.onload = () => done(probe.naturalWidth > 0);
    probe.onerror = () => done(false);
    setTimeout(() => done(false), 4000);
    probe.src = p.src;
    return;
  }
  ensureCss();
  document.getElementById(BOX_ID)?.remove();
  const box = document.createElement('div');
  box.id = BOX_ID;
  box.className = `tm-tv-${p.kind}`;
  let inner = '';
  switch (p.kind) {
    case 'image':
      inner = `<figure><img src="${esc(p.src)}" alt="">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`;
      break;
    case 'html':
      inner = `<div class="tm-tv-scroll">${p.heading ? `<h1>${esc(p.heading)}</h1>` : ''}<div class="journal-page-content">${p.html ?? ''}</div></div>`;
      break;
    case 'pdf':
      inner = `<iframe class="tm-tv-pdf" src="${esc(route('scripts/pdfjs/web/viewer.html'))}?file=${encodeURIComponent(route(p.src))}#page=${p.page || 1}&zoom=page-fit&pagemode=none" title="${esc(p.title)}"></iframe>`;
      break;
    case 'url': {
      const clip = Math.max(0, Number(p.clipTop) || 0);
      inner = `<div class="tm-tv-frame" style="--tm-clip:${clip}px"><iframe src="${esc(p.src)}" title="${esc(p.title)}" allow="fullscreen"></iframe></div>`;
      break;
    }
    case 'video':
      inner = `<video src="${esc(p.src)}" autoplay loop playsinline></video>`;
      break;
    case 'shop': {
      const n = p.items?.length ?? 0;
      const cols = n > 20 ? 5 : 4;
      const cards = (p.items ?? []).map(i => `<div class="tm-shop-item">
          <img src="${esc(i.img)}" alt="">
          <span class="tm-shop-text"><span class="tm-shop-name">${esc(i.name)}</span>
          <span class="tm-shop-price">${esc(i.price)}${i.qty ? `<span class="tm-shop-qty"> · ${i.qty}</span>` : ''}</span></span>
        </div>`).join('');
      inner = `<div class="tm-tv-scroll tm-shop">
        <header>${p.img ? `<img src="${esc(p.img)}" alt="">` : ''}<div><h1>${esc(p.name)}</h1>${p.keeper ? `<div class="tm-shop-keeper">${esc(p.keeper)}</div>` : ''}</div></header>
        <div class="tm-shop-grid" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr))">${cards || `<p>${esc(tt('ShopEmpty'))}</p>`}</div>
      </div>`;
      break;
    }
  }
  box.innerHTML = inner;
  document.body.appendChild(box);
  if (p.kind === 'pdf') setupPdf(box.querySelector('iframe'), p.key);
}

/**
 * Foundry ships PDF.js (scripts/pdfjs): one page at a time, fitted to the box, no toolbar.
 * Same origin, so the viewer can be set up from here. Tells the GM which page shows.
 */
function setupPdf(iframe, key) {
  iframe?.addEventListener('load', async () => {
    try {
      const win = iframe.contentWindow;
      const doc = iframe.contentDocument;
      const style = doc.createElement('style');
      style.textContent = '.toolbar, #toolbarContainer, #sidebarContainer, #secondaryToolbar, .findbar, #loadingBar { display: none !important; } #viewerContainer { top: 0 !important; inset: 0 !important; } body, #viewerContainer { background: #1d1a20 !important; } .pdfViewer .page { border: 0 !important; margin: 0 auto !important; }';
      doc.head.appendChild(style);
      const app = win.PDFViewerApplication;
      if (!app) return;
      await app.initializedPromise;
      const report = () => emit(MSG.TV_STATE, { key, page: app.page, pages: app.pagesCount });
      app.eventBus.on('pagesinit', () => {
        try { app.pdfViewer.scrollMode = 3; app.pdfViewer.currentScaleValue = 'page-fit'; } catch (_) { /* older PDF.js */ }
        report();
      });
      app.eventBus.on('pagechanging', report);
      pdfApp = app;
    } catch (e) {
      console.warn(`[${MODULE_ID}] PDF viewer setup failed`, e);
    }
  });
}

let pdfApp = null;

export function handleTvClear(msg) {
  if (!isForMe(msg)) return;
  document.getElementById(BOX_ID)?.remove();
  pdfApp = null;
}

export function handleTvNav(msg) {
  if (!isForMe(msg)) return;
  if (pdfApp && document.querySelector(`#${BOX_ID} .tm-tv-pdf`)) {
    const next = (pdfApp.page ?? 1) + Math.sign(msg.payload.dir || 1);
    if (next >= 1 && next <= (pdfApp.pagesCount ?? next)) pdfApp.page = next;
    return;
  }
  const scroller = document.querySelector(`#${BOX_ID} .tm-tv-scroll`);
  if (scroller) scroller.scrollBy({ top: Math.sign(msg.payload.dir || 1) * scroller.clientHeight * 0.85, behavior: 'smooth' });
}

/* =========================================================
 * Styles (injected from the versioned bundle)
 * ========================================================= */

const CSS = `
#${BOX_ID} { position: fixed; z-index: 90; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: min(78vw, 1500px); height: 84vh; box-sizing: border-box; display: flex; overflow: hidden;
  background: rgba(20, 18, 24, 0.96); border: 2px solid #b8955a; border-radius: 12px; box-shadow: 0 24px 70px rgba(0, 0, 0, 0.7); color: #ece4d6; }
#${BOX_ID}.tm-tv-image { width: auto; height: auto; }
#${BOX_ID} figure { margin: 0; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.2vh; padding: 1.5vh; min-height: 0; }
#${BOX_ID} figure img { height: 74vh; width: auto; max-width: 74vw; object-fit: contain; border: 0; image-rendering: auto; }
#${BOX_ID} figure:has(figcaption) img { height: 68vh; }
#${BOX_ID} figcaption { font-size: 3vh; color: #f0d29a; }
#${BOX_ID} .tm-tv-scroll { flex: 1; overflow-y: auto; scrollbar-width: none; padding: 5vh 6vw; font-size: 2.6vh; line-height: 1.5; }
#${BOX_ID} .tm-tv-scroll::-webkit-scrollbar { display: none; }
#${BOX_ID} .tm-tv-scroll h1 { font-size: 5vh; margin: 0 0 2vh; border: 0; color: #f0d29a; }
#${BOX_ID} .tm-tv-scroll img { max-width: 100%; }
#${BOX_ID} .tm-shop { padding: 4vh 3.5vw; }
#${BOX_ID} .tm-shop header { display: flex; align-items: center; gap: 2vw; margin-bottom: 3vh; }
#${BOX_ID} .tm-shop header img { width: 10vh; height: 10vh; object-fit: cover; border-radius: 50%; border: 3px solid #d9b77a; }
#${BOX_ID} .tm-shop header h1 { margin: 0; font-size: 5.5vh; }
#${BOX_ID} .tm-shop-keeper { font-size: 2.6vh; color: #cfc6b8; }
#${BOX_ID} .tm-shop-grid { display: grid; gap: 1.4vh 1.2vw; }
#${BOX_ID} .tm-shop-item { display: flex; align-items: center; gap: 1vw; padding: 1.1vh 1vw; border-radius: 8px; background: #1f1b24; border: 1px solid #3a3440; min-width: 0; }
#${BOX_ID} .tm-shop-item img { width: 6vh; height: 6vh; flex: none; object-fit: contain; border: 0; border-radius: 6px; background: #2c2630; }
#${BOX_ID} .tm-shop-text { display: flex; flex-direction: column; min-width: 0; }
#${BOX_ID} .tm-shop-name { font-size: 2.4vh; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#${BOX_ID} .tm-shop-price { font-size: 2.4vh; font-weight: 600; color: #f0d29a; }
#${BOX_ID} .tm-shop-qty { font-weight: 400; color: #b5aa98; font-size: 2vh; }
#${BOX_ID} iframe, #${BOX_ID} video { flex: 1; width: 100%; height: 100%; border: 0; background: #1d1a20; }
#${BOX_ID} .tm-tv-frame { flex: 1; overflow: hidden; position: relative; }
#${BOX_ID} .tm-tv-frame iframe { position: absolute; left: 0; width: 100%; top: calc(-1 * var(--tm-clip, 0px)); height: calc(100% + var(--tm-clip, 0px)); background: #fff; }
#${PILL_ID} { position: fixed; z-index: 100; top: 52px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 6px;
  padding: 4px 6px 4px 12px; border-radius: 18px; background: rgba(29, 26, 34, 0.96); border: 1px solid #b8955a; color: #ece4d6; font-size: 14px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5); max-width: 60vw; }
#${PILL_ID} > i { color: #f0c674; }
#${IMG_MENU_ID} { position: fixed; z-index: 10001; padding: 4px; border-radius: 6px; background: rgba(22, 20, 26, 0.97);
  border: 1px solid #5a5060; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.6); }
#${IMG_MENU_ID} button { display: flex; align-items: center; gap: 8px; width: auto; height: 32px; padding: 0 12px; border: 0; background: transparent;
  color: #e8e2d8; font-size: 14px; white-space: nowrap; cursor: pointer; }
#${IMG_MENU_ID} button:hover { background: rgba(240, 198, 116, 0.15); color: #f0c674; }
#${PILL_ID} .tm-tv-pill-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#${PILL_ID} button { flex: 0 0 28px; width: 28px; height: 28px; padding: 0; line-height: 1; display: inline-flex; align-items: center; justify-content: center; }
`;

function ensureCss() {
  if (document.getElementById(`${MODULE_ID}-tv-css`)) return;
  const style = document.createElement('style');
  style.id = `${MODULE_ID}-tv-css`;
  style.textContent = CSS;
  document.head.appendChild(style);
}
