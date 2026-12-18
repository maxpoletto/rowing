"""Install the viewer assets without touching imported logbooks."""

import base64
import os
import shutil
from pathlib import Path


def logo_css(filename):
    if not filename:
        return ""
    logo = Path(filename)
    types = {".png": "png", ".jpg": "jpeg", ".jpeg": "jpeg", ".webp": "webp", ".svg": "svg+xml"}
    image_type = types.get(logo.suffix.lower())
    if not image_type or not logo.is_file() or not logo.stat().st_size:
        raise SystemExit(f"EFA_LOGO must be a PNG, JPEG, WebP or SVG file: {logo}")
    encoded = base64.b64encode(logo.read_bytes()).decode("ascii")
    url = f"data:image/{image_type};base64,{encoded}"
    return f'header::after {{ content: ""; background-image: url("{url}"); }}\n'


def install(root, logo):
    app = Path(__file__).resolve().parents[1] / "app"
    # Embed the optional image in a generated stylesheet so an in-place
    # install never changes the checked-in HTML or overwrites the input.
    css = logo_css(logo)
    if root.resolve() != app:
        table = Path("node_modules/@maxpoletto/sortable-table/src")
        (root / table).mkdir(parents=True, exist_ok=True)
        assets = ("index.html", "app.js", "styles.css",
                  table / "sortable-table.js", table / "sortable-table.css")
        for asset in assets:
            shutil.copyfile(app / asset, root / asset)
    (root / "club.css").write_text(css, encoding="ascii")


if __name__ == "__main__":
    install(Path(os.environ["EFA_WEBROOT"]), os.environ.get("EFA_LOGO"))
