const MILLENNIUM_IS_CLIENT_MODULE=!0,pluginName="stadia-glyphs";function InitializePlugins(){var e,n;let t;(e=window.PLUGIN_LIST||(window.PLUGIN_LIST={}))[pluginName]||(e[pluginName]={}),(n=window.MILLENNIUM_PLUGIN_SETTINGS_STORE||(window.MILLENNIUM_PLUGIN_SETTINGS_STORE={}))[pluginName]||(n[pluginName]={}),window.MILLENNIUM_SIDEBAR_NAVIGATION_PANELS||(window.MILLENNIUM_SIDEBAR_NAVIGATION_PANELS={}),function(e){e[e.CallServerMethod=0]="CallServerMethod"}(t||(t={}));let i=window.MILLENNIUM_PLUGIN_SETTINGS_STORE[pluginName],o=`Millennium.Internal.IPC.[${pluginName}]`;const a={DropDown:["string","number","boolean"],NumberTextInput:["number"],StringTextInput:["string"],FloatTextInput:["number"],CheckBox:["boolean"],NumberSlider:["number"],FloatSlider:["number"]};function r(e,n,i){return MILLENNIUM_BACKEND_IPC.postMessage(t.CallServerMethod,{pluginName:e,methodName:"__builtins__.__update_settings_value__",argumentList:{name:n,value:i}})}i.ignoreProxyFlag=!1,async function(){for(;"undefined"==typeof MainWindowBrowserManager;)await new Promise(e=>setTimeout(e,0));MainWindowBrowserManager?.m_browser?.on("message",(e,n)=>{if(e!==o)return;const{name:t,value:a}=JSON.parse(n);i.ignoreProxyFlag=!0,i.settingsStore[t]=a,r(pluginName,t,a),i.ignoreProxyFlag=!1})}();const l=e=>new Proxy(e,{set(e,n,t){if(!(n in e))throw new TypeError(`Property ${String(n)} does not exist on plugin settings`);const l=a[e[n].type],u=e[n]?.range;if(l.includes("number")&&"number"==typeof t&&(u&&(t=function(e,n,t){return Math.max(n,Math.min(t,e))}(t,u[0],u[1])),t||(t=0)),!l.includes(typeof t))throw new TypeError(`Expected ${l.join(" or ")}, got ${typeof t}`);return e[n].value=t,((e,n)=>{i.ignoreProxyFlag||(r(pluginName,e,n),"undefined"!=typeof MainWindowBrowserManager&&MainWindowBrowserManager?.m_browser?.PostMessage(o,JSON.stringify({name:e,value:n})))})(String(n),t),!0},get:(e,n)=>"__raw_get_internals__"===n?e:n in e?e[n].value:void 0});i.DefinePluginSetting=l,i.settingsStore=l({})}InitializePlugins();const __call_server_method__=(e,n)=>Millennium.callServerMethod(pluginName,e,n);function __wrapped_callable__(e){return e.startsWith("webkit:")?MILLENNIUM_API.callable((e,n)=>MILLENNIUM_API.__INTERNAL_CALL_WEBKIT_METHOD__(pluginName,e,n),e.replace(/^webkit:/,"")):MILLENNIUM_API.callable(__call_server_method__,e)}let PluginEntryPointMain=function(){return function(exports,api){"use strict";
// Stadia controller outline for Steam's controller test screen.
//
// Steam draws a generic gamepad there for controllers it has no picture for.
// This component takes the same props as Steam's generic outline
// (highlightSouth, leftJoystickX, clickHandlers, ...) and draws a Stadia
// controller in the same 1040x713 frame and line style, so it drops into the
// same place.
//
// The drawing (body, bumpers, D-pad, sticks, buttons, icons, letters) is the
// Stadia controller SVG from Google's Chrome sample "Stadia Controller with
// the WebHID API and the Gamepad API":
//   https://github.com/GoogleChrome/samples/tree/gh-pages/stadia-controller-webhid-gamepad
//   (the inline SVG in index.html). Copyright Google.
//   That repository's LICENSE (copied to third_party/GoogleChrome-samples/LICENSE)
//   is Apache License 2.0 for code and puts *.html / *.css under Creative
//   Commons Attribution 4.0 International. The drawing comes from an .html
//   file, so it is used here under CC BY 4.0:
//   https://creativecommons.org/licenses/by/4.0/
//   Provided as is, without warranties.
// Changes: colours replaced with Steam's currentColor/highlight fills, scaled
// into Steam's frame, and press highlights added (D-pad arms, filled bumpers,
// trigger and stick-direction arrows, moving stick caps).
//
// makeStadiaOutline(jsx, getButtonState) returns a React function component;
// jsx is React's jsx(type, props, key) function. getButtonState() returns the
// test screen's live button state (or null); it is read for the Assistant
// button, which Steam doesn't pass to the picture.

function makeStadiaOutline(jsx, getButtonState) {
    const HIGHLIGHT = "#4897d2";           // Steam's GenericGamepadHighlight fill
    const EMPTY = "rgba(0,0,0,0)";         // Steam's GenericGamepadEmpty fill (still clickable)

    // Google's drawing uses viewBox "90 400 1100 720"; fit it into Steam's 1040x713.
    const SCALE = 1040 / 1100;
    const FIT = `translate(0 ${(713 - 720 * SCALE) / 2}) scale(${SCALE}) translate(-90 -400)`;
    const TRAVEL = 20.8 / SCALE;           // Steam's stick travel (2% of its frame), in drawing units

    // ---- Geometry from Google's SVG ----
    const BUMPERS = "M425.775 428.514v-12.073c0-4.16-3.165-7.602-7.322-7.771-23.927-.971-101.054-1.145-149.608 33.048-2.048 1.443-3.21 3.816-3.21 6.322v23.23M854.89 428.514v-12.073c0-4.16 3.165-7.602 7.322-7.771 23.928-.971 101.054-1.145 149.608 33.048 2.05 1.443 3.21 3.816 3.21 6.322v23.23";
    // The same bumper lines, closed so they can be filled when pressed.
    const BUMPER_L_FILL = "M425.775 428.514v-12.073c0-4.16-3.165-7.602-7.322-7.771-23.927-.971-101.054-1.145-149.608 33.048-2.048 1.443-3.21 3.816-3.21 6.322v23.23Z";
    const BUMPER_R_FILL = "M854.89 428.514v-12.073c0-4.16 3.165-7.602 7.322-7.771 23.928-.971 101.054-1.145 149.608 33.048 2.05 1.443 3.21 3.816 3.21 6.322v23.23Z";
    const BODY = "M1178.45 975.758c-20.37-154.678-63.44-322.57-101.82-422.838-37.59-101.046-137.054-121.255-230.252-121.255H433.64c-93.199 0-192.663 20.209-230.256 121.255-37.592 101.046-80.668 268.16-101.814 422.838-11.747 76.952 44.642 123.592 94.765 129.032 50.124 5.44 110.43-13.22 140.19-89.39 29.761-75.396 42.292-139.91 104.947-139.91h396.291c62.654 0 75.185 64.514 104.946 139.91 29.761 75.4 90.071 94.83 140.191 89.39 50.12-5.44 107.3-52.08 95.55-129.032Z";
    const DPAD_OUTLINE = "M405.611 582.853h-31.218a4 4 0 0 1-4-4v-31.218c0-14.869-12.522-27.391-27.392-27.391-14.869 0-27.391 12.522-27.391 27.391v31.218a4 4 0 0 1-4 4h-31.218c-14.87 0-27.392 12.521-27.392 27.391 0 14.869 12.522 27.391 27.392 27.391h31.218a4 4 0 0 1 4 4v31.218c0 14.869 12.522 27.391 27.391 27.391 14.87 0 27.392-12.522 27.392-27.391v-31.218a4 4 0 0 1 4-4h31.218c14.87 0 27.392-12.522 27.392-27.391 0-14.87-11.74-27.391-27.392-27.391Z";
    const DPAD = [343.001, 610.244], DPAD_W = 27.391, DPAD_REACH = 90;
    const STADIA_LOGO = "M630.799 762.18c11.256-5.076 21.094-2.016 26.349.549a.906.906 0 0 0 1.257-.528l1.537-4.611a1.133 1.133 0 0 0-.58-1.377c-6.486-3.168-21.884-8.221-38.886 3.744-.44.31-.597.89-.378 1.383l3.589 8.075a1.13 1.13 0 0 0 1.423.604c4.106-1.504 10.317-3.083 16.755-2.154-4.357.738-7.858 2.275-10.547 3.925a1.13 1.13 0 0 0-.446 1.413l2.206 5.053a.678.678 0 0 0 1.114.197 11.139 11.139 0 0 1 2.484-1.938c3.477-2.019 8.284-3.515 14.783-3.171.508.026.972-.29 1.132-.772l1.643-4.927a1.133 1.133 0 0 0-.465-1.314c-4.82-3.046-12.243-5.584-22.999-4.138l.029-.013Z";
    const OPTIONS_PILL = "M532.4 552.576c10.747 0 19.6-9.12 19.6-20s-8.853-20-19.6-20h-28.8c-10.747 0-19.6 9.12-19.6 20s8.853 20 19.6 20h28.8Z";
    const OPTIONS_ICON = "M510 532.4a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM522 532.4a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM534 532.4a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z";
    const MENU_PILL = "M776.275 552.576c10.747 0 19.6-9.12 19.6-20s-8.853-20-19.6-20h-28.8c-10.747 0-19.6 9.12-19.6 20s8.853 20 19.6 20h28.8Z";
    const MENU_ICON = "M749.25 540.9v-2.55h25.5v2.55h-25.5Zm0-7.225v-2.55h25.5v2.55h-25.5Zm0-7.225v-2.55h25.5v2.55h-25.5Z";
    const ASSISTANT_ICON = "M575.083 607.9c-.486 0-.904-.165-1.254-.496a1.761 1.761 0 0 1-.496-1.254c0-.486.165-.895.496-1.225.35-.35.768-.525 1.254-.525s.895.175 1.225.525c.35.33.525.739.525 1.225 0 .486-.175.904-.525 1.254-.33.331-.739.496-1.225.496Zm-5.25 5.833c-.972 0-1.798-.34-2.479-1.021-.681-.68-1.021-1.507-1.021-2.479 0-.972.34-1.798 1.021-2.479.681-.681 1.507-1.021 2.479-1.021.972 0 1.799.34 2.479 1.021.681.681 1.021 1.507 1.021 2.479 0 .972-.34 1.799-1.021 2.479-.68.681-1.507 1.021-2.479 1.021Zm0 9.333c-1.128 0-2.09-.398-2.887-1.195-.798-.798-1.196-1.76-1.196-2.888s.398-2.09 1.196-2.887c.797-.798 1.759-1.196 2.887-1.196 1.128 0 2.09.398 2.888 1.196.797.797 1.196 1.759 1.196 2.887 0 1.128-.399 2.09-1.196 2.888-.798.797-1.76 1.195-2.888 1.195Zm-11.666-9.333c-1.945 0-3.598-.68-4.959-2.042-1.361-1.361-2.041-3.013-2.041-4.958 0-1.944.68-3.597 2.041-4.958 1.361-1.361 3.014-2.042 4.959-2.042 1.944 0 3.597.681 4.958 2.042 1.361 1.361 2.042 3.014 2.042 4.958 0 1.945-.681 3.597-2.042 4.958-1.361 1.362-3.014 2.042-4.958 2.042Z";
    const CAPTURE_ICON = "M704.5 621.9v-7.388h2.625v4.763h4.762v2.625H704.5Zm0-13.65v-7.35h7.387v2.625h-4.762v4.725H704.5Zm13.65 13.65v-2.625h4.725v-4.763h2.625v7.388h-7.35Zm4.725-13.65v-4.725h-4.725V600.9h7.35v7.35h-2.625Z";
    const LETTER_A = "m936.84 688.4 8.64-22.912h4l8.672 22.912h-3.872l-2.112-5.888h-9.344l-2.112 5.888h-3.872Zm14.144-9.152-2.528-7.008-.864-2.624h-.192l-.864 2.624-2.528 7.008h6.976Z";
    const LETTER_X = "M869.512 597.488h4.32l5.088 8.224h.192l5.12-8.224h4.288l-7.136 11.008 7.648 11.904h-4.288l-5.632-8.928h-.192l-5.632 8.928H869l7.648-11.904-7.136-11.008Z";
    const LETTER_Y = "M945.334 552.312v-10.624L937.59 529.4h4.16l5.216 8.64h.192l5.088-8.64h4.192l-7.616 12.288v10.624h-3.488Z";
    const LETTER_B = "M1008.08 620.4v-22.912h8.57c1.26 0 2.4.267 3.43.8 1.02.533 1.83 1.259 2.43 2.176.62.917.93 1.952.93 3.104 0 1.173-.29 2.176-.87 3.008a5.445 5.445 0 0 1-2.24 1.888v.16a5.827 5.827 0 0 1 2.82 1.984c.72.939 1.09 2.059 1.09 3.36 0 1.28-.33 2.4-1 3.36-.64.96-1.51 1.717-2.62 2.272-1.09.533-2.28.8-3.58.8h-8.96Zm3.52-10.144v6.88h5.44c.76 0 1.43-.16 1.98-.48.55-.32.97-.747 1.25-1.28.3-.533.45-1.088.45-1.664 0-.619-.15-1.184-.45-1.696-.3-.533-.74-.96-1.31-1.28-.56-.32-1.24-.48-2.05-.48h-5.31Zm0-3.136h4.89c.75 0 1.38-.149 1.89-.448.53-.32.94-.725 1.22-1.216.27-.512.41-1.035.41-1.568 0-.533-.14-1.035-.41-1.504a2.92 2.92 0 0 0-1.16-1.184c-.51-.32-1.12-.48-1.82-.48h-5.02v6.4Z";
    // Circle centres and radii from the same SVG.
    const STICK_L = { cx: 480.447, cy: 765.4, collar: 64, cap: 48 };
    const STICK_R = { cx: 800.47, cy: 765.4, collar: 64, cap: 48 };
    const STADIA = { cx: 640, cy: 765.4, r: 36 };
    const ASSISTANT = { cx: 564, cy: 611.43, r: 24 };
    const CAPTURE = { cx: 715.367, cy: 611.43, r: 24 };
    const FACE = {
        Y: { cx: 946.749, cy: 541.4, d: LETTER_Y },
        X: { cx: 879, cy: 609.324, d: LETTER_X },
        B: { cx: 1015, cy: 609.324, d: LETTER_B },
        A: { cx: 946.749, cy: 677.4, d: LETTER_A },
    };
    const FACE_R = 34;
    const TRIGGER_X = { left: 345, right: 935 };

    const line = (width) => ({ stroke: "currentColor", strokeWidth: String(width), strokeMiterlimit: "10" });
    const fillOf = (on) => (on ? HIGHLIGHT : EMPTY);
    const icon = (d, key) => jsx("path", { d, fill: "currentColor", pointerEvents: "none" }, key);

    // One D-pad arm (pointing up), for highlighting and clicks; rotated for the others.
    const DPAD_ARM = (() => {
        const [cx, cy] = DPAD, w = DPAD_W, end = cy - DPAD_REACH + w;
        return `M${cx} ${cy}L${cx - w} ${cy - w}V${end}A${w} ${w} 0 0 1 ${cx + w} ${end}V${cy - w}Z`;
    })();

    const arrowDown = (x) => `M${x - 11} 386H${x + 11}V394H${x + 21}L${x} 412L${x - 21} 394H${x - 11}Z`;

    function stick(s, x, y, highlight, onClick, arrows, key) {
        const move = `translate(${(x ?? 0) * TRAVEL} ${(y ?? 0) * TRAVEL})`;
        return jsx("g", {
            children: [
                jsx("circle", { cx: s.cx, cy: s.cy, r: s.collar, opacity: "0.5", ...line(2) }, "collar"),
                jsx("circle", {
                    cx: s.cx, cy: s.cy, r: s.cap, onClick, fill: fillOf(highlight), transform: move, ...line(6),
                }, "cap"),
                ...arrows.filter(([on]) => on).map(([, angle]) => jsx("path", {
                    fill: HIGHLIGHT, transform: `rotate(${angle} ${s.cx} ${s.cy})`,
                    d: `M${s.cx - 13} ${s.cy - 72}L${s.cx} ${s.cy - 90}L${s.cx + 13} ${s.cy - 72}Z`,
                }, `a${angle}`)),
            ],
        }, key);
    }

    return function StadiaControllerFrontOutline(props) {
        const {
            clickHandlers,
            highlightLeftBumper, highlightRightBumper, highlightLeftTrigger, highlightRightTrigger,
            highlightLeftStick, highlightLeftStickUp, highlightLeftStickDown, highlightLeftStickLeft, highlightLeftStickRight,
            leftJoystickX, leftJoystickY,
            highlightRightStick, highlightRightStickUp, highlightRightStickDown, highlightRightStickLeft, highlightRightStickRight,
            rightJoystickX, rightJoystickY,
            highlightStart, highlightSelect, highlightGuide, highlightCapture,
            highlightSouth, highlightEast, highlightWest, highlightNorth,
            highlightDPadUp, highlightDPadDown, highlightDPadLeft, highlightDPadRight,
            // Accepted for compatibility with Steam's outline, not drawn (no such parts on a Stadia controller).
            hasCaptureButton, highlightTouchpad, touchpadCenterTouchX, touchpadCenterTouchY,
            bUseReversedLayout, bUseGameCubeLayout, bUsePSButtons,
            ...svgProps
        } = props;
        const h = clickHandlers ?? {};
        let state = null;
        try { state = getButtonState ? getButtonState() : null; } catch (_) { /* no state */ }
        const highlightAssistant = !!state?.bMisc1;

        const dpadArm = (angle, on, onClick) => jsx("path", {
            d: DPAD_ARM, transform: `rotate(${angle} ${DPAD[0]} ${DPAD[1]})`, onClick, fill: fillOf(on),
        }, `d${angle}`);

        const face = (name, on, onClick) => jsx("g", {
            children: [
                jsx("circle", { cx: FACE[name].cx, cy: FACE[name].cy, r: FACE_R, onClick, fill: fillOf(on), ...line(4) }, "c"),
                icon(FACE[name].d, "t"),
            ],
        }, name);

        const children = [
            // Shoulders
            highlightLeftTrigger && jsx("path", { fill: HIGHLIGHT, d: arrowDown(TRIGGER_X.left) }, "lt"),
            highlightRightTrigger && jsx("path", { fill: HIGHLIGHT, d: arrowDown(TRIGGER_X.right) }, "rt"),
            jsx("path", { d: BUMPER_L_FILL, onClick: h.onClickLeftBumper, fill: fillOf(highlightLeftBumper) }, "lbf"),
            jsx("path", { d: BUMPER_R_FILL, onClick: h.onClickRightBumper, fill: fillOf(highlightRightBumper) }, "rbf"),
            jsx("path", { d: BUMPERS, opacity: "0.5", pointerEvents: "none", ...line(8) }, "bumpers"),
            // Body
            jsx("path", { d: BODY, pointerEvents: "none", ...line(10) }, "body"),
            // D-pad: four clickable arms under Google's outline
            dpadArm(0, highlightDPadUp, h.onClickDPadUp),
            dpadArm(90, highlightDPadRight, h.onClickDPadRight),
            dpadArm(180, highlightDPadDown, h.onClickDPadDown),
            dpadArm(270, highlightDPadLeft, h.onClickDPadLeft),
            jsx("path", { d: DPAD_OUTLINE, pointerEvents: "none", ...line(6) }, "dpad"),
            // Options (⋯) and Menu (☰)
            jsx("path", { d: OPTIONS_PILL, onClick: h.onClickSelect, fill: fillOf(highlightSelect), ...line(4) }, "options"),
            icon(OPTIONS_ICON, "optionsIcon"),
            jsx("path", { d: MENU_PILL, onClick: h.onClickStart, fill: fillOf(highlightStart), ...line(4) }, "menu"),
            icon(MENU_ICON, "menuIcon"),
            // Assistant (Steam reports it as extra button 1, "M1", but doesn't pass it
            // to the picture, so it is read from the button state) and Capture
            jsx("circle", { cx: ASSISTANT.cx, cy: ASSISTANT.cy, r: ASSISTANT.r, fill: fillOf(highlightAssistant), ...line(4) }, "assistant"),
            icon(ASSISTANT_ICON, "assistantIcon"),
            jsx("circle", {
                cx: CAPTURE.cx, cy: CAPTURE.cy, r: CAPTURE.r, onClick: h.onClickAncilliary, fill: fillOf(highlightCapture), ...line(4),
            }, "capture"),
            icon(CAPTURE_ICON, "captureIcon"),
            // Face buttons
            face("Y", highlightNorth, h.onClickButtonNorth),
            face("X", highlightWest, h.onClickButtonWest),
            face("B", highlightEast, h.onClickButtonEast),
            face("A", highlightSouth, h.onClickButtonSouth),
            // Sticks
            stick(STICK_L, leftJoystickX, leftJoystickY, highlightLeftStick, h.onClickLeftStickClick,
                [[highlightLeftStickUp, 0], [highlightLeftStickRight, 90], [highlightLeftStickDown, 180], [highlightLeftStickLeft, 270]], "ls"),
            stick(STICK_R, rightJoystickX, rightJoystickY, highlightRightStick, h.onClickRightStickClick,
                [[highlightRightStickUp, 0], [highlightRightStickRight, 90], [highlightRightStickDown, 180], [highlightRightStickLeft, 270]], "rs"),
            // Stadia button
            jsx("circle", { cx: STADIA.cx, cy: STADIA.cy, r: STADIA.r, fill: fillOf(highlightGuide), ...line(4) }, "guide"),
            icon(STADIA_LOGO, "logo"),
        ].filter(Boolean);

        return jsx("svg", {
            xmlns: "http://www.w3.org/2000/svg", width: "1040", height: "713", viewBox: "0 0 1040 713", fill: "none",
            ...svgProps,
            children: jsx("g", { transform: FIT, children }),
        });
    };
}

// Stadia Controller Glyphs: frontend (runs inside Steam's interface).
//
// How Steam picks button icons (found by reading C:\Steam\steamui\sp.js):
//   - One lookup function takes (source, input, controllerType, style, knockout)
//     and returns an entry object from a table keyed by controller type,
//     e.g. { eSource, eInput, strPath: "/steaminputglyphs/xbox_lb.svg" }.
//   - The icon component renders <img src={entry.strPath}>, and only accepts
//     paths under /steaminputglyphs/.
//   - A Stadia controller is reported as a generic gamepad, whose table entries
//     point at Xbox-style icons. Those entries are separate objects from the
//     real Xbox controllers' entries.
//
// The guide button icon is the exception: Steam picks it with hard-coded
// code, not the table, so it is swapped on the page instead (PAGE_SWAP).
// The controller picture on the test screen is a React component; it is
// swapped for the Stadia drawing in src/stadia_outline.js (hookControllerOutline).
//
// So: while the most recently used controller is a Stadia controller
// (USB vendor 0x18D1, product 0x9400), rewrite strPath on that controller
// type's entries to our stadia_*.svg files, and put the originals back as
// soon as another controller becomes active.
//
// This file is the body of function (exports, api), where api is
// window.MILLENNIUM_API. tools/build_dist.py wraps it into .millennium/Dist/index.js.

const TAG = "[Stadia Glyphs]";
const STADIA_VID = 0x18d1;
const STADIA_PID = 0x9400;
const BASE = "/steaminputglyphs/";

// Steam icon file -> Stadia icon file
const SWAP = {
    "shared_color_button_a.svg": "stadia_button_a.svg",
    "shared_color_button_b.svg": "stadia_button_b.svg",
    "shared_color_button_x.svg": "stadia_button_x.svg",
    "shared_color_button_y.svg": "stadia_button_y.svg",
    "xbox_lb.svg": "stadia_l1.svg",
    "xbox_rb.svg": "stadia_r1.svg",
    "xbox_lt.svg": "stadia_l2.svg",
    "xbox_rt.svg": "stadia_r2.svg",
    "xbox_lt_soft.svg": "stadia_l2_soft.svg",
    "xbox_rt_soft.svg": "stadia_r2_soft.svg",
    "shared_lstick_click.svg": "stadia_l3.svg",
    "shared_rstick_click.svg": "stadia_r3.svg",
    "xbox360_button_start.svg": "stadia_menu.svg",
    "xbox360_button_select.svg": "stadia_options.svg",
    "switchpro_button_capture.svg": "stadia_capture.svg",
};

// Icons Steam picks in code rather than from the table. The guide button
// (Big Picture footer "MENU", guided tours) is a hard-coded switch on
// controller type, and generic controllers get the Xbox logo. These are
// swapped on the <img> elements in Steam's windows instead.
const PAGE_SWAP = {
    "xbox_button_logo.svg": "stadia_button_logo.svg",
};

const backendLog = __wrapped_callable__("Log");
function log(message) {
    console.log(TAG, message);
    try {
        Promise.resolve(backendLog({ message: String(message) })).catch(() => {});
    } catch (_) { /* logging must never break the plugin */ }
}

function sourceOf(fn) {
    try { return Function.prototype.toString.call(fn); } catch (_) { return ""; }
}

let verbose = false; // only report search results on the last attempt
function findExport(name, filter) {
    try {
        const found = api.findModuleExport(filter);
        if (verbose || found) log(`${name}: ${found ? "found" : "NOT found"}`);
        return found;
    } catch (err) {
        log(`${name}: search failed (${err})`);
        return undefined;
    }
}

let glyphLookup, navStore, controllerStore;

function findSteamParts() {
    glyphLookup = glyphLookup || findExport("glyph lookup", (e) => {
        if (typeof e !== "function" || e.length !== 5) return false;
        const s = sourceOf(e);
        return s.includes("bKnockout") && s.includes("eControllerStyle") && s.includes(".find(");
    });
    navStore = navStore || findExport("active-controller store", (e) => {
        try { return !!e && typeof e === "object" && "MostRecentlyActiveController" in e; } catch (_) { return false; }
    });
    controllerStore = controllerStore || findExport("controller list store", (e) => {
        try {
            return !!e && typeof e === "object" &&
                typeof e.GetControllers === "function" && typeof e.GetControllerTypeString === "function";
        } catch (_) { return false; }
    });
    return !!glyphLookup && (!!navStore || !!controllerStore);
}

function isStadia(c) {
    return !!c && c.unVendorID === STADIA_VID && c.unProductID === STADIA_PID;
}

function activeController() {
    try {
        const c = navStore && navStore.MostRecentlyActiveController;
        if (c) return c;
    } catch (_) { /* fall through */ }
    // Fallback: any connected Stadia controller counts as active.
    try {
        const list = controllerStore ? controllerStore.GetControllers() : [];
        return list.find(isStadia) || list[0] || null;
    } catch (_) {
        return null;
    }
}

// Every table entry Steam can return for one controller type. The lookup
// returns the table's own objects, so editing strPath edits Steam's table.
const entryCache = new Map();
function entriesFor(type) {
    if (entryCache.has(type)) return entryCache.get(type);
    const found = new Set();
    for (let source = 0; source < 64; source++) {
        for (let input = 0; input < 256; input++) {
            for (const knockout of [false, true]) {
                let entry;
                try { entry = glyphLookup(source, input, type, undefined, knockout); } catch (_) { continue; }
                if (entry && typeof entry.strPath === "string") found.add(entry);
            }
        }
    }
    entryCache.set(type, found);
    return found;
}

const originalPath = new WeakMap();
let swapped = [];

function restore() {
    for (const entry of swapped) entry.strPath = originalPath.get(entry);
    swapped = [];
}

function applyStadia(type) {
    let count = 0;
    for (const entry of entriesFor(type)) {
        if (!originalPath.has(entry)) originalPath.set(entry, entry.strPath);
        const original = originalPath.get(entry);
        if (!original || !original.startsWith(BASE)) continue;
        const replacement = SWAP[original.slice(BASE.length)];
        if (!replacement) continue;
        entry.strPath = BASE + replacement;
        swapped.push(entry);
        count++;
    }
    return count;
}

// ---- Page-level swap for the hard-coded icons (PAGE_SWAP) ----
let pageSwapOn = false;
const watchedDocs = new WeakSet();

function swapImg(img) {
    if (!img || img.tagName !== "IMG") return;
    const src = img.getAttribute("src") || "";
    if (pageSwapOn) {
        for (const [from, to] of Object.entries(PAGE_SWAP)) {
            const needle = BASE + from;
            if (src.includes(needle)) {
                img.dataset.stadiaOriginal = src;
                img.setAttribute("src", src.replace(needle, BASE + to));
                return;
            }
        }
    } else if (img.dataset.stadiaOriginal) {
        const original = img.dataset.stadiaOriginal;
        delete img.dataset.stadiaOriginal;
        // Only put it back if Steam hasn't changed the image since.
        if (Object.values(PAGE_SWAP).some((to) => src.includes(BASE + to))) img.setAttribute("src", original);
    }
}

function sweep(doc) {
    try { doc.querySelectorAll("img").forEach(swapImg); } catch (_) { /* window closing */ }
}

function watch(doc) {
    if (!doc || watchedDocs.has(doc)) return false;
    const Observer = doc.defaultView && doc.defaultView.MutationObserver;
    if (!Observer || !doc.documentElement) return false;
    watchedDocs.add(doc);
    new Observer((mutations) => {
        for (const m of mutations) {
            if (m.type === "attributes") swapImg(m.target);
            else m.addedNodes.forEach((n) => {
                if (n.tagName === "IMG") swapImg(n);
                else if (n.querySelectorAll) n.querySelectorAll("img").forEach(swapImg);
            });
        }
    }).observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["src"] });
    return true;
}

