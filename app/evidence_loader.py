"""Safe on-disk scanner and file reader for the evidence/ directory."""

from __future__ import annotations

import mimetypes
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
EVIDENCE_DIR = ROOT_DIR / "evidence"

TEXT_EXTENSIONS = {
    ".txt",
    ".nmap",
    ".gnmap",
    ".xml",
    ".log",
    ".md",
    ".sh",
    ".ps1",
    ".json",
    ".reg",
}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif"}
MAX_TEXT_BYTES = 131072  # 128 KB preview cap


def classify_ext(ext: str) -> str:
    e = ext.lower()
    if e in TEXT_EXTENSIONS:
        return "text"
    if e in IMAGE_EXTENSIONS:
        return "image"
    return "binary"


def list_evidence(base_dir: Path | None = None) -> dict[str, Any]:
    ev_root = (base_dir or EVIDENCE_DIR).resolve()
    folders = []
    total_files = 0
    total_bytes = 0

    if not ev_root.exists():
        return {"folders": [], "total_files": 0, "total_bytes": 0}

    for folder in sorted(p for p in ev_root.iterdir() if p.is_dir()):
        files = []
        folder_bytes = 0
        for f in sorted(p for p in folder.rglob("*") if p.is_file()):
            rel = f.relative_to(ev_root).as_posix()
            sz = f.stat().st_size
            folder_bytes += sz
            files.append(
                {
                    "name": f.name,
                    "path": rel,
                    "ext": f.suffix.lower(),
                    "kind": classify_ext(f.suffix),
                    "size": sz,
                }
            )
        total_files += len(files)
        total_bytes += folder_bytes
        folders.append(
            {
                "name": folder.name,
                "file_count": len(files),
                "size_bytes": folder_bytes,
                "files": files,
            }
        )

    return {
        "root": "evidence",
        "total_files": total_files,
        "total_bytes": total_bytes,
        "folders": folders,
    }


def resolve_safe_path(rel_path: str, base_dir: Path | None = None) -> Path:
    ev_root = (base_dir or EVIDENCE_DIR).resolve()
    clean = rel_path.lstrip("/\\")
    if clean.startswith("evidence/"):
        clean = clean[len("evidence/") :]
    target = (ev_root / clean).resolve()
    if not str(target).startswith(str(ev_root)) or target == ev_root:
        raise PermissionError("Path traversal blocked")
    if not target.is_file():
        raise FileNotFoundError(f"Evidence file not found: {rel_path}")
    return target


def read_evidence_text(rel_path: str, base_dir: Path | None = None) -> dict[str, Any]:
    target = resolve_safe_path(rel_path, base_dir)
    kind = classify_ext(target.suffix)
    sz = target.stat().st_size
    if kind != "text":
        return {
            "path": target.relative_to((base_dir or EVIDENCE_DIR).resolve()).as_posix(),
            "name": target.name,
            "kind": kind,
            "size": sz,
            "truncated": False,
            "content": None,
        }
    raw = target.read_bytes()
    truncated = len(raw) > MAX_TEXT_BYTES
    text = raw[:MAX_TEXT_BYTES].decode("utf-8", errors="replace")
    return {
        "path": target.relative_to((base_dir or EVIDENCE_DIR).resolve()).as_posix(),
        "name": target.name,
        "kind": "text",
        "size": sz,
        "truncated": truncated,
        "content": text,
    }


def read_evidence_raw(rel_path: str, base_dir: Path | None = None) -> tuple[bytes, str, str]:
    target = resolve_safe_path(rel_path, base_dir)
    mime, _ = mimetypes.guess_type(target.name)
    return target.read_bytes(), (mime or "application/octet-stream"), target.name
