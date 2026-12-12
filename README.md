# Stadia Controller Glyphs

A [Millennium](https://steambrew.app/) plugin that gives the Stadia controller the same treatment Steam gives the controllers it supports itself: its own button icons in Steam's interface (Big Picture, controller settings, the Steam overlay), the Stadia logo for the guide button, and a Stadia controller picture on the controller test screen. It only does this while a Stadia controller is the controller you're using. Pick up another controller and Steam's normal icons and picture come back.

![Stadia glyphs in Steam's dark, light and knockout styles](docs/glyph-preview.png)

| Steam shows | With this plugin |
|---|---|
| A / B / X / Y in Xbox colours | Stadia-style A / B / X / Y |
| LB / RB, LT / RT | L1 / R1, L2 / R2 |
| Left / right stick click | L3 / R3 |
| Xbox 360 Back / Start | Stadia Options (⋯) / Menu (☰) |
| Capture | Stadia Capture |
| Xbox logo (guide button, e.g. Big Picture's "MENU" hint) | Stadia logo |
| Generic gamepad picture on **Settings → Controller → Test Device Inputs** | Stadia controller picture, with every button, stick and trigger highlighting live, Assistant included |

> **Status:** works in Steam (client build of December 2026, Millennium v3.7.0): the icons, the guide-button logo and the test-screen picture, including live highlights for every button and the Assistant button. It also passes an offline test against a stand-in for Steam's code.

## Requirements

- Windows Steam with [Millennium](https://steambrew.app/) (built against Millennium v3.6.2, works on v3.7.0)
- A Stadia controller switched to Bluetooth mode (or plugged in over USB). Steam identifies it by its USB ID `18d1:9400`.

## Install

1. Copy this folder into `Steam\millennium\plugins\` and name it `stadia-glyphs`, matching the plugin name in `plugin.json`, so you get `Steam\millennium\plugins\stadia-glyphs\plugin.json`.
2. In Steam, open Millennium's settings → **Plugins** and turn on **Stadia Controller Glyphs**.
3. Restart Steam (**Steam → Exit**, then reopen).
4. Press a button on the Stadia controller, then open Big Picture or a game's controller settings.

The plugin's log is at `Steam\millennium\logs\stadia-glyphs_log.log`.

## Limits

- **Steam's interface only.** Games that draw their own button prompts still show whatever they show.
- **Tied to Steam's current interface code** (checked November 2026). If a Steam update changes how icons are looked up, the plugin does nothing and says so in its log.
- The binding screen ("Select a gamepad command") keeps Steam's generic gamepad picture, as it does for every controller.
- No button icon for the Assistant button in prompts: Steam has no input slot for it (it reports it as an extra button, "M1").

## How it works

See [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md).

## Building

Only needed if you change the source. Python 3 is all it takes.

```bash
python tools/make_glyphs.py assets/glyphs
```

```bash
python tools/build_dist.py "<Steam>/millennium/plugins/<any Millennium-built plugin>/.millennium/Dist/index.js" .
```

`build_dist.py` joins `src/stadia_outline.js` and `src/entry.js` and wraps them in Millennium's standard frontend loader, which it copies from any plugin built by Millennium's own tooling. The built `.millennium/Dist/index.js` is committed, so installing doesn't need a build.

**Offline test:** open `tools/test_plugin.html` in Chrome or Edge, or run headless:

```bash
msedge --headless=new --allow-file-access-from-files --virtual-time-budget=8000 --dump-dom "file:///<full path>/tools/test_plugin.html"
```

Every line should read `PASS`.

## Files

- `plugin.json`: plugin description Millennium reads
- `backend/main.lua`: copies the icon files into Steam's icon folder and writes the log
- `src/entry.js`: frontend source
- `src/stadia_outline.js`: the Stadia controller picture for the test screen
- `.millennium/Dist/index.js`: built frontend that Millennium loads
- `assets/glyphs/<dark|light|knockout>/stadia_*.svg`: the icons
- `tools/`: icon generator, frontend build script, offline test
- `third_party/GoogleChrome-samples/LICENSE`: licence for the controller drawing

## Uninstall

Turn the plugin off in Millennium and delete its folder from `Steam\millennium\plugins`. The copied `stadia_*.svg` files are harmless and can be deleted from `Steam\controller_base\images\api\dark`, `light` and `knockout`.

## License

[MIT](LICENSE).

The loader code wrapped around the frontend source in `.millennium/Dist/index.js` is Millennium's standard plugin loader ([Millennium](https://github.com/SteamClientHomebrew/Millennium), MIT).

Not affiliated with Google or Valve. "Stadia" and "Steam" are their owners' trademarks. The button icons are drawn from scratch. The Stadia logo on the guide-button icon is the vector from [Simple Icons](https://github.com/simple-icons/simple-icons) (`icons/stadia.svg`, CC0); the logo itself is Google's trademark and is used only to name the button it stands for.

The Stadia controller picture on the test screen (`src/stadia_outline.js`) is adapted from the controller drawing in Google's Chrome sample [Stadia Controller with the WebHID API and the Gamepad API](https://github.com/GoogleChrome/samples/tree/gh-pages/stadia-controller-webhid-gamepad), copyright Google. That repository's [licence](third_party/GoogleChrome-samples/LICENSE) puts its HTML files, where the drawing comes from, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: recoloured to Steam's line and highlight colours, scaled into Steam's frame, and press highlights added. That file stays under CC BY 4.0; the rest of the plugin is MIT.
