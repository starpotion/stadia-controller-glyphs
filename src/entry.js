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