// Every Steam window (main window, Big Picture, overlay) is a popup in g_PopupManager.
function steamDocs() {
    const docs = [];
    try {
        for (const p of window.g_PopupManager?.GetPopups?.() ?? []) {
            const d = p?.window?.document || p?.m_popup?.document;
            if (d) docs.push(d);
        }
    } catch (_) { /* manager not ready */ }
    return docs;
}

function watchNewWindows() {
    for (const doc of steamDocs()) if (watch(doc)) sweep(doc);
}

function setPageSwap(on) {
    pageSwapOn = on;
    for (const doc of steamDocs()) { watch(doc); sweep(doc); }
}

// ---- Controller picture on the test screen ----
// The controller test screen ("Test device inputs") draws Steam's
// GenericGamepadFrontOutline for controllers it has no picture for. Steam's
// interface creates every React element through the jsx runtime module's
// jsx/jsxs functions, read from the module object on each call, so wrapping
// them lets us hand React the Stadia drawing instead of the generic one.
let outlineSwapOn = false;
let outlineHooked = false;
const hookedRuntimes = new WeakSet();
const genericOutlines = new Set();   // every copy of Steam's GenericGamepadFrontOutline seen so far
let StadiaOutline = null;
const flowStores = [];   // Steam's controller store(s) holding the test screen's button state
function buttonState() {
    for (const store of flowStores) {
        const st = store.ControllerSupportFlowState;
        if (st) {
            return st;
        }
    }
    return null;
}

