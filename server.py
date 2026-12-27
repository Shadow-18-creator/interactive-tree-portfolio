"""
Lightweight Portfolio Server with Local JSON Storage
--------------------------------------------------
Serves the static portfolio site and provides:
  GET  /api/portfolio  -> Reads storage/portfolio-data.json
  POST /api/portfolio  -> Updates storage/portfolio-data.json (and data.js)
"""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
STORAGE_FILE = BASE_DIR / "storage" / "portfolio-data.json"
DATA_JS_FILE = BASE_DIR / "data.js"


class PortfolioHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def _send_json(self, status_code: int, payload: dict) -> None:
        body = json.dumps(payload, indent=2, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path.split("?")[0] == "/api/portfolio":
            if not STORAGE_FILE.exists():
                self._send_json(404, {"error": "Storage file not found"})
                return
            try:
                data = json.loads(STORAGE_FILE.read_text(encoding="utf-8"))
                self._send_json(200, data)
            except Exception as exc:
                self._send_json(500, {"error": f"Failed to read storage: {exc}"})
            return
        super().do_GET()

    def do_POST(self) -> None:
        if self.path.split("?")[0] != "/api/portfolio":
            self._send_json(404, {"error": "Not found"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 2_000_000:
            self._send_json(400, {"error": "Invalid payload size"})
            return

        try:
            raw = self.rfile.read(length).decode("utf-8")
            data = json.loads(raw)
            if not isinstance(data, dict) or "profile" not in data:
                self._send_json(400, {"error": "Invalid portfolio data structure"})
                return

            STORAGE_FILE.parent.mkdir(parents=True, exist_ok=True)
            formatted = json.dumps(data, indent=2, ensure_ascii=False)
            STORAGE_FILE.write_text(formatted + "\n", encoding="utf-8")

            # Keep data.js in sync for static / file:// fallback
            js_content = (
                "/**\n * Portfolio Data Configuration\n */\n"
                f"window.PORTFOLIO_DATA = {formatted};\n"
            )
            DATA_JS_FILE.write_text(js_content, encoding="utf-8")

            self._send_json(200, {"ok": True, "storage": "storage/portfolio-data.json"})
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Invalid JSON"})
        except Exception as exc:
            self._send_json(500, {"error": f"Failed to save storage: {exc}"})


if __name__ == "__main__":
    port = 8090
    server = ThreadingHTTPServer(("127.0.0.1", port), PortfolioHandler)
    print(f"Portfolio server running at http://localhost:{port}")
    server.serve_forever()
