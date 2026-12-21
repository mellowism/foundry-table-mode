# Foundry Table Mode

**Turn a TV on your table into a clean battle map.** Lay a TV flat on the table, put miniatures on it, and let Foundry draw the map. The TV shows only the map: no interface, no GM cursor, no hidden tokens. You run everything from your own laptop: what the TV shows, fog of war, handouts, tokens.

You don't need a custom gaming table. Any TV or monitor laid flat (or on a stand) works.

## Contents

- [How it works](#how-it-works)
- [What you need](#what-you-need)
- [Install](#install)
- [First-time setup](#first-time-setup)
- [Feature tour](#feature-tour)
- [Features that need dnd5e](#features-that-need-dnd5e)
- [Settings reference](#settings-reference)
- [Things this module changes](#things-this-module-changes)
- [Limitations](#limitations)
- [Compatibility](#compatibility)
- [Troubleshooting](#troubleshooting)
- [For macros and other modules](#for-macros-and-other-modules)
- [Build from source](#build-from-source)
- [Screenshots](#screenshots)

## How it works

There are two Foundry clients at the table:

1. **You, the GM**, on your laptop as usual.
2. **The TV**, a second browser logged in to the same world as a dedicated Player user (for example "TV").

Table Mode knows which user is the TV. On that client it hides the whole interface and shows only the part of the map you choose. On your client it adds a Table Mode toolbar and a few shortcuts for running a game in person.

## What you need

- **Foundry VTT v14.**
- **A TV or monitor** for the table, and **a second device to drive it**: a mini PC, a stick PC, a second laptop, or a second browser window on your own laptop dragged to the TV (extended display).
- **A Foundry user for the TV** with the **Player** role. Not Trusted Player and not Assistant GM: those roles can see or do more than the table should (an Assistant GM sees hidden tokens, for example).
- **Fullscreen on the TV.** Press F11 in the TV's browser, or start it in kiosk mode (for example Chrome or Edge with `--kiosk https://your-foundry/join`), so no browser bars show on the table.
- Tips: turn off the TV's sleep timer and eco dimming, and keep the TV browser's zoom at 100%.

Any game system works. A few extras use dnd5e when it's there (see [Features that need dnd5e](#features-that-need-dnd5e)).

## Install

In Foundry: **Add-on Modules → Install Module**, paste this manifest URL and press Install:

```
https://github.com/mellowism/foundry-table-mode/releases/latest/download/module.json
```

Then enable **Foundry Table Mode** in your world (**Game Settings → Manage Modules**).

Optional companions: [Mellow Moods](https://github.com/mellowism/mellow-moods) (scene moods and ambience) and [Mellow Spell Launcher](https://github.com/mellowism/mellow-spell-launcher) (adds a Spells entry to the token menu).

## First-time setup

1. **Make the TV user.** *Game Settings → Users → Create User*: name it "TV", role **Player**. Give it a password if your server can be reached from outside.
2. **Pick it.** *Configure Settings → Foundry Table Mode → **TV user***: choose the TV user. A user you just made shows up here without reloading.
3. **Log the TV in.** On the TV's device, open your Foundry URL, log in as the TV user, and go fullscreen (F11 or kiosk mode). The TV now shows the map with no interface.
4. **Activate a scene** on your laptop. A cyan outline on your map marks what the TV shows.
5. **Frame the TV.** Press **Viewbox** in the Table Mode toolbar (left), then drag the outline to move it and the corner handle to resize it. The TV follows.
6. **Optional: true miniature scale.** Measure the width of the TV's lit picture (not the frame) in millimetres and set **TV picture width (mm)**. Set **Square size on TV (mm)** to the grid your minis use (for example 25 for 25 mm bases). One grid square on the TV is now exactly that size. Double-click the viewbox to snap back to this scale after resizing by hand.
7. **Optional: tidy your GM screen.** *Customize…* hides map tools and sidebar tabs you never use, and picks the entries of the token menu. Nothing is hidden until you tick it.

## Feature tour

**On the TV**
- **Viewbox:** the TV shows the area inside the outline on your map; move or resize it and the TV pans smoothly.
- **Hidden on the TV:** the interface, your cursor and ruler, measured templates and spell areas, and tokens until you show them (per token, or **Show / hide all tokens on TV** in the toolbar). New tokens can start hidden on the TV, for when the minis are the tokens.
- **Place names:** map-note names on the TV always, never, or while you hover the note (**Place names on TV**).
- **Fog brush:** paint to reveal fog of war on the TV; brush size in squares; **Reset fog** with a confirmation.
- **Party marker:** pick an actor (for example a Party actor) under **Party marker** and drag it onto the map. Its vision reveals the map on the TV while the token itself stays hidden.
- **Placement rings:** when combatants are in an encounter but combat has not begun, the TV draws a ring under each visible combatant (red hostile, blue friendly, yellow neutral) so players know where to put their minis.
- **Spell areas while you aim:** while you place a spell template, the TV shows the area and the squares it covers, following your mouse.
- **Show on TV:** images, journal pages, PDFs, videos and links appear in a large box over the map, one at a time. Right-click a picture (in a journal, sheet or chat), an actor (its portrait) or a journal; press the TV icon in a journal's or image's title bar; or use **Show on TV…** in the toolbar for a link or file. An **On TV** pill at the top of your screen turns pages and hides it; **Clear TV** in the toolbar does the same. The TV user needs no access to the journal.
- **Reload TV** in the toolbar when the TV's browser has gone stale.

**For the GM**
- **Token menu:** right-click a token for a short list: show/hide on TV, HP (`-7` damage, `+5` heal), conditions with a filter, target, combat, light, open sheet, delete, and more. **Alt + right-click** opens Foundry's own token HUD.
- **Quiet move:** **Ctrl + drag** a token to move it with no ruler, no path and no wall checks.
- **Scenes start from silence:** activating a scene stops every playlist except the scene's own (can be turned off).
- **Rotate my view:** sitting at the short side of the table? Turn your map 90° or 180° on your laptop so it matches the TV as you see it. The TV never rotates.
- **Never pause:** the world starts unpaused and any pause is lifted at once (off by default).
- **TV volume:** a separate volume for the TV's music, ambience and effects, for macros or Stream Deck dials (see below).

## Features that need dnd5e

These parts read dnd5e data and do nothing, or are not offered, on other systems:

| Feature | Why |
|---|---|
| **Shops** (shop pages, Fill wares…, price board on the TV) | dnd5e prices, coins, item types and rarities. Not offered on other systems. |
| **Rarity pricing** in shops | DMG 2024 price by rarity when an item has no price. |
| **HP ± in the token menu** | dnd5e hit points and damage rules (temp HP first). |
| **Spell-area preview on the TV** | Built for dnd5e's spell templates (placed as Regions in v14). |

## Settings reference

*Configure Settings → Foundry Table Mode:*

| Setting | Scope | What it does |
|---|---|---|
| **TV user** | World | The Player user the TV is logged in as. Required. |
| **Customize…** | World | Token menu entries; GM map tools and sidebar tabs to hide. Nothing hidden by default. |
| **Advanced…** | World | Set-once and troubleshooting settings (below). |
| **TV picture width (mm)** | World | Width of the TV's lit picture. With the square size, sets miniature scale. 0 = off. |
| **Square size on TV (mm)** | World | Grid square size on the TV for miniature scale. Default 35. |
| **Rotate my view** | This computer | Off, north left, north right or north down. Never applies to the TV. |
| **Never pause** | World | Start unpaused and lift any pause at once. Default off. |
| **Stop all audio when a scene is activated** | World | Stop every playing playlist except the new scene's own. Default on. |
| **Place names on TV** | World | Off, always, or when you hover the note. |
| **Party marker** | World | The actor whose tokens act as the hidden party marker. |
| **Debug logging** | This computer | Extra Table Mode messages in the browser console. Default off. |

*Advanced…:*

| Setting | What it does |
|---|---|
| **New tokens hidden on TV** | New tokens stay off the TV until you show them (for minis). |
| **Trim Homebrewery menu bar** | Hide Homebrewery's top bar when showing a Homebrewery link. |
| **TV aspect ratio** | Auto (detected from the TV) or a fixed ratio. |
| **TV pan speed (ms)** | How long the TV takes to pan to a new view. |
| **Keep visible on TV (CSS selectors)** | Other modules' interface to keep on the TV, for example `#combat-dock`. |

## Things this module changes

So nothing surprises you:

- **Helper actor and folder.** The fog brush uses an actor named `_FogBrush` in an actor folder `_FoundryTableMode`. Both are made the first time you use the fog brush. Worlds from older versions may also have a `_PartyMarker` actor there; it is no longer used.
- **Observer on the party marker.** When an actor becomes the party marker, the TV user gets Observer permission on that actor, so the TV sees through it. A notification tells you when this happens.
- **Scene activation stops audio.** By default, activating a scene stops all other playlists. Turn off **Stop all audio when a scene is activated** to keep them playing.
- **Right-click on tokens is replaced** for the GM by the Table Mode token menu. **Alt + right-click** gives Foundry's own HUD. Players are unaffected. Untick entries in *Customize…*; with none ticked, right-click is Foundry's again.
- **Right-click on images** (in journals, sheets and chat) shows a small "Show on TV" button for the GM. **Alt + right-click** gives the browser's own menu.
- **Right-click on map notes** opens a small HUD for the GM to show or hide the note for players.
- **The TV user's interface is hidden** with a stylesheet on that client only.

## Limitations

- **One TV.** There is one TV user per world.
- **The TV must be a non-GM user**, ideally with the Player role (see above).
- **Foundry v14 only.** Version 0.34 was the last to run on v13.
- **English only** for now. Translations are welcome.

## Compatibility

- **Foundry:** v14 (verified on 14.371).
- **Systems:** any; extras for dnd5e (verified with dnd5e 6.1.2).
- **Modules:** works with Combat Tracker Dock (keep `#combat-dock` under *Keep visible on TV*), Mellow Moods and Mellow Spell Launcher.

**Core patches.** Table Mode does not use libWrapper. It replaces a few Foundry methods directly; each replacement calls the original where it doesn't take over. If another module patches the same methods without calling the previous version, one of the two may stop working:

| Method | File | Why |
|---|---|---|
| `Token.prototype._onClickRight` | `token-menu.js` | Token menu on right-click (Alt + right-click and non-GMs get the original). |
| `Note.prototype._canHUD`, `isVisible`, `_onClickRight`, `_onClickRight2` | `note-hud.js` | Map-note HUD for the GM; visibility of notes without a journal. |
| `ControlsLayer.prototype.updateCursor`, `updateRuler` | `hide-gm-cursor.js` | Hide the GM's cursor and ruler on the TV. |
| `HeadsUpDisplayContainer.prototype.align`, `BasePlaceableHUD.prototype.setPosition` | `gm-rotation.js` | Keep HUDs upright and in place with *Rotate my view* (no effect while it's off). |

## Troubleshooting

- **The TV still shows the interface.** Check that *TV user* is the user the TV is logged in as, then press **Reload TV**.
- **The TV user isn't in the TV user list.** It must not be a Gamemaster. Close and reopen *Configure Settings*.
- **The TV shows the wrong area or looks stretched.** Press **Viewbox** and frame it again; check *Advanced… → TV aspect ratio* is Auto and the TV browser's zoom is 100%.
- **Fog isn't revealed on the TV.** The scene needs Token Vision and Fog Exploration on, and the party marker or fog brush on the map.
- **The party marker reveals nothing.** Pick the actor under *Party marker*, drag a token of it onto the map, and check the token has a vision range.
- **Music I started stops when I change scene.** That's *Stop all audio when a scene is activated*; turn it off.
- **I need Foundry's own token HUD.** Alt + right-click.
- **Something else.** Turn on *Debug logging* on both computers, reproduce the problem, and open an [issue](https://github.com/mellowism/foundry-table-mode/issues) with the browser console output (F12).

## For macros and other modules

TV volume (Foundry's volume sliders are per computer, so yours never reach the TV):

```js
const tv = game.modules.get("foundry-table-mode").api.tvVolume;
tv.nudge("music", 0.05);      // types: music, environment, interface
tv.set("environment", 0.4);   // slider position 0..1
tv.toggleMute("interface");
tv.label("music");            // "TV Music\n60%", for a Stream Deck title
```

Stream Deck + (Material Deck → Custom Actions on a dial): *On Dial* `tv.nudge("music", ticks * 0.02); button.setTitle(tv.label("music"));`, *On Press* `tv.toggleMute("music"); button.setTitle(tv.label("music"));`.

Hooks and API:

- `Hooks.on("tableMode.sceneAudioStopped", scene => …)` fires on the GM client after a scene's activation has stopped the old audio, also when stopping is turned off. Start your own scene audio there to avoid racing it.
- `game.modules.get("foundry-table-mode").api.toggleRings()` shows or hides placement rings at any time.

## Build from source

`dist/` is not in git. To build:

```
npm ci
npm run build
```

This writes `dist/table-mode-v<version>.js` and syncs `module.json`. To try it, link or copy the repository folder to Foundry's `Data/modules/foundry-table-mode`.

Releasing (maintainer): add a `[x.y.z]` section to `CHANGELOG.md`, bump `package.json`, then `npm run release`. It builds, zips, commits, pushes and creates a GitHub release with the zip and `module.json`.

## Screenshots

<!-- Screenshots go here: the table with the TV and minis, the GM screen with the viewbox outline, the token menu, a shop on the TV. -->

## License

MIT, see [LICENSE](LICENSE).
