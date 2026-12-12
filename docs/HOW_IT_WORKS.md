# How it works

Findings from reading Steam's interface code (`Steam\steamui\sp.js`, the Steam client build current in November 2026). The minified names (module numbers, one-letter variables) change between Steam builds; the plugin finds things by what they contain, not by those names.

## How Steam sees a Stadia controller

- Steam opens it with its own SDL/HIDAPI driver as "Google Stadia Controller", vendor `0x18d1`, product `0x9400` (from `Steam\logs\controller.txt`).
- It gets controller type **30**, which Steam's interface calls `controller_generic`.

## How Steam picks a button icon

1. **One lookup function** takes `(source, input, controllerType, style, knockout)` and searches a table keyed by controller type. Each entry looks like `{ eSource, eInput, strPath: "/steaminputglyphs/xbox_lb.svg" }`. The function returns the table's own entry object.
2. **The icon component** renders `<img src={entry.strPath}>`, but only if the path starts with `/steaminputglyphs/`.
3. **`/steaminputglyphs/`** is served from `Steam\controller_base\images\api\<style>\` (`dark`, `light`, `knockout`).
4. **The generic type's entries are their own objects.** They point at Xbox-style files (`shared_color_button_*.svg`, `xbox_lb.svg`, `xbox_lt.svg`, `xbox360_button_start.svg` and so on), but they're separate from the Xbox 360/One entries. Changing them doesn't affect real Xbox controllers.

The controller list store (it has `GetControllers()` and `GetControllerTypeString()`) gives each controller's `eControllerType`, `unVendorID` and `unProductID`. Another store has `MostRecentlyActiveController`.

## The guide button is different

The guide button icon (Big Picture's footer "MENU" hint, guided tours) doesn't come from the table. The footer component has a hard-coded `switch` on controller type:
- PlayStation types get `ps4_button_logo.svg`
- Steam Controller and Deck types get `sc_button_steam.svg`
- Nintendo types get `switchpro_button_home.svg`
- 8BitDo styles get `8bitdo_button_home.svg`
- everything else, generic included, gets `xbox_button_logo.svg`

There's no data to edit for it. The plugin instead watches every Steam window (`window.g_PopupManager.GetPopups()`, which includes the main window and Big Picture) with a `MutationObserver`. While the Stadia controller is active, it rewrites `<img>` elements whose `src` contains `/steaminputglyphs/xbox_button_logo.svg` to `stadia_button_logo.svg`, and it puts them back when another controller becomes active.

## What the plugin does

**Backend (`backend/main.lua`):**
- On every Steam start, it copies `assets/glyphs/<style>/stadia_*.svg` into `Steam\controller_base\images\api\<style>\`.
- It only writes `stadia_*.svg` files and skips any that are already up to date.

**Frontend (`src/entry.js`):**
1. Uses Millennium's `findModuleExport` to find:
   - the icon lookup function: 5 parameters, and its source mentions `bKnockout`, `eControllerStyle` and `.find(`
   - the active-controller store
   - the controller list store

   It retries for up to a minute while Steam's interface loads.
2. Every second, checks the most recently active controller.
3. If that's a Stadia controller, it calls the lookup for every source and input number for that controller's type. That collects the table's entries, and it then rewrites `strPath` on the ones that have a Stadia replacement.
4. When another controller becomes active, it puts the original paths back.
5. Hooks the test-screen picture (next section).
6. Sends what it finds to the backend log.

## Button mapping

| Steam file | Stadia file |
|---|---|
| `shared_color_button_a/b/x/y.svg` | `stadia_button_a/b/x/y.svg` |
| `xbox_lb.svg`, `xbox_rb.svg` | `stadia_l1.svg`, `stadia_r1.svg` |
| `xbox_lt.svg`, `xbox_rt.svg` (+ `_soft`) | `stadia_l2.svg`, `stadia_r2.svg` (+ `_soft`) |
| `shared_lstick_click.svg`, `shared_rstick_click.svg` | `stadia_l3.svg`, `stadia_r3.svg` |
| `xbox360_button_select.svg`, `xbox360_button_start.svg` | `stadia_options.svg`, `stadia_menu.svg` |
| `switchpro_button_capture.svg` | `stadia_capture.svg` |
| `xbox_button_logo.svg` (page swap, see above) | `stadia_button_logo.svg` |

Button names come from Google's Stadia controller support page: sticks click as L3/R3, Menu is ☰, Options is ⋯. The guide-button icon is the Stadia logo (from Simple Icons, CC0) in a circle, like Steam's own Xbox and PlayStation logo icons.

## The controller picture on the binding screen

The "Select a gamepad command" screen shows the same generic gamepad drawing (`GenericGamepad`) for every controller, Xbox and PlayStation included. It stands for the virtual gamepad the binding sends to the game, not the physical controller, so the plugin leaves it alone.

## The controller picture on the test screen

**Settings → Controller → Test Device Inputs → Begin Test** draws a picture of the controller and lights up whatever you press. Steam has its own drawings for the controllers it supports (an icons module with `XboxOneControllerFrontOutline` and others). Anything else, the Stadia controller included, gets `GenericGamepadFrontOutline`.

- **How the plugin swaps it.** Steam's interface creates every React element through the jsx runtime module's `jsx`/`jsxs` functions. It reads them from the module object on each call, so they can be replaced. The plugin wraps both functions. While the Stadia controller is active, a request for `GenericGamepadFrontOutline` gets the Stadia drawing instead. Every other element passes through untouched.
- **Finding the right copy.** Steam has more than one copy of the jsx runtime, and the Controller Layout window uses one that Millennium's `findModule` doesn't return (hooking only what `findModule` found changed nothing on screen). So the plugin also asks webpack directly: it takes webpack's require function by pushing an empty chunk onto `window.webpackChunksteamui`, picks the module factories whose source mentions the jsx runtime, the generic outline or the controller flow store, and hooks what they return. It repeats this every few seconds, to catch copies loaded after start-up.
- **Same props as Steam's picture.** The Stadia component takes the same props as the generic one: `highlight*` per button, `leftJoystickX/Y` and `rightJoystickX/Y`, and `clickHandlers`. It draws in the same 1040×713 frame with Steam's highlight fill (`#4897d2`) and stick travel (2% of the frame), so it fits Steam's screen as if it were Steam's own.
- **The drawing** is Google's Stadia controller SVG from the Chrome sample "Stadia Controller with the WebHID API and the Gamepad API" (CC BY 4.0, see the README). It's recoloured to `currentColor` plus Steam's highlight and scaled into Steam's frame. Press highlights were added for the D-pad arms, bumpers, triggers, stick directions and stick caps.
- **Assistant button.** Steam's props have nothing for it, but the test screen lists it as extra button 1 (the "M1" row, `bMisc1`). The Stadia picture reads the live button state from Steam's controller store (`ControllerSupportFlowState`) whenever it draws and lights the Assistant button from `bMisc1`. Capture uses Steam's own capture highlight and click handler.
- **If the hook can't be set** (module not found, or the functions become read-only), the log says "test-screen picture unavailable" and the icons keep working.

## Things that could break it

- **A Steam update** that renames the lookup's fields or changes its parameters. The search then fails and the log says "Gave up".
- **A change to the `/steaminputglyphs/` folder** or the path check.
- **A change to Steam's jsx runtime or the generic outline's name.** Only the test-screen picture stops; the log says so.
- **A different type number.** If Steam starts giving the Stadia controller its own type, the plugin follows whatever type the controller reports, but there may be no Xbox-style entries left to replace.
