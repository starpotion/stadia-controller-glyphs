-- Stadia Controller Glyphs: backend
-- Steam's interface only loads button icons from /steaminputglyphs/, which is
-- <Steam>\controller_base\images\api\<style>\. On every start this copies the
-- plugin's stadia_*.svg files there (Steam updates may remove them).
-- It only ever writes files named stadia_*.svg; Steam's own icons are never touched.

local logger = require("logger")
local millennium = require("millennium")
local fs = require("fs")
local utils = require("utils")

local STYLES = { "dark", "light", "knockout" }

local function plugin_dir()
    return fs.parent_path(utils.get_backend_path() or "")
end

local function install_glyphs()
    local src_root = fs.join(plugin_dir(), "assets", "glyphs")
    local dst_root = fs.join(millennium.steam_path(), "controller_base", "images", "api")
    local written, unchanged, failed = 0, 0, 0

    for _, style in ipairs(STYLES) do
        local src_dir = fs.join(src_root, style)
        local dst_dir = fs.join(dst_root, style)
        if not fs.exists(dst_dir) then
            logger:error("Steam glyph folder not found: " .. dst_dir)
        else
            for _, entry in ipairs(fs.list(src_dir) or {}) do
                if entry.is_file and entry.name:match("^stadia_.*%.svg$") then
                    local data = utils.read_file(entry.path)
                    local dst = fs.join(dst_dir, entry.name)
                    if not data then
                        failed = failed + 1
                    elseif utils.read_file(dst) == data then
                        unchanged = unchanged + 1
                    elseif utils.write_file(dst, data) then
                        written = written + 1
                    else
                        failed = failed + 1
                        logger:error("Could not write " .. dst)
                    end
                end
            end
        end
    end

    logger:info(string.format("Glyph files: %d written, %d already up to date, %d failed",
        written, unchanged, failed))
end

-- Called by the frontend so its findings land in this plugin's log file.
function Log(message)
    logger:info("[frontend] " .. tostring(message))
    return "ok"
end

local function on_load()
    local ok, err = pcall(install_glyphs)
    if not ok then
        logger:error("Installing glyph files failed: " .. tostring(err))
    end
    millennium.ready()
    logger:info("Stadia Controller Glyphs backend loaded")
end

local function on_unload()
    logger:info("Stadia Controller Glyphs backend unloaded")
end

local function on_frontend_loaded()
end

return {
    on_frontend_loaded = on_frontend_loaded,
    on_load = on_load,
    on_unload = on_unload
}
