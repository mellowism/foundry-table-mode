# Foundry Table Mode

**Turn the TV on your table into a clean battle map.** A dedicated TV client shows only the map: no interface, no GM cursor, no hidden tokens. You steer what it shows from your own computer, reveal fog with a brush, push journals to the screen and run tokens from a fast right-click menu.

Made for in-person play: a GM computer plus a TV (or a screen laid flat) with miniatures on it. Any game system; a few extras use dnd5e when it's there. Foundry v13–v14.

## Requirements

| | |
|---|---|
| **Needs** | Foundry v13 or v14, and a Foundry **user for the TV** (a player account the TV's browser logs in as) |
| **Works with** | [Mellow Moods](https://github.com/mellowism/mellow-moods) and [Mellow Spell Launcher](https://github.com/mellowism/mellow-spell-launcher) (optional) |

## Install

Add-on Modules → Install Module → paste the manifest URL:

```
https://raw.githubusercontent.com/mellowism/foundry-table-mode/main/module.json
```

## Set up (once)

1. Make a player user for the TV and log the TV's browser in as it.
2. *Configure Settings → Foundry Table Mode → **TV user**:* pick that user.
3. Optional, for true miniature scale: **TV picture width (mm)** and **Square size on TV (mm)** (e.g. 25 mm squares for 25 mm bases).

The TV now shows the map only. Everything below is done from the GM's computer.

## What it does

**The TV**
- **Viewbox:** a faint outline on your map shows what the TV shows. Press **Viewbox** in the Table Mode toolbar to move or resize it; the TV follows smoothly. With the mm settings, one square on the TV is exactly one square on your minis (double-click the box to snap back to that scale).
- **Hidden on the TV:** the interface, your cursor, measured templates and spell areas, and tokens until you show them (**Show / hide all tokens**, or per token). Map notes show their names if you want (**Place names on TV**).
- **Fog brush:** paint to reveal fog of war on the TV; **Reset fog** in the same window.
- **Party marker:** drag the actor you pick under **Party marker** (e.g. a Party actor) onto the map: its vision reveals the map on the TV while the token itself stays hidden.
- **Placement rings:** when a combat is set up (before Begin Combat), the TV shows a ring under each visible combatant — red hostile, blue friendly — so players know where to put their minis. `api.toggleRings()` shows them any time.
- **Show on TV:** images, journal pages and PDFs appear in a large box over the map on the TV, one thing at a time. Right-click a picture in a journal, sheet or the chat, an actor (its portrait) or a journal in the sidebar, or press the TV icon in a journal's or image window's title bar. **Shops:** make a journal page a shop (⋮ menu → *Make this page a shop*, or *Add shop page* on a journal). A panel under the page takes items dragged in, with quantity, price (written, the item's own, or by rarity), markup and a shopkeeper; **Fill wares…** stocks it from your compendiums. **Show shop on TV** shows a price board that follows every change. **Show on TV…** in the toolbar takes a link (e.g. a Homebrewery handout) or a file (image, PDF, video). PDFs show one page at a time. While something is shown, a small **On TV** pill at the top of your screen turns pages (◀ ▶, "3 / 12") and hides it (✕); **Clear TV** in the toolbar does the same. The TV user needs no access to the journal.
- **Reload TV** when the TV's browser has gone stale.

**The GM**
- **Token menu:** right-click a token for a clear list: Show/hide on TV, HP (`-7` damage, `+5` heal), Conditions (with a filter field), Target, Add to combat, Light, Movement, Open sheet, Delete, Spells (with Mellow Spell Launcher) and more. **Customize…** in the settings picks the entries. **Alt + right-click** gives Foundry's own HUD; players are unaffected.
- **Ctrl + drag** moves a token quietly: no ruler, no path, no walls.
- **A new scene starts from silence:** activating a scene stops what plays, except the scene's own playlist.
- **Rotate my view** (per computer): sitting at the short side of the table, turn your map 90° so it matches the TV as you see it. The TV is never rotated.
- **Never pause:** the world starts unpaused, and any pause is lifted at once.
- **Customize…** also hides sidebar tabs and tools you never use.

## TV volume (API)

Foundry's volume sliders are per computer, so yours never reach the TV. Table Mode keeps a separate TV volume, for Stream Deck dials or macros:

```js
const tv = game.modules.get("foundry-table-mode").api.tvVolume;
tv.nudge("music", 0.05);      // types: music, environment, interface
tv.set("environment", 0.4);   // slider position 0..1
tv.toggleMute("interface");
tv.label("music");            // "TV Music\n60%" — for a Stream Deck title
```

Stream Deck + (Material Deck → Custom Actions on a dial): *On Dial* `tv.nudge("music", ticks * 0.02); button.setTitle(tv.label("music"));`, *On Press* `tv.toggleMute("music"); button.setTitle(tv.label("music"));`.

## For other modules

- `Hooks.on("tableMode.sceneAudioStopped", scene => …)` fires after a scene's activation has stopped the old audio (Mellow Moods starts the scene's mood there).
- `game.modules.get("foundry-table-mode").api`: `toggleRings()`, `tvVolume`.

## License

MIT — see [LICENSE](LICENSE).
