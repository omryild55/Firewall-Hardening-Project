"""HTTP + JSON REST API server for the Firewall Hardening Audit Workbench."""

from __future__ import annotations

import argparse
import json
import mimetypes
import os
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from app import __version__
from app.audit_logger import AuditLogger
from app.engine import FirewallEngine
from app.evidence_loader import list_evidence, read_evidence_raw, read_evidence_text

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT_DIR / "web"


class WorkbenchState:
    def __init__(self) -> None:
        self.started_at = time.time()
        self.engine = FirewallEngine()
        self.logger = AuditLogger()
        self.evidence_index = list_evidence()
        self.logger.record(
            "SYSTEM_START",
            f"Workbench initialized ({self.evidence_index['total_files']} evidence files indexed)",
            {"version": __version__, "folders": len(self.evidence_index["folders"])},
        )


def make_handler(state: WorkbenchState):
    class WorkbenchHandler(BaseHTTPRequestHandler):
        def log_message(self, fmt: str, *args: Any) -> None:
            # Keep stdout clean; audit events go to AuditLogger
            return

        def _send_json(self, obj: Any, status: int = 200, headers: dict[str, str] | None = None) -> None:
            body = json.dumps(obj, ensure_ascii=False, indent=2).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            if headers:
                for k, v in headers.items():
                    self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)

        def _send_bytes(self, data: bytes, mime: str, status: int = 200, download_name: str | None = None) -> None:
            self.send_response(status)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            if download_name:
                self.send_header("Content-Disposition", f'inline; filename="{download_name}"')
            self.end_headers()
            self.wfile.write(data)

        def _serve_static(self, url_path: str) -> None:
            rel = "index.html" if url_path in ("/", "", "/tr", "/en", "/vmware") else url_path.lstrip("/")
            target = (WEB_DIR / rel).resolve()
            if not str(target).startswith(str(WEB_DIR.resolve())) or not target.is_file():
                self._send_json({"error": "Not found"}, status=HTTPStatus.NOT_FOUND)
                return
            mime, _ = mimetypes.guess_type(target.name)
            self._send_bytes(target.read_bytes(), mime or "application/octet-stream")

        def do_GET(self) -> None:
            parsed = urlparse(self.path)
            path = parsed.path
            qs = parse_qs(parsed.query)

            if path == "/api/health":
                self._send_json(
                    {
                        "status": "ok",
                        "version": __version__,
                        "uptime_sec": round(time.time() - state.started_at, 1),
                        "evidence_files": state.evidence_index["total_files"],
                    }
                )
                return

            if path == "/api/topology":
                self._send_json(state.engine.topology)
                return

            if path == "/api/risk":
                self._send_json(state.engine.get_risk_summary())
                return

            if path == "/api/scenarios/compare":
                data = state.engine.compare_all()
                state.logger.record("SCENARIO_COMPARE", "Ran all 8 Baseline vs. Hardened scenarios", {"count": len(data)})
                self._send_json({"scenarios": data})
                return

            if path == "/api/evidence":
                state.evidence_index = list_evidence()
                self._send_json(state.evidence_index)
                return

            if path == "/api/evidence/file":
                rel = (qs.get("path") or [""])[0]
                raw_flag = (qs.get("raw") or ["0"])[0] == "1"
                try:
                    if raw_flag:
                        blob, mime, fname = read_evidence_raw(rel)
                        state.logger.record("EVIDENCE_DOWNLOAD", f"Accessed raw artifact {rel}", {"path": rel, "bytes": len(blob)})
                        self._send_bytes(blob, mime, download_name=fname)
                    else:
                        info = read_evidence_text(rel)
                        state.logger.record("EVIDENCE_VIEW", f"Viewed evidence file {info['path']}", {"path": info["path"], "size": info["size"]})
                        self._send_json(info)
                except PermissionError:
                    self._send_json({"error": "Forbidden path"}, status=HTTPStatus.FORBIDDEN)
                except FileNotFoundError:
                    self._send_json({"error": "File not found"}, status=HTTPStatus.NOT_FOUND)
                return

            if path == "/api/logs":
                limit = int((qs.get("limit") or ["50"])[0])
                self._send_json({"events": state.logger.get_recent(limit=min(limit, 200))})
                return

            if path == "/api/logs/export":
                report = state.logger.export_report()
                self._send_json(
                    report,
                    headers={"Content-Disposition": 'attachment; filename="firewall-audit-session.json"'},
                )
                return

            self._serve_static(path)

        def do_POST(self) -> None:
            parsed = urlparse(self.path)
            if parsed.path != "/api/simulate":
                self._send_json({"error": "Not found"}, status=HTTPStatus.NOT_FOUND)
                return
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            try:
                body = json.loads(raw.decode("utf-8"))
            except json.JSONDecodeError:
                self._send_json({"error": "Invalid JSON body"}, status=HTTPStatus.BAD_REQUEST)
                return

            mode = body.get("mode", "hardened")
            scenario_id = body.get("scenario_id")
            try:
                if scenario_id:
                    res = state.engine.run_scenario(mode, scenario_id)
                    first_v = res["probe_results"][0]["verdict"] if res["probe_results"] else "AUDIT"
                    state.logger.record(
                        "SCENARIO_RUN",
                        f"[{scenario_id}] ({mode.upper()}) -> {first_v}",
                        {"scenario_id": scenario_id, "mode": mode, "verdict": first_v},
                    )
                    self._send_json(res)
                else:
                    res = state.engine.evaluate_packet(
                        mode=mode,
                        src_ip=body.get("src_ip", "192.168.30.100"),
                        dst_ip=body.get("dst_ip", "192.168.30.1"),
                        proto=body.get("proto", "tcp"),
                        dst_port=int(body.get("port", 443)),
                        rate_pps=int(body.get("pps", 1)),
                        packet_count=int(body.get("count", 1)),
                    )
                    state.logger.record(
                        "PACKET_PROBE",
                        f"[{mode.upper()}] {res['src_ip']} -> {res['dst_ip']}:{res['port']}/{res['proto']} = {res['verdict']}",
                        {"rule": res["matched_rule"], "verdict": res["verdict"]},
                    )
                    self._send_json(res)
            except (ValueError, KeyError) as exc:
                self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    return WorkbenchHandler


def run_server(host: str, port: int) -> None:
    state = WorkbenchState()
    httpd = ThreadingHTTPServer((host, port), make_handler(state))
    print(f"Firewall Hardening Workbench v{__version__} listening on http://{host}:{port}/")
    print(f"Indexed {state.evidence_index['total_files']} real lab artifacts across {len(state.evidence_index['folders'])} folders.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
    finally:
        httpd.server_close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Firewall Hardening Workbench HTTP Server")
    parser.add_argument("--host", default=os.environ.get("HOST", "0.0.0.0"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8765")))
    args = parser.parse_args()
    run_server(args.host, args.port)


if __name__ == "__main__":
    main()