// webpack's require function for Steam's interface bundle, taken by pushing an
// empty chunk with a runtime callback onto webpackChunksteamui.
let cachedRequire;
function webpackRequire() {
    if (cachedRequire) return cachedRequire;
    try {
        const chunks = window.webpackChunksteamui;
        if (!chunks || typeof chunks.push !== "function") return undefined;
        chunks.push([[Symbol("stadia-glyphs")], {}, (r) => { cachedRequire = r; }]);
    } catch (_) { /* not available */ }
    return cachedRequire;
}

// Steam can load more than one copy of its interface modules (each window
// that loads its own bundle gets its own jsx runtime and icons module), and
// some only after start-up. So this is called again from tick() and hooks
// every copy it hasn't hooked yet.
function hookControllerOutline() {
    if (typeof api.findModule !== "function") {
        if (verbose) log("Test-screen picture: Millennium has no findModule, skipped");
        return false;
    }
    const runtimes = [];
    try {
        // Module getters can throw while a module is still loading, so each test is guarded.
        // The filter always returns false so the search visits every module.
        api.findModule((m) => {
            try {
                if (!m) return false;
                if (typeof m.jsx === "function" && typeof m.jsxs === "function" && "Fragment" in m) runtimes.push(m);
                if (typeof m.GenericGamepadFrontOutline === "function" && typeof m.XboxOneControllerFrontOutline === "function") {
                    genericOutlines.add(m.GenericGamepadFrontOutline);
                }
            } catch (_) { /* module still loading */ }
            return false;
        });
    } catch (err) {
        log(`Test-screen picture: search failed (${err})`);
        return false;
    }
    // Also ask webpack directly. Steam's modules get their imports from webpack's
    // own require, and Millennium's search may hand back other objects.
    const req = webpackRequire();
    if (req && req.m) {
        for (const id of Object.keys(req.m)) {
            let src = "";
            try { src = Function.prototype.toString.call(req.m[id]); } catch (_) { continue; }
            const isIcons = src.includes("GenericGamepadFrontOutline:");
            const isRuntime = src.length < 20000 && src.includes("jsxs") && src.includes("Fragment");
            const isFlowStore = src.includes("ControllerDeviceSupportStateCallback");
            if (!isIcons && !isRuntime && !isFlowStore) continue;
            let m;
            try { m = req(id); } catch (_) { continue; }
            try {
                if (m && typeof m.jsx === "function" && typeof m.jsxs === "function" && "Fragment" in m && !runtimes.includes(m)) runtimes.push(m);
                if (m && typeof m.GenericGamepadFrontOutline === "function") genericOutlines.add(m.GenericGamepadFrontOutline);
                if (isFlowStore && m) {
                    for (const key of Object.keys(m)) {
                        const v = m[key];
                        if (v && typeof v === "object" && "ControllerSupportFlowState" in v && !flowStores.includes(v)) flowStores.push(v);
                    }
                }
            } catch (_) { /* module still loading */ }
        }
    }
    if (!runtimes.length || !genericOutlines.size) {
        if (verbose) log(`Test-screen picture: jsx runtime ${runtimes.length ? "found" : "NOT found"}, generic outline ${genericOutlines.size ? "found" : "NOT found"}`);
        return outlineHooked;
    }
    const pick = (type) => (outlineSwapOn && genericOutlines.has(type) ? StadiaOutline : type);
    let added = 0;
    for (const runtime of runtimes) {
        if (hookedRuntimes.has(runtime) || runtime.jsx.__stadiaWrapped) { hookedRuntimes.add(runtime); continue; }
        const origJsx = runtime.jsx, origJsxs = runtime.jsxs;
        if (!StadiaOutline) StadiaOutline = makeStadiaOutline(origJsx, buttonState);
        const jsx = function (type, props, key) { return origJsx(pick(type), props, key); };
        const jsxs = function (type, props, key) { return origJsxs(pick(type), props, key); };
        jsx.__stadiaWrapped = jsxs.__stadiaWrapped = true;
        try {
            runtime.jsx = jsx;
            runtime.jsxs = jsxs;
        } catch (err) {
            log(`Test-screen picture: could not hook a jsx runtime (${err})`);
            continue;
        }
        if (runtime.jsx !== jsx) { log("Test-screen picture: could not hook a jsx runtime (read-only)"); continue; }
        hookedRuntimes.add(runtime);
        added++;
    }
    if (added) {
        outlineHooked = true;
        log(`Test-screen picture: hooked ${added} more jsx runtime(s); ${genericOutlines.size} generic outline(s) known`);
    }
    return outlineHooked;
}

