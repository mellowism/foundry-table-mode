import { MODULE_ID, SOCKET_NAME, MSG } from './socket-protocol.js';
import { getVttUserId } from './settings.js';
import { toggleEmbedOnVtt } from './embed-url.js';

/**
 * Show on TV: one thing at a time — an image, a journal page, a PDF — in a large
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
  emit(MSG.TV_SHOW, { ...current.payload, title: current.title, targetUserId: target });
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
      return { kind: 'pdf', src: page.src };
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

  // A page with an old "Push to TV as iframe" link still shows that link.
  const embedUrl = page.getFlag?.(MODULE_ID, 'embedUrl');
  if (embedUrl) {
    if (current) clearTv();
    return toggleEmbedOnVtt(page);
  }

  const payload = await pagePayload(page);
  showOnTv({
    key: `page:${page.uuid}`,
    title: pages.length > 1 ? `${journal.name} — ${page.name}` : journal.name,
    payload, journalId: journal.id, pageIds: pages.map(p => p.id), pageIndex: index
  }, { toggle });
}

/** ◀ ▶ in the pill: the journal's other pages, or scroll long content on the TV. */
async function step(dir) {
  if (!current) return;
  if (current.journalId && current.pageIds?.length > 1) {
    const next = current.pageIndex + dir;
    if (next < 0 || next >= current.pageIds.length) return;
    return showJournal(game.journal.get(current.journalId), current.pageIds[next], { toggle: false });
  }
  const target = getVttUserId();
  if (target) emit(MSG.TV_NAV, { dir, targetUserId: target });
}

/* ---------- the "On TV" pill ---------- */

const PILL_ID = `${MODULE_ID}-tv-pill`;

function renderPill() {
  document.getElementById(PILL_ID)?.remove();
  if (!current || !game.user.isGM) return;
  ensureCss();
  const pages = current.pageIds?.length > 1 ? ` · ${current.pageIndex + 1} / ${current.pageIds.length}` : '';
  const canStep = pages || current.payload?.kind === 'html';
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
function addHeaderButton(app, html, key, run) {
  const root = html?.jquery ? html[0] : (html instanceof HTMLElement ? html : app.element);
  const header = root?.querySelector?.('.window-header') ?? app.element?.querySelector?.('.window-header');
  if (!header) return;
  header.querySelector(`[data-${MODULE_ID}-tv]`)?.remove();
  const on = !!key && isOnTv(key);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute(`data-${MODULE_ID}-tv`, '');
  btn.className = 'header-control icon fa-solid fa-tv';
  btn.style.cssText = `background: transparent; border: none; cursor: pointer; padding: 0 6px; font-size: inherit; color: ${on ? '#ffc107' : 'inherit'};`;
  const label = on ? tt('HideFromTv') : tt('Show');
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
    items.push(menuEntry(tt('ShowToggle'), 'fa-solid fa-tv', (li) => {
      const id = li?.dataset?.entryId ?? li?.dataset?.documentId;
      showJournal(game.journal.get(id));
    }));
  });

  // A journal's page list: right-click a page
  Hooks.on('getJournalEntryPageContextOptions', (app, items) => {
    if (!game.user?.isGM) return;
    items.push(menuEntry(tt('ShowToggle'), 'fa-solid fa-tv', (li) => {
      const pageId = li?.dataset?.pageId ?? li?.closest?.('[data-page-id]')?.dataset?.pageId;
      showJournal(app.document, pageId);
    }));
  });

  Hooks.on('renderJournalEntrySheet', onRenderJournalSheet);
  Hooks.on('renderJournalSheet', onRenderJournalSheet);

  // TV icon in the image window's title bar too
  Hooks.on('renderImagePopout', (app, html) => {
    if (!game.user?.isGM) return;
    const src = app.options?.src ?? app.src;
    if (src) addHeaderButton(app, html, `image:${src}`, () => showImage(src, popoutTitle(app)));
  });

  // Right-click any picture in a window, a sheet or the chat (Alt + right-click: the browser's own menu)
  document.addEventListener('contextmenu', onContextMenu, true);

  // Actors sidebar: show the portrait
  Hooks.on('getActorContextOptions', (_app, items) => {
    if (!game.user?.isGM) return;
    items.push(menuEntry(tt('ShowPortrait'), 'fa-solid fa-tv', (li) => {
      const actor = game.actors.get(li?.dataset?.entryId ?? li?.dataset?.documentId);
      if (actor?.img) showImage(actor.img, actor.name);
    }));
  });
}

/* =========================================================
 * TV side
 * ========================================================= */

const BOX_ID = `${MODULE_ID}-tv-box`;

function isForMe(msg) {
  const { payload, senderId } = msg;
  if (senderId === game.user.id) return false;
  return !payload?.targetUserId || payload.targetUserId === game.user.id;
}

export function handleTvShow(msg) {
  if (!isForMe(msg)) return;
  const p = msg.payload;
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
      inner = `<iframe src="${esc(p.src)}#toolbar=0&navpanes=0&view=Fit" title="${esc(p.title)}"></iframe>`;
      break;
    case 'video':
      inner = `<video src="${esc(p.src)}" autoplay loop playsinline></video>`;
      break;
  }
  box.innerHTML = inner;
  document.body.appendChild(box);
}

export function handleTvClear(msg) {
  if (!isForMe(msg)) return;
  document.getElementById(BOX_ID)?.remove();
}

export function handleTvNav(msg) {
  if (!isForMe(msg)) return;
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
#${BOX_ID} figure { margin: 0; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.2vh; padding: 2.5vh; min-height: 0; }
#${BOX_ID} figure img { max-width: 100%; max-height: 100%; min-height: 0; object-fit: contain; border: 0; }
#${BOX_ID} figcaption { font-size: 3vh; color: #f0d29a; }
#${BOX_ID} .tm-tv-scroll { flex: 1; overflow-y: auto; scrollbar-width: none; padding: 5vh 6vw; font-size: 2.6vh; line-height: 1.5; }
#${BOX_ID} .tm-tv-scroll::-webkit-scrollbar { display: none; }
#${BOX_ID} .tm-tv-scroll h1 { font-size: 5vh; margin: 0 0 2vh; border: 0; color: #f0d29a; }
#${BOX_ID} .tm-tv-scroll img { max-width: 100%; }
#${BOX_ID} iframe, #${BOX_ID} video { flex: 1; width: 100%; height: 100%; border: 0; background: #1d1a20; }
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
