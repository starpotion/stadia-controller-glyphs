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