let activeKey = null;
let tickCount = 0;
function tick() {
    watchNewWindows();
    if (++tickCount % 3 === 0) hookControllerOutline(); // pick up copies loaded later
    const c = activeController();
    const stadia = isStadia(c);
    const key = stadia ? `stadia:${c.eControllerType}` : "other";
    if (key === activeKey) return;
    activeKey = key;
    restore();
    outlineSwapOn = stadia;
    if (stadia) {
        const count = applyStadia(c.eControllerType);
        setPageSwap(true);
        log(`Stadia controller active (type ${c.eControllerType}): swapped ${count} icons; watching ${steamDocs().length} Steam windows for the guide button; test-screen picture ${outlineHooked ? "on" : "unavailable"}`);
    } else {
        setPageSwap(false);
        log(`Other controller active (${c ? `type ${c.eControllerType}, ${c.unVendorID}:${c.unProductID}` : "none"}): Steam icons restored`);
    }
}

function describeControllers() {
    try {
        const list = controllerStore ? controllerStore.GetControllers() : [];
        log(`Controllers: ${list.map((c) =>
            `${c.strName || "?"} type=${c.eControllerType} vid=0x${(c.unVendorID || 0).toString(16)} pid=0x${(c.unProductID || 0).toString(16)}`
        ).join(" | ") || "none"}`);
    } catch (err) {
        log(`Could not list controllers (${err})`);
    }
}

