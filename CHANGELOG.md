# Changelog

All notable changes to Foundry Table Mode are documented here.

## [0.35.0] — 2026-12-21

Getting Table Mode ready for other tables. Foundry v14 only from this version.

### Changed
- **Nothing is hidden on a fresh install.** *Customize…* no longer hides any GM map tools or sidebar tabs until you tick them. A world that already used Table Mode and never saved *Customize…* keeps what it had.
- **Settings load earlier** (at Foundry's init), and the **TV user** and **Party marker** lists are refreshed when you open *Configure Settings*, so a user or actor you just made can be picked without reloading.
- **Shops are only offered with the dnd5e system**, since prices, coins and rarities are dnd5e's.
- **Wording:** "TV" instead of "VTT" in messages and labels. The miniature-scale message now names the right setting, *TV picture width (mm)*.
- The `_FoundryTableMode` actor folder is made only when the fog brush first needs it, not on every load.
- The manifest URL now points at the latest GitHub release, and each release has its own download link. Installs from the old URL move over on their next update.
- Requires Foundry v14 (verified on 14.371). Recommends Mellow Moods and Mellow Spell Launcher.

### Added
- **Stop all audio when a scene is activated** (world setting, on by default). Turn it off to keep playlists going across scenes. The `tableMode.sceneAudioStopped` hook still fires either way.
- **Debug logging** (setting for this computer, off by default). Routine console messages only show when it's on; warnings and errors always show.
- A README for new users: what you need, setup step by step, every setting, what the module changes in your world, and the Foundry methods it patches.

### Fixed
- The Actors directory's "Use as Party Marker" entries use Foundry v14's menu format, so they no longer log a deprecation warning.

### Removed
- An unused embed template and its styles.

## [0.34.0] — 2026-12-18

### Added
- **Spell areas on the TV while you aim.** When the GM places an area (a spell template, or any Region placement), the TV draws the area and the grid spaces it covers live, following the mouse and the mouse-wheel rotation. The players see which squares a fireball will hit before you click. The drawing goes when you place, skip or cancel; the placed template stays hidden on the TV as before. If the GM client goes quiet mid-placement, the TV clears it after a few seconds.

### Fixed
- **HUDs on a rotated view.** With *Rotate my view* on, Foundry placed the token HUD (Alt + right-click) and the map-note HUD (show/hide for players) off-screen, because it lines up its HUD layer with the canvas's position and zoom but not its rotation. The HUD layer now follows the rotation, and each HUD is turned back upright next to its token or note.

## [0.33.1] — 2026-12-17

### Fixed
- **Quiet move** (Ctrl+drag) no longer logs the Foundry deprecation warning `DatabaseUpdateOperation#teleport`. It now uses the v13+ movement API (`displace`), which keeps working after Foundry v15.

## [0.33.0] — 2026-12-16

### Changed — A shop is a page you choose
- A page is a shop only when you say so: **Make this page a shop / stop** in the journal's ⋮ menu (or right-click a page in its page list), or **Add shop page** when you right-click a journal. Item links in other pages are just links.
- A shop page keeps its text as your notes and gets a **shop panel** under it (GM only): drag items in from a compendium, the Items sidebar or a sheet; set **quantity** (0 = sold out, hidden) and **price** per item; **markup**; a **shopkeeper** (drop an actor, or pick a picture). Making a page a shop takes the item links and the first actor link (or picture) already in its text as a start.
- **Prices:** a written price ("300 gp", "5 sp", "12") is final; empty = the item's own price plus markup; an item without a price is priced by rarity (DMG 2024: common 100, uncommon 400, rare 4 000, very rare 40 000, legendary 200 000 gp; potions and scrolls half).
- **Fill wares…**: random wares from your item compendiums by kind of shop (apothecary, scribe, smith, general store, magic shop), how many, and up to which rarity.
- **Show shop on TV** in the panel and as a shop icon in the journal's title bar; the board follows every change.

## [0.32.0] — 2026-12-16

### Changed — Shops live in journals
- **A shop is a journal page with item links.** Drag items from a compendium into the page's text (e.g. under "Wares"); the rest of the page stays your notes. **Show shop on TV** — right-click the journal, a page in its page list, or the new **shop icon** in the journal's title bar (only on pages with item links) — turns the links into the board: each item's own icon and price, in the order written.
- The first person linked on the page (e.g. the shopkeeper) heads the board with their portrait and name. The page name is the shop's name.
- **Shop markup** per page (right-click the journal). Items inside a **secret** block are not shown.
- Sell something by removing its link; change an item's price; the board on the TV follows.

### Removed
- The NPC-inventory shop from 0.31.0 (Show shop on TV / Shop markup on actors). Actors keep **Show portrait on TV**.

## [0.31.0] — 2026-12-16

### Added — Shop board
- Right-click an NPC in the Actors sidebar → **Show shop on TV**: the TV shows the shop's name and portrait and its inventory as a grid — icon, name, price (dnd5e prices), quantity when more than one. Features and spells are left out.
- **Shop markup** (same menu): a percentage on top of the items' prices, e.g. +20 or -10, per shop.
- The board follows the NPC: sell something (delete it or change the quantity) or change a price, and the TV updates. ◀ ▶ in the On TV pill scroll a long list.

### Changed
- A link is tried as a picture first, so links to images without a file ending (CDNs, Discord) show as a picture instead of a white web page.

## [0.30.0] — 2026-12-16

### Added — Show on TV, part 2
- **Show on TV…** in the Table Mode toolbar: paste a link (Homebrewery, a web page) or **Browse…** for a file (image, PDF, video). Recent ones are offered in the field.
- **PDFs one page at a time**, fitted to the box, without a toolbar (Foundry's own PDF.js). ◀ ▶ in the On TV pill turn the pages, and the pill shows "3 / 12".
- Web pages show **in the same box** as everything else (Homebrewery's menu bar is still trimmed by *Trim Homebrewery menu bar*).

### Changed
- Pictures fill the box: a small portrait is shown large, and the box fits around it instead of leaving empty space.

### Removed
- The **"Push to TV as iframe" field** on every text page. Pages that already have a link keep the field (to read or clear it) and still show that link; new links go through Show on TV….
- The separate embed window on the TV.

## [0.29.1] — 2026-12-16

### Added
- **Right-click a picture** in a journal, a sheet or the chat → **Show on TV**, without opening it first (Alt + right-click gives the browser's own menu). Item and effect rows keep their own menus; small icons are left alone.
- The **TV icon** sits in the image window's title bar too, as on journals, gold while that image is on the TV.
- **Show portrait on TV** when you right-click an actor in the sidebar.

## [0.29.0] — 2026-12-16

### Added — Show on TV
- One clean box over the map on the TV shows an image, a journal page (text, image, PDF or video), one thing at a time. No journal window, no window frame.
- **Show on TV** in the image window (portraits, item images, image pages, chat images); **Show / hide on TV** when you right-click a journal in the sidebar or a page in a journal's page list; the TV icon in a journal's title bar shows the open page.
- An **On TV** pill at the top of the GM's screen: ◀ ▶ turn the journal's pages (or scroll a long page on the TV), ✕ hides it. **Clear TV** in the Table Mode toolbar.
- The GM sends the content ready to show (secrets left out), so the TV user no longer gets temporary access to the page. When the TV reloads, it gets back what was shown.

### Removed
- The old journal push that opened the whole journal sheet on the TV.

### Unchanged for now
- Pages with a "Push to TV as iframe" link still open that link as before (it moves into Show on TV in the next version).

## [0.28.1] — 2026-12-16

### Changed
- README rewritten for a first-time user: what it does, requirements, set-up, features as they are now.

## [0.28.0] — 2026-12-16

### Added
- **Never pause** (world setting): the world starts unpaused, and any pause is lifted at once. For tables where the first thing the GM does is unpause.
- **Filter** in the token menu's conditions submenu: type to narrow the list, Enter toggles the first match. The field is ready to type in when the submenu opens.

## [0.27.6] — 2026-12-16

### Changed
Token menu → **Spells** finds Spell Launcher under its new name, **Mellow Spell Launcher** (`mellow-spell-launcher`, 0.9.0+); the old id still works.

## [0.27.5] — 2026-12-16

### Removed
The Norwegian (`nb`) translation from 0.27.4. English only.

## [0.27.4] — 2026-12-16

### Changed — ready to share
- TV volume labels (`api.tvVolume.label`) come from the language file: **TV Music / TV Ambience / TV Effects**, "off" when muted.
- New hook **`tableMode.sceneAudioStopped(scene)`**, called on the GM client after a scene is activated and the old sound is stopped (also when nothing had to stop). Lets other modules start sound on scene activation without racing Table Mode.
- Manifest description no longer D&D-specific. Table Mode works in any system; HP in the token menu shows only for actors with `system.attributes.hp`.

## [0.27.3] — 2026-12-16

### Changed
Customize…: the hide list is split into **map tools (left)** and **sidebar (right)**.

## [0.27.2] — 2026-12-16

### Added — Spells in the token menu
**Spells** opens Foundry Spell Launcher's palette for the token (needs Spell Launcher 0.8.3+, and only shows for tokens with spells). Its old button lives in the token HUD, which the token menu replaces. On by default; under Customize….

## [0.27.1] — 2026-12-16

### Fixed
- Token menu: the Conditions / Movement submenu closed as soon as the pointer reached it, because entries inside the submenu closed it on hover. Only main-menu entries do now.
- Hidden sidebar tabs no longer leave empty slots: the tab's list item is hidden along with its button.

## [0.27.0] — 2026-12-16

### Added — Token menu (GM)
Right-clicking a token opens a clear list instead of Foundry's small icon HUD: **Show/hide on TV · HP ± · Conditions ▸ · Target · Add to / remove from combat · Light (torch) · Open sheet · Delete**, plus optional *Hide from players, Movement ▸, Elevation, Configure token, Use as party marker*.
- HP: type `-7` (or `7`) for damage, `+5` to heal, Enter. Uses dnd5e's damage rules (temp HP first).
- Conditions stay open so several can be toggled; active ones are ticked.
- TV visibility, hide, combat, light and delete apply to the whole selection when the clicked token is part of it. Delete asks first.
- **Alt + right-click** opens Foundry's own HUD. Players are unaffected.

### Added — Customize…
Settings → Table Mode → **Customize…**: checkboxes for which token-menu entries show, and which tools are hidden for the GM (Ambient sounds, Drawings, Tiles, Placeables, Items, Rollable tables, Cards — each on its own). Replaces 0.26's single *Hide unused tools* switch.

## [0.26.0] — 2026-12-16

### Changed — A new scene starts from silence
Activating a scene now stops everything that is playing — music, ambience, loop layers and effects — except the new scene's own playlist, which core starts. Before, only the Music channel stopped, so ambience carried over into the next scene.

### Added — Hide unused tools (GM)
The Ambient Sounds and Drawings scene controls and the Placeables, Items, Rollable Tables and Cards sidebar tabs are hidden for the GM. Tiles stay (Monk's Active Tiles uses them). Turn off under Settings → Table Mode → Advanced… → *Hide unused tools*.

## [0.25.1] — 2026-12-15

### Fixed
- No more "Scene#templates is deprecated" warnings on v14: the template hiding only reads `canvas.templates` on v13. Spell-area Regions (v14) are still hidden on the TV, now also when only flagged `core.MeasuredTemplate`.
- Party marker keeps a vision range already set on the token (e.g. the actor's prototype token) instead of always 12 squares; vision mode is still forced to colour (basic), since darkvision renders greyscale.

Note: a vision-automation module such as *Vision 5e* overrides token vision (it set the Party token to darkvision, range 0 — the grey TV). dnd5e 6 has sense-based vision built in.

## [0.25.0] — 2026-12-15

### Changed — Party marker is the token you drag in (FR7, reworked)
- Choose the actor once under **Party marker** (e.g. ★ Party). Dragging it onto the map makes that token the marker: hidden on the TV, colour vision there (60 ft in the dark, unlimited under global light). Delete the token to remove it. A Party token already on the scene is adopted on load.
- If the TV user can't observe the actor, they are given Observer automatically, with a notice.
- The **Place / Remove Party Marker** button and the "Automatic" option are gone. Old hidden `_PartyMarker` tokens are removed from all scenes on load: they carried stale darkvision sight (range 0, greyscale), which turned the whole TV grey.

### Changed — Leaner toolbar and settings
- Toolbar: **Select · Viewbox · Reload TV · Show/hide all tokens · Fog brush**. Removed *Sync viewport* (the TV already follows the viewbox) and *Toggle all map notes* (use the eye on a note). *Reset fog* moved into the Fog brush window.
- Settings: six visible — TV user, TV picture width, square size, place names on TV, party marker, rotate my view — with one-line hints or none.
- **Advanced…** holds the set-once ones: new tokens hidden on TV, trim Homebrewery menu bar, TV aspect ratio, TV pan speed, keep visible on TV.
- Always on, no longer settings: hide TV interface, hide GM cursor, hide templates on TV, stop music on scene change, placement rings, Ctrl + drag quiet move.

## [0.24.0] — 2026-12-15

### Added — Choose the party marker actor (FR7)

The party marker no longer has to be the hidden `_PartyMarker`. New world setting **Party marker actor** (group actors such as the dnd5e Party listed first, marked ★), and **Use as Party Marker** in the Actors directory context menu. The chosen actor's own token art and name are used; sight is forced on (group actors have no senses) and the marker stays hidden on the TV while sharing its vision there. If the TV user can't observe the chosen actor, you're offered to grant that one user Observer. A **Place / Remove Party Marker** button now sits in the Table Mode toolbar, not only inside the fog-brush dialog.

### Fixed — Map notes without a journal entry get the visibility HUD (B2)

Right-clicking a map note created without a journal entry now opens the eye HUD too. Such notes have no ownership to toggle (and Foundry hides GM-authored ones from players outright), so the HUD sets a note flag instead; shown notes still obey fog of war and token vision. "Toggle Visibility — All Map Notes" includes them.

## [0.23.0] — 2026-12-14

### Added — Rotate my view (FR9)
- New **client** setting *Rotate my view*: Off / 90° north to the left / 90° north to the right / 180°. For a GM at the short side of the table, so the map on the laptop matches the TV as seen from that seat. Only this computer turns; the TV (VTT client) never rotates.
- Token images stay upright (their own rotation is kept), token names and tooltips stay upright on the screen-bottom / screen-top side, and map-note labels stay upright.
- The viewbox resize handle stays in the **screen's** bottom-right corner and grows the box toward it; the viewbox label stays upright above the box.
- Known: keyboard panning (arrow keys / WASD) still moves along the map's own axes.

## [0.22.0] — 2026-12-14

### Added — TV volume (FR8a)
- The GM can now set the **TV's own volume** (music, ambience, interface), separate from the GM's. Foundry's volume settings are per client, so the GM's sliders and Material Deck volume dials only ever changed the GM's speakers.
- API (GM): `game.modules.get("foundry-table-mode").api.tvVolume` — `get(type)`, `set(type, 0..1)`, `nudge(type, delta)`, `toggleMute(type)`, `label(type)`. Types: `music`, `environment`, `interface`. Values are slider positions (0..1), same scale as Foundry's own sliders.
- Made for Stream Deck + dials via Material Deck **Custom Actions** (On Dial: `nudge(type, ticks * 0.02)`; On Press: `toggleMute(type)`). Writes are debounced, so a fast-turning dial saves once.
- The VTT client applies the volumes on load and on every change. Volume types the GM never touched are left alone.

## [0.21.1] — 2026-12-13

### Fixed — Placement rings respect fog of war
- Rings are only drawn for tokens the VTT can currently see (party marker / PC vision). Tokens in unexplored darkness get no ring, so "Show rings now" no longer reveals hidden enemies. Scenes without token vision are unaffected.

## [0.21.0] — 2026-12-13

### Added — "Show rings now" toggle
- `game.modules.get("foundry-table-mode").api.toggleRings()` (use in a macro) turns placement rings on the TV on/off at any time: mid-combat (all combatants) or outside combat (all visible actor tokens). Stays on until toggled off.

## [0.20.0] — 2026-12-13

### Added — Ctrl + drag = quiet move (GM)
- Ctrl + drag that starts on a token moves it directly: no drag ruler, no movement path, walls and movement cost ignored, no animation. Selected tokens move together. Snaps to the grid; add **Shift** to place freely.
- Ctrl + drag on empty canvas keeps Foundry's ruler. A Ctrl + click on a token adds it to the selection.
- Setting: *Ctrl + drag = quiet move (GM)* (default on).

## [0.19.0] — 2026-12-13

### Added — Placement rings on the TV during combat setup
- After a combat exists on the scene but before **Begin Combat** (round 0), the VTT shows a faint ring under every visible combatant: **red = hostile**, **blue = friendly**, yellow = neutral. Place the miniatures in the rings; drag a PC token onto its mini and the blue ring follows live.
- The rings disappear the moment the combat starts (or is deleted). Tokens themselves stay hidden on the TV.
- Setting: *Placement rings on the TV during combat setup* (default on).

## [0.18.1] — 2026-12-13

### Changed — Miniature scale is the default, not a lock
- New and untouched viewboxes start at miniature scale (and follow changes to the TV/square settings).
- In edit mode you can resize freely again (e.g. overview maps). A hand resize is remembered per scene.
- **Double-click the viewbox** in edit mode to snap back to miniature scale.

## [0.18.0] — 2026-12-13

### Added — Miniature-scale viewbox
- New settings **TV screen width (mm)** and **Grid square on the TV (mm)** (default 35). When the TV width is set, the viewbox size is computed so one grid square on the TV equals the chosen size, and resizing is locked — you only move it. 0 = off (free resize as before).

### Added — Stop music on scene change
- New setting (default on): when the GM activates a scene, everything on the Music channel stops (e.g. combat music from a macro). Ambience keeps playing and the scene's own playlist starts as usual.

## [0.17.1] — 2026-12-13

### Fixed — Viewbox did not appear until Toggle Viewbox was pressed

On world load the first `canvasReady` fires before `ready`, when `canvas.ready` / settings are not usable yet, so the passive viewbox was never created or broadcast. The overlay now ignores `canvas.ready`, and a `ready` catch-up creates it and pushes it to the VTT.

## [0.17.0] — 2026-12-13

### Changed — Viewbox is always on (passive) and the toggle means "edit"

- The GM always sees the viewbox as a thin, faint, click-through outline. No label, no handle, no fill.
- The VTT jumps to the scene's saved viewbox on every scene load, and when the TV browser (re)loads.
- **Toggle Viewbox** now switches **edit mode** (full frame, label, move + resize). Toggling off returns to the passive outline; the VTT keeps its view.

## [0.16.0] — 2026-12-12

### Changed — Foundry v14 support

- **Hide templates on VTT** now also hides dnd5e 6.x spell-area Regions (`flags.dnd5e.activity/item/origin`) via the `drawRegion`/`refreshRegion` hooks, plus their highlight mesh when found. Other Regions are untouched. The v13 MeasuredTemplate path is kept.
- Fog reset unchanged: `canvas.fog.reset()` and the scene `fog.reset` field are still valid in v14.
- Compatibility: minimum 13, verified 14.

## [0.15.1] — 2026-05-14

### Fixed — Grid-highlight squares still visible on VTT after v0.15.0

v0.15.0 hid the template's own PIXI container (cone/circle outline + controlIcon) but the purple grid-highlight squares Foundry draws to mark covered cells remained visible. The highlight layer is a separate PIXI Graphics owned by `canvas.interface.grid.highlightLayers`, keyed by `template.highlightId` — not a child of the template.

Verified live: VTT-console showed `template.visible: false` correctly but the matching `MeasuredTemplate.{id}` highlight layer was `visible: true`. Two-axis suppression is now applied — template container AND grid-highlight layer.

## [0.15.0] — 2026-05-14

### Added — Hide measured templates on VTT (FR)

New world setting `Hide measured templates on VTT` (default ON). Spell-targeting templates (cone, circle, line, ray) — the geometric overlays Foundry draws when a GM places a Burning Hands cone, Fireball circle, etc. — are now suppressed on the VTT client only. GM keeps full visibility on the laptop for aiming and range reference.

**Why:** in in-person table-TV play, the DM-side targeting mesh breaks immersion when it lingers on the players' screen. Animations from AA + JB2A render on a separate PIXI layer, so suppressing the template does NOT suppress the spell animation — the cast spectacle still plays in full on the TV.

**Pattern:** same VTT-side render-suppression pattern as `vtt-token-hide.js` and `hide-gm-cursor.js`. Hooks `drawMeasuredTemplate` + `refreshMeasuredTemplate`, sets `template.visible = false` when on the VTT client. Reapplied on `canvasReady` and `updateSetting` to handle the early-canvasReady-before-ready window.

**Settings reads** wrapped in try/catch with safe default (hide) so the early window doesn't throw.

## [0.14.3] — 2026-05-07

### Fixed — Combat Tracker Dock still hidden on VTT after world load (v0.14.2 follow-up)

v0.14.2's `canvasReady` re-run wasn't enough — Combat Tracker Dock injects its DOM in its own ready/canvasReady hook which fires *after* ours on the VTT client. Our cleanup ran when `#combat-dock` didn't yet exist, walked up nothing, and ancestors stayed hidden.

**Fix:** added a `MutationObserver` watching `document.body` for any preserve-target appearing. When a matching node is added to the DOM, `applyUiCleanup()` re-runs — this catches third-party modules whose DOM injection timing we can't predict.

Observer is installed lazily on first `applyUiCleanup()` pass when the user is the active VTT user. Idempotent — single observer per session, runs `applyUiCleanup()` synchronously on detection (which itself is idempotent), no debouncing needed because mutations stop firing once the dock is rendered.

## [0.14.2] — 2026-05-07

### Fixed — Combat Tracker Dock not rendered when world loads with active combat

v0.14.1's preserve-aware UI cleanup ran on `ready` but Theripper93's Combat Tracker Dock injects its DOM later — after `ready` fires. Walking up from `#combat-dock` found nothing, so ancestors stayed hidden.

Verified live: manually re-running the preserve-walk in console immediately after world load made the carousel appear correctly. The algorithm was right; the call timing was wrong.

**Fix:** added `applyUiCleanup()` to the `canvasReady` hook so the preserve-aware ancestor unhide picks up DOM injected by other modules during canvas redraw. Idempotent — safe to re-run on every canvas change.

`combatStart` / `createCombatant` / `deleteCombatant` / `deleteCombat` hooks added in v0.14.1 still run for the live cases (combat starts mid-session, combatants added/removed). `canvasReady` covers the world-load case.

## [0.14.1] — 2026-05-07

### Fixed — Hide VTT UI no longer breaks third-party modules rendered inside #ui-* wrappers (B5)

`Hide VTT UI` worked by applying `display: none !important` to Foundry's UI wrapper elements (`#ui-top`, `#ui-middle`, etc.). Combat Tracker Dock (Theripper93's "Carousel Combat Tracker") and similar modules render their DOM as children of those wrappers — so they got hidden along with the wrapper, and on the VTT client the carousel was completely invisible despite working perfectly on the GM laptop.

**Diagnose flow that surfaced this:** combat-dock DOM existed on the VTT client with all combatant data, but its `getBoundingClientRect()` was 0×0 because the `#ui-top` parent had `display: none` from our injected stylesheet. Force-showing `#ui-top` alone wasn't enough — `#ui-middle` was hidden too. After force-showing both, the dock still had height 0 because it had computed its layout while hidden; a single `window.dispatchEvent(new Event('resize'))` triggered re-layout and the carousel finally rendered.

**Fix:** new world-scoped string setting **"Preserve elements on VTT (CSS selectors)"** (default: `#combat-dock`). Comma-separated CSS selectors. After applying the hide stylesheet, we walk up from each preserve-target and force-show every ancestor that's in our hide list, then dispatch a single `resize` event to trigger relayout for any third-party modules that computed sizes while hidden.

**Hooks added:** `combatStart`, `createCombatant`, `deleteCombatant`, `deleteCombat` re-run `applyUiCleanup()` so preserve-aware ancestor unhide picks up combat trackers that only inject DOM when combat starts.

**Add your own preserves:** edit the setting to e.g. `#combat-dock, #my-custom-hud, .some-other-module`. Each becomes a preserve-target whose ancestors stay visible.

### Fixed — `vttUserId` settings-read race at canvasReady (B4 / FR6 regression)

`getVttUserId()` was called by `note-labels.js → isVttUser()` from the `canvasReady` hook, which can fire before settings register at `ready`. Resulted in an uncaught exception in the VTT console: `"foundry-table-mode.vttUserId" is not a registered game setting`. Wrapped `getVttUserId()` in try/catch with safe default `''` (matches the pattern already used by `getNoteLabelsMode()`). Once `ready` fires, settings work normally; the wrapper just suppresses the early-firing exception.

## [0.14.0] — 2026-05-06

### Changed — Map note labels on VTT is now a 3-mode setting (replaces v0.13.0 boolean)

The v0.13.0 "Always show" approach worked, but on dense scenes (around 80 notes) labels overlapped each other unreadably. Replaced the boolean with a 3-state choice:

- **Off** — Foundry default (Alt-hover only; impractical without a keyboard at the table)
- **Always show** — every visible note's label persistently shown (the v0.13.0 behavior)
- **On GM hover** *(new default)* — only the note the GM is currently hovering on the GM laptop gets a label on the VTT. Maximum one label visible at a time. Matches the natural "I'm pointing at this place" gesture and eliminates clutter.

### Implementation — GM-hover broadcast

- GM-side: `Hooks.on('hoverNote', ...)` filters on configured GM + active mode + valid VTT user, then emits a `note.hover` socket message with `{ sceneId, noteId, hovered }`.
- VTT-side: receives socket, validates scene match, tracks `activeHoverNoteId`, and re-applies label visibility across all notes (only the active id gets `tooltip.visible = true`).
- Last-write-wins on rapid hover swaps; clearing the same note drops state; scene change clears state on `canvasReady`.

### Migration note

The old setting key `alwaysShowNoteLabels` is gone. New key is `noteLabelsMode` with default `on-gm-hover`. Worlds upgrading from v0.13.0 lose their boolean preference; if you specifically want the v0.13.0 always-on behavior back, switch the new dropdown to **Always show** in module settings.

## [0.13.0] — 2026-05-05

### Added — Always-show map note labels on VTT (FR5)

The table TV typically has no keyboard, so Foundry's default Alt-hover-to-see-label behaviour is impractical there. New world-scoped setting **"Always show map note labels on VTT"** (default ON) forces every visible map note's label to render persistently on the configured VTT user's client.

- Hooks `drawNote` + `refreshNote` and sets `note.tooltip.visible = true` when the current user is the VTT user and the setting is on.
- Gated on `note.visible` — hidden notes (no permission for the VTT user) stay hidden; only notes you've toggled visible via the note-HUD eye get a label.
- GM client is unchanged: Alt-hover still controls labels as before.
- Toggle the setting off → labels return to default Alt-hover behaviour on the VTT, no reload needed.

## [0.12.5] — 2026-05-05

### Changed — Iframe chrome clip is now a settings toggle (replaces v0.12.4 in-frame button)

v0.12.4 introduced a chrome-toggle button overlaid on the iframe wrap. In practice the button cluttered the TV display and the rendering reordered the iframe layout in a way that broke fine-tuned scroll/header hiding for the default (clipped) state.

**This release reverts to v0.12.3 iframe / CSS behaviour exactly** (clip class + wrapper, untouched), and replaces the in-frame button with a single world-scoped boolean module setting:

> **Clip host chrome from iframe embeds** — default ON. Disable temporarily to dismiss a host MOTD (Homebrewery, etc.), then re-enable.

Workflow when a MOTD lands inside the clipped region:
1. Module Settings → uncheck **Clip host chrome from iframe embeds**
2. Re-push the embed (TV-icon off / on)
3. Dismiss the host MOTD on the iframe (cookie persists for days)
4. Re-check the setting → next push is clipped again

The setting is read GM-side in `clipTopForHost` — when off, `clipTop = 0` is sent in the socket message, so the VTT-side renders an unclipped iframe with no wrapper. No client-side state, no overlay button.

## [0.12.4] — 2026-05-05

### Fixed — Iframe embed: user-toggleable host chrome clip

The iframe-clip trick that hides Homebrewery's persistent navbar (`top: -90px` shift inside `overflow: hidden`) also clipped MOTD banners — including their dismiss "X" — making it impossible to dismiss a Homebrewery MOTD from within a pushed embed. Once the MOTD appeared, the iframe was unusable until the cookie expired (often days).

**Fix:** added a small chrome-toggle button (top-right corner of the iframe wrap) on the VTT client. Click toggles between clipped (default) and full-iframe view. State persists in `localStorage` (`foundry-table-mode.embed.clipActive`). Workflow:

1. MOTD appears in pushed brew → click toggle → full iframe shows, MOTD X reachable
2. Click X to dismiss MOTD (cookie set on `homebrewery.naturalcrit.com` for days)
3. Click toggle again → re-clip → navbar hidden, content clean

The toggle button appears amber when chrome is shown (visual cue that clip is off).

CSS refactor: removed `.table-mode-embed-iframe-clipped` class in favour of `[data-clipped="true|false"]` attribute selector on the wrapper.

## [0.12.3] — 2026-05-04

### Fixed — Push-to-VTT now does page-level elevate / revert (decouples HUD visibility from TV-push readability)

After a large journal was split into about 100 single-page journals, the persistent `ownership[vttUserId] = OBSERVER` workaround broke our note-HUD: the VTT user always saw every map note icon regardless of HUD-toggle state. Two grants were fighting — HUD's `ownership.default` toggle vs the persistent VTT user explicit grant.

**Fix:** restore the v0.4.x elevate/revert pattern, but at **page level** (not journal level). Atomic dnd5e pages have `ownership.default = 0` explicit, which blocks inheritance from journal-level grants — so journal-level elevation no longer cascades to pages. Page-level explicit user grant is the only cascade that reliably reaches the user.

- `toggleJournalOnVtt` (GM-side): on open, grant `page.ownership[vttUserId] = OBSERVER` if not already, remember the prior value. Emit socket open. On close, revert to prior value (or remove the key entirely if it was undefined).
- `handleJournalState` (close from VTT-side): reverts elevation when VTT user closes the sheet manually.
- `handleJournalOpen` (VTT-side): drops `tempOwnership: true` (didn't work in dnd5e 5.2.5) and the DOM `scrollIntoView` fallback (no longer needed for single-page atomic journals).

**Permission model after this release:**

| Field | Value | Effect |
|---|---|---|
| `page.ownership.default` | toggled by note-HUD between 0 ↔ 2 | Icon visibility for all non-GMs (incl VTT user) |
| `page.ownership[vttUserId]` | set briefly on TV-push, removed on close | Lets TV render content regardless of HUD state |

Two independent permission grants — no longer collide. HUD-hide hides the icon on every non-GM client (TV + player laptops). TV-push still works for HUD-hidden notes because elevation is per-push.

**Migration note:** if you previously ran a script that set persistent `ownership[vttUserId] = OBSERVER` on journals/pages (workaround during 0.12.0–0.12.2), run the cleanup snippet below to remove those grants. Without cleanup, HUD-toggle won't appear to affect VTT (the lingering grants override).

```js
// Cleanup persistent VTT user grants from atomic journals
(async () => {
  const vttUserId = game.settings.get('foundry-table-mode', 'vttUserId');
  if (!vttUserId) return;
  for (const j of game.journal.contents) {
    if (j.ownership?.[vttUserId] !== undefined) {
      await j.update({ [`ownership.-=${vttUserId}`]: null });
    }
    const pageUpdates = j.pages.contents
      .filter(p => p.ownership?.[vttUserId] !== undefined)
      .map(p => ({ _id: p.id, [`ownership.-=${vttUserId}`]: null }));
    if (pageUpdates.length) await j.updateEmbeddedDocuments('JournalEntryPage', pageUpdates);
  }
})();
```

## [0.12.2] — 2026-05-04

### Fixed — Show-on-VTT still lands on top in multi-page scrollable mode (B1 follow-up)

v0.12.1 fixed the Promise/TOC race but the bug persisted on multi-page journals using dnd5e's `JournalEntrySheet5e`. That subclass ignores the `mode: 1` (single-page) render option and forces multi-page scrollable rendering; `goToPage` then fails to scroll the container to the targeted page.

**Fix:** after `await render` + `await goToPage`, schedule a `requestAnimationFrame` that calls `scrollIntoView({block: 'start'})` on the matching `[data-page-id]` element inside the journal content. Bypasses the system subclass's incomplete navigation by working at the DOM level.

Verified diagnostic from a live game (a journal with 99 pages):
- GM log: `Show on VTT → zBhbqr3kZIvRRGG1 QiAtDJL9xWoi65Zy (index: 15)` ✅
- VTT log: `Journal opened on VTT … (index: 15)` ✅
- Sheet rendered in multi-page scrollable mode despite `mode: 1` request — needed DOM-level scroll fallback.

## [0.12.1] — 2026-05-04

### Fixed — Show-on-VTT lands on first page instead of selected page (B1)

Multi-page plain core journals on V13.351 + dnd5e 5.2.5 ignored the targeted `pageId` and rendered the first page on the VTT client. Existed since v0.4.9 — only now surfaced because earlier testing was on Monk's Enhanced Journal documents (different code path).

**Root cause:** `sheet.render(true, {pageId})` is async and returns a Promise. The previous fix scheduled a `goToPage` retry via `setTimeout(..., 200)` that raced against TOC initialisation. When the system subclass (`JournalEntrySheet5e`) ignored the `pageId` render option, the retry fired before the TOC was ready and silently no-op'd.

**Fix:**
- `handleJournalOpen` is now `async` and awaits `sheet.render()` before calling `goToPage` — guarantees TOC is populated.
- GM-side `toggleJournalOnVtt` pre-computes `pageIndex` from sort-ordered `journal.pages.contents` and emits it alongside `pageId`.
- VTT-side render options now include `pageIndex` as defence-in-depth — V13 `JournalSheet.render` accepts `{mode, pageId, pageIndex, anchor, tempOwnership}`.
- Console logs now include the resolved index: `Show on VTT → {journalId} {pageId} (index: N)`.

## [0.12.0] — 2026-05-04

### Added — Fog Reveal Brush + Party Marker

A complete native-fog-of-war workflow that replaces Simple Fog for the manual-reveal use case.

**Fog Reveal Brush** (toolbar paintbrush icon, GM-only):
- Click to enter paint mode. Native cursor hidden over canvas; a yellow PIXI circle follows the mouse, sized to the brush radius.
- Click/drag on the map to reveal native fog of war. Brush radius is configurable (1–20 grid squares) via a non-modal floating slider dialog that auto-opens on paint-mode entry.
- Brush is an actor-less-but-actor-linked token (`_FogBrush` actor with `ownership.default = OBSERVER`) so vision propagates to the VTT user. Hidden everywhere visually; non-interactive (no selection rectangle on click).
- Programmatic move with `{animate: false}` — no Foundry drag-ruler, no animation lag. Sight is disabled between strokes (parked) so the area around the last paint position falls back to "explored grey" matching the rest of the painted fog.
- Long-press / Ctrl+click pings suppressed during paint mode via `Canvas.prototype.ping` override.

**Party Marker** (button inside the size dialog):
- Toggle button: "Place Party Marker" places a persistent `_PartyMarker` token at the current brush position; "Remove Party Marker" deletes it. Single instance per scene.
- Visible to GM as a cyan aura icon (1×1 grid square). Invisible on the VTT client (`vttHidden` flag). Provides constant fog reveal in radius via Observer-shared sight.
- Use-case: "the party is here right now" — area around marker stays "currently lit", rest of painted fog is "explored grey". Matches classic D&D fog-of-war.
- Marker sight range = current brush size at placement.

**Reset Fog** (toolbar eraser icon, GM-only):
- Three-step reset: `canvas.fog.reset()` + `scene.update({'fog.reset': Date.now()})` + `canvas.perception.update({refreshVision, refreshLighting, refreshOcclusion}, true)`. All three needed for the canvas to actually redraw across clients.

**Helper-actor housekeeping:**
- Both `_FogBrush` and `_PartyMarker` actors are auto-created on first use and placed in a `_FoundryTableMode` folder (collapsible from the Actors sidebar).
- Migration on `ready` moves any pre-existing copies (from earlier branch builds) into the folder.

**Per-token drag-ruler suppression:**
- V13 introduced `Token.ruler` (BaseTokenRuler). Override `isVisible` getter to return false on flagged tokens — drag-ruler doesn't render on either GM or VTT for fogBrush / partyMarker tokens.

**Removed:**
- `defaultHiddenTokens` setting still registered for compat, but the v0.10/v0.11 attempts at custom fog brushing are fully superseded by this implementation.

### Changed — VTT-token-hide pipeline refactor

`applyHideForToken` now handles three explicit modes:
1. `fogBrush` flag → invisible everywhere (mesh + UI)
2. `partyMarker` flag → on GM: mesh visible, UI hidden (clean cyan icon, no nameplate/elevation/border). On VTT: invisible.
3. `vttHidden` flag → invisible on VTT client only (legacy behavior, unchanged)

UI parts list expanded to include `ring` and `aura` (dnd5e 5.x token children).

## [0.9.2] — 2026-05-02

### Fixed — V13 deprecation spam on token draw/refresh

`Token#target` was split into `targetArrows` + `targetPips` in V13. The legacy `target` getter still works but logs a "Deprecated since Version 13 — removed in V14" warning every time it is read. We were reading it on every `drawToken` and `refreshToken` to set its `visible` flag. Replaced with the two new graphic names — no more deprecation spam, behavior identical.

### Fixed — Eye icon in Token HUD now actually red when active

CSS specificity collision: Foundry's default `.control-icon.active` rule beat our scoped rule, so the icon stayed in Foundry's white/highlighted style instead of our red/yellow palette. Used `!important` on our color/border-color rules and dropped the `#token-hud`/`.token-hud` parent selector — the `.table-mode-vtt-hide` class is already specific enough. Now matches map-note HUD exactly: red when hidden, yellow on hover.

## [0.9.1] — 2026-05-02

### Fixed — Settings-not-registered crash on canvasReady

The 0.9.0 `vtt-token-hide` module read settings (`vttUserId`, `defaultHiddenTokens`) from inside `reapplyAll()` and `onPreCreateToken`. But Foundry's `canvasReady` hook can fire **before** the `ready` hook (where we register settings). Result: every world login crashed with `"foundry-table-mode.vttUserId" is not a registered game setting` and the `canvasReady` hook chain aborted.

Same root cause and fix as 0.7.3 (cursor patches): wrap settings reads in try/catch, return safe defaults during the early-lifecycle window. Once `ready` fires, settings work normally.

Also added a `reapplyAll()` call at the end of the `ready` hook to catch up on tokens that were drawn during the early `canvasReady` window (when our reapply was a no-op).

## [0.9.0] — 2026-05-02

### Changed — "Hidden tokens" is now VTT-only (vision-safe)

The previous "Default new tokens to hidden" behavior used Foundry's native `hidden: true` flag. That flag is binary: hides the token *and* blocks vision-sharing to the token's owners — even at Observer level. Result: a VTT user (Observer on a player actor) saw a black screen because their assigned PC's vision was suppressed by `hidden: true`.

This release replaces that mechanism with a **module-private flag** (`flags.foundry-table-mode.vttHidden`) that hides token sprites *only on the VTT client*. Token document is never marked hidden. Vision, fog and global illumination compute normally for the VTT user. GM and other players see all tokens as before.

### Added — Per-token VTT-hide toggle in the Token HUD

Right-click a token as GM → the standard Foundry Token HUD now includes a red/yellow eye button. Click it to toggle whether that specific token is visible on the VTT client. Same UX as the existing map-note HUD eye:

- Red `.active` = hidden on VTT
- Yellow on hover
- Default state = visible

### Added — "Toggle Visibility on VTT — All Tokens" toolbar button

New button in the Table Mode scene-controls category (user-secret icon). One click hides all tokens on the current scene from the VTT client; click again to reveal all. Mirrors the existing "Toggle All Map Notes" pattern.

### Renamed setting label

"Default new tokens to hidden + GM nameplate" → **"Default new tokens hidden on VTT + actor-name nameplate"**. Setting key (`defaultHiddenTokens`) is unchanged so your current value carries over. New behavior on token creation:
- Sets our flag (not Foundry's `hidden`)
- Sets `displayName: OWNER` (GM nameplate, hidden from players) — unchanged
- Sets `name: actor.name` — unchanged

### Migration note

Tokens that were previously created with `hidden: true` from the old setting are still natively hidden. Right-click each → toggle the standard hidden-eye OFF. Then optionally toggle the new VTT-hide eye ON to restore the table-TV invisibility without breaking vision.

## [0.8.2] — 2026-05-02

### Fixed — Scene Controls crash when other modules are active

Our `Table Mode` scene-control category had no `activeTool` defined. In a single-module dev environment this never mattered, but in production with other modules enabled (Carousel Combat Tracker, etc.), Foundry's SceneControls re-evaluation runs through code paths we didn't hit before — including the actor-drop path:

```
TokenLayer5e._onDropActorData → TokenLayer5e.activate
  → SceneControls.activate → #preActivate → #onToolChange → #onChange
  Cannot read properties of undefined (reading 'onChange')
```

Foundry resolves `controls[active].tools[activeTool]`, finds `undefined`, then crashes on `.onChange` (and on click, on `.button`). Symptom: viewbox toggle stuck on (every click crashed before reaching `disableViewbox()`), and console flooded with the two error variants on actor drag/drop.

Added a no-op `select` selector tool (matching core's pattern in the tokens category) and set `activeTool: 'select'`. Clicking the Table Mode category icon now activates the selector, not any of the action tools — the v0.1.3 lesson about button-tools-as-activeTool firing handlers on category click stays respected.

## [0.8.1] — 2026-05-02

### Changed — Default-hidden tokens also use actor name

The "Default new tokens to hidden" setting now also sets `token.name` to the linked Actor's name (instead of the prototype-token's default, which is often a generic like "Player Character" from the system template). When you drag an actor onto a scene, the placed token's nameplate matches the actor as you'd expect.

Hook now writes three fields on `preCreateToken`: `hidden: true`, `displayName: OWNER (40)`, `name: actor.name`.

## [0.8.0] — 2026-05-02

### Changed — Default-hidden tokens also get GM nameplate

The "Default new tokens to hidden" setting now also sets `displayName: OWNER (40)` on the placed token. The GM (technical owner of all tokens) sees a nameplate on every placed token — useful as a position label during combat with physical minis. Players see nameplates only on tokens they own (their PC).

Setting label updated to reflect the dual behavior: "Default new tokens to hidden + GM nameplate".

## [0.7.4] — 2026-05-02

### Added — Default new tokens to hidden

New module setting **"Default new tokens to hidden"** (default: off, opt-in). When enabled, every token placed on a scene starts with `hidden: true` — invisible to players. Suits the physical-minis workflow: GM drags tokens to track positions, players see only the map on the TV and place real miniatures. Reveal individual tokens via the standard right-click → eye toggle when needed.

Implemented via `preCreateToken` hook + `document.updateSource({ hidden: true })`. Covers drag/drop from sidebar, compendium drops, macro spawns, and MCP-driven creates.

## [0.7.3] — 2026-05-01

### Fixed — Settings-not-registered error cascade

The 0.7.2 cursor patches read `vttUserId` and `hideGmCursor` settings from inside `ControlsLayer.prototype.updateCursor`. But Foundry applies buffered `userActivity` socket events BEFORE the `ready` hook fires (and our settings register at `ready`). Result: every cursor update threw "setting is not a registered game setting", which cascaded through Foundry's hook system and broke viewbox, ping, and other features that depend on the same handler chain.

Wrap settings reads in try/catch. If settings aren't registered yet (early lifecycle), return `false` from `shouldSuppress` — patches let calls through normally. Once `ready` fires and settings are registered, suppression kicks in.

## [0.7.2] — 2026-05-01

### Fixed — Hide GM cursor: no more flicker

The 0.7.1 polling approach flickered: cursor was redrawn between hide-passes. New approach (inspired by Azzurite's cursor-hider): patch `ControlsLayer.prototype.updateCursor` and `updateRuler` so they early-return when this client should hide cursors. The cursor is **never drawn** in the first place — no flicker, no per-frame work.

`canvas.controls.cursors.removeChildren()` once on canvasReady (and on setting flip-on) cleans up any pre-existing cursor elements.

## [0.7.1] — 2026-05-01

### Fixed — Hide GM cursor actually works now

The 0.7.0 implementation hooked `userActivity` to hide GM-cursor visuals — but that hook doesn't fire in V13 builds we tested. Also, V13's `canvas.controls.cursors` children have no `.user` link, so per-user filtering wasn't possible. New approach:

- **Poll-based:** 150ms `setInterval` re-hides cursors while active. Lightweight (one iterator pass over typically 1–2 children).
- **Hides ALL cursor children**, not just GM. The VTT client is a table TV — players watching it have no reason to see anyone's mouse pointer. Acceptable simplification.
- Pings still rendered separately and remain visible.
- Polling stops automatically when setting toggles off, when user is not the active VTT user, or when canvas tears down.

## [0.7.0] — 2026-05-01

### Added — Hide GM cursor on VTT

New module setting **"Hide GM cursor on VTT"** (default: on). Suppresses the GM's mouse cursor and ruler on the VTT client. Players sitting at the table don't see the GM dragging their cursor around while prepping the next reveal. Pings remain visible — so the GM can still draw attention to specific spots, intentionally.

Implemented via `userActivity` hook + `canvasReady` sweep on the VTT client. For each GM user's activity, we set `cursor.visible = false` after Foundry processes the update.



### Fixed

- **Right-click on note no longer triggers canvas pan-drag.** V13's right-mouse-button starts a pan gesture on pointerdown — our handler ran on the completed click but didn't `preventDefault`, so the pan continued running and the user couldn't release the canvas. Now we call `preventDefault` + `stopPropagation` on both the PIXI event and the underlying browser event, and override both `_onClickRight` and `_onClickRight2` (V13 uses the latter for completed clicks on placeables).
- **HUD position back to overlapping upper-left of note** (was hovering too far above in 0.6.9). Wrapper is `pointer-events: none` so the note remains right-clickable underneath; only the eye-button captures clicks.

## [0.6.9] — 2026-05-01

### Fixed

- **Right-clicking the same note again now toggles the HUD off.** Previously the HUD overlay captured pointer events, so the second right-click hit the HUD instead of the note — and clicks that fell off the HUD reached the canvas, causing scene-pan. Wrapper is now `pointer-events: none`, only the button itself captures clicks. Right-clicks anywhere else fall through to the note (or canvas, as appropriate).
- **HUD positioned above the note** instead of overlapping it. Visually clearer and reinforces the click-through behavior.
- **Deprecation warning gone:** `BasePlaceableHUD#clear` → `#close` (V13 deprecation, removed in V15). Falls back to `clear` for older builds.

## [0.6.8] — 2026-05-01

### Removed

- **"Reload TV Embed" toolbar button.** Same effect can be achieved by clicking the journal TV-icon twice (close + open) which reloads the iframe. Marginal benefit didn't justify the toolbar slot. Easy to add back if needed.

## [0.6.7] — 2026-05-01

### Changed

- **Default embed window 1024×1200** (from 920×1180). Eliminates horizontal scrollbar that appeared on Homebrewery PHB-format brews at narrower widths. Defaults matter — the goal is that the GM never has to touch the VTT machine to resize.

## [0.6.6] — 2026-05-01

### Changed

- **Removed render-type dropdown.** Auto-detection by URL file extension covers Homebrewery share links and direct image URLs (`.png/.jpg/...`) reliably enough that the explicit override added in 0.6.5 was unnecessary clutter. If auto fails for some host in the future, we'll add it back.
- **Default embed window size bumped** from 900×1100 to 920×1180 — gives Homebrewery PHB pages a bit more vertical breathing room. Window is resizable; Foundry persists position across sessions.

## [0.6.5] — 2026-05-01

### Added — Render-type override and Homebrewery toolbar clip

- **"Render as" select** next to the Embed URL field: `Auto` (default — uses extension/MIME detection), `Iframe` (force iframe), `Image` (force `<img>`-with-`object-fit:contain`). Use `Image` for URLs without a clear file extension (Google Images thumbnails, signed CDN links, etc.) where auto-detection misses.
- **Homebrewery navbar auto-clipped (~90px)** when the embed URL hostname is `homebrewery.naturalcrit.com`. CSS-clip-trick on our iframe wrapper — we can't inject CSS into the cross-origin iframe content, but we own the iframe element and pull it up under an `overflow:hidden` container so the host's toolbar scrolls out of view.

### Limitations

- Homebrewery's "Notice" popup is a centered modal — can't clip it. User dismisses once via the X. Homebrewery may or may not remember dismissal across sessions (not under our control).
- Clipping is per-host hard-coded for now. Other hosts get no clip. If a future host needs it, add to `clipTopForHost()` in `embed-url.js`.

## [0.6.4] — 2026-05-01

### Reverted

- Homebrewery `/share/` → `/print/` URL rewrite from 0.6.3. The `/print/{id}` endpoint redirects unauthenticated visitors to the Homebrewery homepage for shared brews — it's only valid for the brew's authors. Paste `/share/` URLs again; Homebrewery toolbar chrome remains visible (cross-origin iframe limitation, no public chrome-less endpoint).

## [0.6.3] — 2026-05-01

### Added — Smarter URL handling for TV Embed

- **Auto-rewrite Homebrewery share URLs** to the chrome-less `/print/` variant (was: `/share/{id}` showed NaturalCrit toolbar + notice popup; now: `/print/{id}` renders the brew directly). Paste either URL form — we normalize automatically.
- **Image URLs (`.png/.jpg/.gif/.webp/.svg/.avif/.bmp/.ico`) now render as a centered `<img>`** with `object-fit: contain` on black background, instead of a top-left-anchored iframe with white background. Use for NPC portraits, scene reveals, monster art, etc.

## [0.6.2] — 2026-05-01

### Fixed — TV Embed iframe was empty

The iframe inside the embed window rendered with no `src` attribute — the URL never reached the template via HandlebarsApplicationMixin's part-context plumbing in V13. Switched the embed window to raw `ApplicationV2` with `_renderHTML` / `_replaceHTML` returning the iframe HTML directly with `src` baked in. No template file involved.

## [0.6.1] — 2026-04-30

### Changed — TV Embed renders in a Foundry window (not full-screen overlay)

The TV embed now opens as a regular Foundry ApplicationV2 window — draggable, resizable, with the standard window header and close button. Foundry UI stays visible around it, just like a journal sheet. Better fit for the "in-game iframe" UX than the previous full-screen overlay.

- Default size 900×1100 (PHB-page-ish aspect)
- Title shows the journal page name
- Close via X like any Foundry window
- Reload toolbar button still works on the active window



### Added — TV Embed URL (live-update shop signs / handouts)

Push any URL as a full-screen iframe to the VTT client. Designed for displaying GMBinder/Homebrewery share links, image hosts, or any embeddable page edge-to-edge on the table TV with no Foundry chrome.

**Authoring:**
- Open any text journal page → new "Push to TV as iframe" field at top of edit form
- Paste URL (e.g. `https://homebrewery.naturalcrit.com/share/xxx`) → save
- The TV-icon in the journal header now pushes this URL instead of the journal sheet

**Play:**
- Click TV-icon → full-screen iframe overlay on VTT client (z-index 9999)
- Click again → close overlay
- New "Reload TV Embed" toolbar button — refreshes the iframe (use after editing the source page externally to pick up changes)

**Live-update workflow:** Edit shop sign on Homebrewery → save → click "Reload TV Embed" in Foundry → players see new version immediately. No PDF/PNG export step.

### Socket protocol

- Added `embed.open`, `embed.close`, `embed.reload` message types.

## [0.5.7] — 2026-04-30

### Build / Infra

- **One-command release:** `npm run release` does build → zip → commit → push → gh release. Pre-flight checks (on main, tag doesn't exist, CHANGELOG has matching entry).
- Extracted `build-zip.ps1` from manual PowerShell command — single source of truth for zip layout (forward-slash paths, includes dist/src/manifest/readme/license/changelog).
- Release notes auto-extracted from CHANGELOG section for the version.

No code changes.

## [0.5.6] — 2026-04-30

### Build / Infra

- **Versioned bundle filename:** `dist/table-mode-v{version}.js`. Solves CDN/browser-cache hell — every release has a unique URL so caches can't serve a stale module. Single source of truth: `package.json` version drives both the bundle filename and `module.json` (synced via `scripts/sync-manifest.mjs` post-rollup).
- `npm run build` now: clean `dist/` → rollup → sync `module.json`. One command, always consistent.

No code changes.

## [0.5.5] — 2026-04-30

### Fixed — Release zip path separators

Earlier release zips used Windows-style backslash separators in archive entry names (e.g. `dist\table-mode.js`). The ZIP spec mandates forward slashes — backslashes are non-portable and cause unreliable extraction on Linux Foundry installs. Re-release with forward slashes only. No code changes.

This explains intermittent Linux Foundry update failures since v0.5.0 (works locally on Windows because Windows tooling normalizes both).

## [0.5.4] — 2026-04-30

### Added — Toggle All Map Notes (toolbar)

New tool in the Table Mode toolbar (eye icon). Click to toggle player visibility for every map note on the current scene. If any note is visible, hides them all; otherwise shows them all. Uses the same per-note semantics — updates the linked page (or entry) ownership.

### Cleanup

- Removed `_onClickRight2` alias on Note prototype (speculative defensive code from debugging — never confirmed needed).
- Removed `globalThis.*` fallbacks for V13 APIs (foundry.applications.* is always present in V13).
- Removed happy-path console logs from install + canvasReady + assignment. Error logs remain.

## [0.5.3] — 2026-04-29

### Fixed

- **Right-click HUD activation now works on all V13 builds.** Previous versions relied on patching `NotesLayer.prototype.hud` getter so Foundry's default `_onClickRight` could bind the HUD. On some V13 builds that property is non-configurable and the patch silently fails — Foundry then crashes on `null.object` and the right-click does nothing. We now override `Note.prototype._onClickRight` directly and bind `canvas.hud.note` ourselves. No more dependence on the layer-getter indirection.

### Diagnostics

- One log line per install + canvasReady so future regressions surface in console.

## [0.5.2] — 2026-04-29

### Fixed

- **NoteHUD visibility toggle now actually hides the note for players.** Previous versions updated `NoteDocument.ownership`, but Foundry's note-visibility check tests the *linked JournalEntry's* (or page's) ownership — not the placeable's. We now update `note.document.page ?? note.document.entry` instead, matching MEJ's approach.

### Cleanup

- Removed verbose diagnostic logging that was added in 0.5.1 to chase the deploy issue. Errors still log; happy-path is silent.
- Removed redundant `ready`-hook fallback for HUD setup — `canvasReady` is sufficient.

## [0.5.1] — 2026-04-29

### Diagnostics

- Verbose logging added to NoteHUD install path (v0.5.0 silently failed to set `canvas.hud.note` in the field). Each step now logs: API resolution, class build, canvas.hud presence, instantiation outcome.
- Added `ready`-hook fallback in addition to `canvasReady` — covers cases where canvas.hud isn't available when canvasReady fires.

## [0.5.0] — 2026-04-29

### Added — Map Note quick-toggle (MEJ-style)

Right-click a map note as GM to open a small HUD with an eye-icon. Click the icon to toggle player visibility for that note: hidden = `ownership.default = NONE` (note icon disappears for all players), visible = `ownership.default = OBSERVER`. Button gets a red `.active` state when the note is hidden.

Implemented via:
- `Note.prototype._canHUD` override (GM + note must have an entry)
- `NotesLayer.prototype.hud` getter pointing at `canvas.hud.note`
- `canvas.hud.note` instance built from a V13 `BasePlaceableHUD` + `HandlebarsApplicationMixin` subclass

Standalone — does not currently coexist with Monk's Enhanced Journal (which owns the same `canvas.hud.note` slot).

## [0.4.9] — 2026-04-22

### Fixed

- `goToPage(pageId, anchor)` was called with the wrong signature — V13 expects `goToPage(pageId, { anchor })` (options object). Anchor was silently ignored, which is why heading navigation never worked.

### Changed — major simplification

- **Permission elevation removed.** Now uses V13's built-in `tempOwnership: true` render option — Foundry grants observer access for the duration of the render without persisting an ownership change.
- Render uses the canonical V13 options: `{ mode, pageId, anchor, tempOwnership }`. All navigation happens in the initial render call; a single 200ms safety retry remains as a belt for edge cases.
- Removed: `elevateOwnership`, `revertOwnership`, state tracking for `prevOwnership`/`elevated`. ~50 lines of gymnastics replaced with one render-options flag.

## [0.4.8] — 2026-04-22

### Fixed

- **Heading-anchor sidebars:** journals containing pages with multiple H2/H3 sections show each heading as its own sidebar entry. Previously we sent a heading's id as if it were a page id (which failed — headings aren't pages). Now we resolve `{pageId, anchor}` from the sheet's TOC (`_pages[pageIndex]`) and pass the anchor to `goToPage(pageId, anchor)` on VTT so it scrolls to the right section.

### Socket protocol

- `journal.open` payload adds optional `anchor` field.

## [0.4.7] — 2026-04-22

### Fixed

- Page navigation no longer passes `pageIndex` to `render()`. Sheet subclasses (core, dnd5e, MEJ) interpret pageIndex inconsistently — some use sort-order, others creation-order. Now relies on `pageId` + `goToPage()` exclusively, with a second `goToPage` after 500ms as a safety retry for journals with deferred TOC initialization.

## [0.4.6] — 2026-04-22

### Fixed

- **Wrong page displayed on VTT** when the journal had pages that had been reordered. `app.pageIndex` indexes into the UI's sort-order, but `journal.pages.contents` is in creation order — mismatch caused off-by-one (or more) errors. Both GM-side resolve and VTT-side lookup now use a sort-aware `sortedPages()` helper.

## [0.4.5] — 2026-04-22

### Changed

- Journal page list sidebar is now always hidden on the VTT client. Players at the table see only the current page content — they don't need page navigation. Applies independent of the Hide VTT UI setting.

## [0.4.4] — 2026-04-22

### Fixed

- **Journal push now renders in single-page mode** at the requested page (was rendering all-pages scrollable mode via `journal.show()`).
- **Permission-induced dnd5e crash avoided via targeted elevation.** GM-side temporarily grants the VTT user Observer permission on the journal, then reverts the explicit entry back to inherited default on close. This handles the original dnd5e 5.3 crash without the display-mode side effects of `journal.show()`.

### Changed

- Rolled back to custom socket for open (v0.4.3 used `journal.show()`). Custom socket gives full control over render options (mode, pageIndex, pageId).

## [0.4.3] — 2026-04-22

### Fixed

- Journal push no longer crashes when the VTT user lacks full page-level permissions. We now use Foundry core's built-in `JournalEntry.show(users, {pageId})` for the open path — core handles permission elevation and rendering, sidestepping a dnd5e 5.3 render-time crash in `JournalEntrySheet5e._onRender → getPageSheet`.

### Changed

- Open path now piggybacks Foundry core. Close path still uses our socket (core has no "un-show" counterpart).

## [0.4.2] — 2026-04-22

### Fixed

- Multi-page journal on VTT now shows content instead of a blank page. Page id + index are now passed as render options on the first render call (was a deferred `goToPage` that raced the sheet's own initialization).

### Changed

- Journal button tooltip is now a single static string: "Show / Hide on VTT". Simpler, no state-dependent update.

## [0.4.1] — 2026-04-22

### Added

- **Page-specific push:** when pushing a multi-page journal, the currently-displayed page on the GM is opened on VTT (not just the default page).
- **State sync:** if the VTT user manually closes a pushed journal (Escape / X), the GM button reverts to its "Show on VTT" state.

### Changed

- Tooltip wording: "Show on VTT" / "Hide on VTT" (was "Open / Close").

### Socket protocol

- Added `journal.state` message (VTT → GM close notification).

## [0.4.0] — 2026-04-22

### Added — Journal push/close toggle

A TV icon button injected into every journal sheet header (GM-only). Click once to open the journal on the VTT client; click again to close it. Button state reflects the last command sent (amber = open, default = closed).

Works for core JournalSheet and JournalEntrySheet variants. Multi-page journals open at their default page.

### Socket protocol

- Added `journal.open` and `journal.close` message types.

## [0.3.1] — 2026-04-22

### Changed

- Collapsed the 7 per-element VTT UI toggles into a single **Hide VTT UI** switch. In the common-display use case, you either want a clean canvas or you don't — individual toggles added config noise without real value. Anyone needing granular control can override with custom CSS.
- Broadened the hide selector to cover V13's actual layout: `#ui-left`, `#ui-right`, `#ui-top`, `#ui-bottom`, `#scene-controls`, `#chat-notifications`, `#pause`, etc.

### Fixed

- V13 UI elements now actually hide. Previous selectors (`#controls`, `#sidebar`) targeted old IDs — V13 uses `#scene-controls` and `#ui-right` wrapper. Hiding the wrapper rather than individual components fixes this.

## [0.3.0] — 2026-04-22

### Added — VTT UI cleanup

Seven per-element toggles in module settings that hide UI chrome on the VTT client only (not GM or other players):

- Hide VTT Sidebar
- Hide VTT Chat
- Hide VTT Scene Navigation
- Hide VTT Player List
- Hide VTT Hotbar
- Hide VTT Scene Controls
- Hide VTT Foundry Logo

Changes apply immediately on the VTT client without reload.

### Added — Reload VTT

New toolbar button in the Table Mode category: **Force Reload VTT Client**. Sends a `client.reload` socket message; VTT calls `location.reload()` after a 150ms delay (lets notifications render).

### Socket protocol

- Added `client.reload` message type.

## [0.2.2] — 2026-04-22

### Fixed

- Viewbox drag/resize events now fire. Registered handlers on the graphics objects themselves (not `canvas.stage`), enabled `interactiveChildren`, and switched to `eventMode = 'dynamic'`. Logs `[foundry-table-mode] drag start` to console when a drag begins.

### Added

- **VTT Screen Aspect Ratio** setting — fallback when auto-detect from VTT client misses. Options: Auto, 16:9, 16:10, 4:3, 21:9, 32:9. Changes apply immediately to an active viewbox.

## [0.2.1] — 2026-04-22

### Fixed

- Viewbox move/resize interaction now works — switched to `canvas.stage.toLocal()` for coord conversion and `globalpointermove` for drag tracking.
- Sync button no longer triggers the `onClick` deprecation warning (V13 uses `onChange`).
- **VTT viewport now matches viewbox exactly.** The viewbox aspect ratio is locked to the VTT client's actual screen aspect (announced via a new `client.hello` handshake on ready and on window resize). VTT uses `max` scale so the viewbox fills the screen with no extra visible area.

### Changed

- Move/resize handles redesigned: left-click-drag anywhere on the box to move; bottom-right circle with diagonal-arrow icon to resize. Only one handle now.
- VTT client announces its window aspect + dimensions to the GM via `client.hello`.

## [0.2.0] — 2026-04-22

### Added

- **Viewbox** — draggable rectangle on the GM canvas defining exactly what the VTT client frames. Toggle from the Table Mode toolbar.
- Move handle (top-left) and resize handle (bottom-right) on the viewbox.
- Viewbox state persists as a scene flag — each scene remembers its viewbox.
- VTT client auto-computes pan/zoom from viewbox dimensions vs its own window size.

### Socket protocol

- Added `viewbox.update` and `viewbox.clear` message types.

## [0.1.4] — 2026-04-22

### Fixed

- Sync Viewport fired twice per click (once from `onClick`, once from `onChange`). Removed the `onChange` handler.

## [0.1.3] — 2026-04-22

### Removed

- **Lock Viewport to GM** tool — removed in favor of the upcoming Viewbox model (v0.2.0). Having both was confusing; Viewbox is the single viewport paradigm going forward.

### Changed

- VTT User dropdown now excludes only the Gamemaster role (4). Assistant GM (3) and Trusted Player (2) are allowed.
- Sync Viewport toolbar is now the only tool in the Table Mode category. Removed `activeTool` default so clicking the category button does not auto-fire sync.
- Sync confirms with a notification on success.

## [0.1.2] — 2026-04-22

### Fixed

- Sync Viewport button now fires its handler — V13 button-type tools use `onClick`, not `onChange`.

### Changed

- VTT User dropdown filters out GM accounts. The VTT client is always a player account.

## [0.1.1] — 2026-04-22

### Fixed

- VTT User dropdown in module settings was empty — settings are now registered on the `ready` hook (when `game.users` is populated) instead of `init`.

## [0.1.0] — 2026-04-22

### Added

- Viewport sync: GM pushes current pan/zoom to designated VTT user (`Sync Viewport` tool)
- Viewport lock: continuous mirroring of GM pan/zoom to VTT user (`Lock Viewport` toggle)
- Module setting: "VTT User" picker (which user receives viewport commands)
- Scene Controls tool group with sync/lock/unlock buttons
- i18n scaffold (English)
- Native `game.socket` transport (no library dependency)
