"""Generate the Stadia button glyph SVGs in Steam's three styles.

Steam's styles (from C:\\Steam\\controller_base\\images\\api):
  dark     - black shape, white label
  light    - white shape, black label
  knockout - white shape with the label cut out (transparent)

All glyphs are 32x32 like Steam's own.
Run:  python make_glyphs.py <output folder>   (writes <out>/<style>/stadia_*.svg)
"""
import os
import sys

FONT = "font-family=\"Arial, 'Segoe UI', sans-serif\" font-weight=\"700\""

# Shapes (drawn from scratch, not copied from Steam's art)
CIRCLE = '<circle cx="16" cy="16" r="14.5"/>'
BUMPER = '<rect x="0.5" y="7" width="31" height="18" rx="9"/>'
TRIGGER = '<path d="M6 2H26A4 4 0 0 1 30 6V20A10 10 0 0 1 20 30H12A10 10 0 0 1 2 20V6A4 4 0 0 1 6 2Z"/>'
PILL = '<rect x="0.5" y="8" width="31" height="16" rx="8"/>'
SQUARE = '<rect x="2" y="2" width="28" height="28" rx="6"/>'


def text(label, size, y=None):
    y = y if y is not None else 16 + size * 0.36
    return (f'<text x="16" y="{y:.2f}" text-anchor="middle" font-size="{size}" '
            f'{FONT}>{label}</text>')


def lines():  # Menu: hamburger
    return ''.join(f'<rect x="10" y="{y}" width="12" height="2.2" rx="1.1"/>' for y in (11.4, 14.9, 18.4))


def dots():  # Options: ellipsis
    return ''.join(f'<circle cx="{x}" cy="16" r="2"/>' for x in (10, 16, 22))


def capture_mark():  # Capture: ring
    return ('<circle cx="16" cy="16" r="7.5" fill="none" stroke-width="2.6" stroke="CUR"/>')


# The Stadia logo mark, from Simple Icons (icons/stadia.svg, 24x24 viewBox, CC0;
# https://github.com/simple-icons/simple-icons). "Stadia" is a Google trademark.
STADIA_MARK = (
    "M6.5253 10.0302a18.279 18.279 0 0 1 15.7805.263c.263.1973.6575 0 .7233-.263l.9205-2.8273c.1315-.263 "
    "0-.6576-.3288-.789A22.3557 22.3557 0 0 0 .2788 8.6493a.6575.6575 0 0 0-.1972.8548l2.1698 4.7999c.1315"
    ".3287.526.526.8548.3945 2.4328-.9205 6.1807-1.841 9.9943-1.315-2.63.4602-4.6684 1.3807-6.3122 2.367a.65"
    "75.6575 0 0 0-.1972.8548L7.906 19.63c.1315.263.4603.3288.6575.1315.526-.526 1.052-.9205 1.5123-1.1835 "
    "2.104-1.1836 4.9972-2.1041 8.8765-1.9068a.6575.6575 0 0 0 .6576-.4603l.9862-2.9589c.1316-.263 0-.6575-"
    ".263-.789a20.0544 20.0544 0 0 0-13.8737-2.4328z"
)


def stadia_logo():  # Guide button: the Stadia mark, centred and scaled into the 32x32 circle
    return (f'<path transform="translate(16 16) scale(0.82) translate(-12 -12.6)" '
            f'd="{STADIA_MARK}"/>')


# name -> (shape, inner markup, outline_only)
GLYPHS = {
    "stadia_button_a": (CIRCLE, text("A", 17), False),
    "stadia_button_b": (CIRCLE, text("B", 17), False),
    "stadia_button_x": (CIRCLE, text("X", 17), False),
    "stadia_button_y": (CIRCLE, text("Y", 17), False),
    "stadia_l1": (BUMPER, text("L1", 13), False),
    "stadia_r1": (BUMPER, text("R1", 13), False),
    "stadia_l2": (TRIGGER, text("L2", 13), False),
    "stadia_r2": (TRIGGER, text("R2", 13), False),
    "stadia_l2_soft": (TRIGGER, text("L2", 13), True),
    "stadia_r2_soft": (TRIGGER, text("R2", 13), True),
    "stadia_l3": (CIRCLE, text("L3", 13), False),
    "stadia_r3": (CIRCLE, text("R3", 13), False),
    "stadia_menu": (PILL, lines(), False),
    "stadia_options": (PILL, dots(), False),
    "stadia_capture": (SQUARE, capture_mark(), False),
    # Guide button (the Stadia button): the Stadia logo in a circle.
    "stadia_button_logo": (CIRCLE, stadia_logo(), False),
}

HEAD = '<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">'


def paint(markup, colour):
    """Colour a fragment: fill everything, and resolve the ring's stroke colour."""
    return f'<g fill="{colour}">{markup.replace("CUR", colour)}</g>'


def render(style, shape, inner, outline):
    if style in ("dark", "light"):
        body, label = ("black", "white") if style == "dark" else ("white", "black")
        if outline:  # soft trigger pull: outlined shape, label in the outline colour
            shape_svg = f'<g fill="none" stroke="{body}" stroke-width="2.4">{shape}</g>'
            return HEAD + shape_svg + paint(inner, body) + "</svg>\n"
        return HEAD + paint(shape, body) + paint(inner, label) + "</svg>\n"
    # knockout: white shape with the label cut out through a mask
    mask = ('<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">'
            '<rect width="32" height="32" fill="white"/>' + paint(inner, "black") + '</mask>')
    if outline:
        return (HEAD + f'<g fill="none" stroke="white" stroke-width="2.4">{shape}</g>'
                + paint(inner, "white") + "</svg>\n")
    return HEAD + "<defs>" + mask + "</defs>" + f'<g mask="url(#m)">{paint(shape, "white")}</g></svg>\n'


def main(out):
    for style in ("dark", "light", "knockout"):
        os.makedirs(os.path.join(out, style), exist_ok=True)
        for name, (shape, inner, outline) in GLYPHS.items():
            with open(os.path.join(out, style, name + ".svg"), "w", encoding="utf-8", newline="\n") as f:
                f.write(render(style, shape, inner, outline))
    print(f"wrote {len(GLYPHS)} glyphs x 3 styles to {out}")


if __name__ == "__main__":
    main(sys.argv[1])
