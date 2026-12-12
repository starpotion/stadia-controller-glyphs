"""Build stadia-glyphs/.millennium/Dist/index.js from src/stadia_outline.js + src/entry.js.

Millennium v3.6.2 loads each plugin's frontend from .millennium/Dist/index.js,
wrapped in Millennium's standard loader code (settings store, backend IPC,
__wrapped_callable__). That loader is taken from an installed plugin built by
Millennium's own tooling, with only the plugin name changed.

usage: python build_dist.py <template index.js> <plugin folder>
"""
import re
import sys

START = "let PluginEntryPointMain=function(){"
END = "function ExecutePluginModule(){"


def main(template_path, plugin_dir):
    tpl = open(template_path, encoding="utf-8").read()
    head, rest = tpl.split(START, 1)
    tail = rest[rest.index(END):]
    head = re.sub(r'pluginName="[^"]+"', 'pluginName="stadia-glyphs"', head, count=1)
    if 'pluginName="stadia-glyphs"' not in head:
        sys.exit("template did not contain a pluginName definition")

    # Helper sources first (they only define functions), then the entry point.
    entry = "\n".join(open(f"{plugin_dir}/src/{name}", encoding="utf-8").read()
                      for name in ("stadia_outline.js", "entry.js"))
    body = (START + "return function(exports,api){\"use strict\";\n" + entry +
            "\nObject.defineProperty(exports,\"__esModule\",{value:!0});return exports}({},window.MILLENNIUM_API)};")
    out = head + body + tail
    import os
    os.makedirs(f"{plugin_dir}/.millennium/Dist", exist_ok=True)
    with open(f"{plugin_dir}/.millennium/Dist/index.js", "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    print(f"wrote {len(out)} bytes")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