async function start() {
    log("Frontend loaded");
    // Steam's interface modules may still be loading; retry for up to a minute.
    for (let attempt = 1; attempt <= 30; attempt++) {
        verbose = attempt === 30;
        const partsReady = findSteamParts();
        const outlineReady = hookControllerOutline();
        if (partsReady && (outlineReady || attempt >= 10)) {
            if (!outlineReady) { verbose = true; hookControllerOutline(); verbose = false; } // log what's missing
            break;
        }
        if (attempt === 30) {
            log("Gave up: Steam's glyph code was not found (a Steam update may have changed it)");
            return;
        }
        await new Promise((r) => setTimeout(r, 2000));
    }
    describeControllers();
    tick();
    setInterval(tick, 1000);
}

exports.default = function () {
    start();
};

Object.defineProperty(exports,"__esModule",{value:!0});return exports}({},window.MILLENNIUM_API)};function ExecutePluginModule(){let e=window.MILLENNIUM_PLUGIN_SETTINGS_STORE[pluginName];e.OnPluginConfigChange=function(n,t,i){n in e.settingsStore&&(e.ignoreProxyFlag=!0,e.settingsStore[n]=i,e.ignoreProxyFlag=!1)},MILLENNIUM_BACKEND_IPC.postMessage(0,{pluginName:pluginName,methodName:"__builtins__.__millennium_plugin_settings_parser__"}).then(async n=>{"string"==typeof n.returnValue&&(e.ignoreProxyFlag=!0,e.settingsStore=e.DefinePluginSetting(Object.fromEntries(JSON.parse(atob(n.returnValue)).map(e=>[e.functionName,e]))),e.ignoreProxyFlag=!1);let t=PluginEntryPointMain();Object.assign(window.PLUGIN_LIST[pluginName],{...t,__millennium_internal_plugin_name_do_not_use_or_change__:pluginName});let i=await t.default();var o;i&&(o=i)&&void 0!==o.title&&void 0!==o.icon&&void 0!==o.content?(window.MILLENNIUM_SIDEBAR_NAVIGATION_PANELS[pluginName]=i,MILLENNIUM_BACKEND_IPC.postMessage(1,{pluginName:pluginName})):console.warn(`Plugin ${pluginName} does not contain proper SidebarNavigation props and therefor can't be mounted by Millennium. Please ensure it has a title, icon, and content.`)})}ExecutePluginModule();