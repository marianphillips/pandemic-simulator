"""Opens the app window. Run with: python -m pandemic_simulator"""

from pathlib import Path

import webview

from .api import Api
from .data import load

PAGE = Path(__file__).parent / "web" / "index.html"


def main() -> None:
    webview.settings["ALLOW_DOWNLOADS"] = False
    webview.create_window(
        "UK pandemic simulator",
        # A file address keeps pywebview from starting its own web server.
        PAGE.resolve().as_uri(),
        js_api=Api(load()),
        width=1280,
        height=820,
        min_size=(900, 620),
    )
    webview.start(http_server=False, private_mode=True)


if __name__ == "__main__":
    main()
