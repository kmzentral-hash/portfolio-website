"""Package a trusted local Vite build for the Windows launcher."""
from __future__ import annotations

import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
DIST = HERE.parent / "dist"
ALLOWED = re.compile(
    r"(?:(?:assets|branding|experience|visuals)/[\w-][\w.-]*|"
    r"index\.html|favicon\.ico|robots\.txt|sitemap\.xml)\Z",
    re.ASCII,
)


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def pack(revision: str) -> None:
    if re.fullmatch(r"[0-9]{10}", revision) is None:
        raise ValueError("Eine zehnstellige, aufsteigende Buildnummer ist erforderlich.")
    files: dict[str, bytes] = {}
    for path in sorted(DIST.rglob("*")):
        if path.is_symlink() or path.is_junction():
            raise ValueError(f"Unzulässiger Link: {path.name}")
        if not path.is_file() or path.name in {"_headers", "_redirects"}:
            continue
        name = path.relative_to(DIST).as_posix()
        if not ALLOWED.fullmatch(name) or path.stat().st_size > 32 * 1024**2:
            raise ValueError(f"Unzulässige Datei: {name}")
        files[name] = path.read_bytes()
    if "index.html" not in files or not any(name.startswith("assets/") for name in files):
        raise ValueError("Zuerst npm run build ausführen.")
    if len(files) > 250 or sum(map(len, files.values())) > 64 * 1024**2:
        raise ValueError("Build überschreitet die Starter-Grenzen.")
    archive = HERE / "site.zip"
    meta = HERE / "bundle.json"
    previous = json.loads(meta.read_bytes()) if meta.is_file() else None
    if previous and int(revision) <= int(previous["revision"]):
        raise ValueError("Die neue Buildnummer muss größer sein als die bisherige.")
    temporary = archive.with_suffix(".zip.tmp")
    try:
        with zipfile.ZipFile(temporary, "x") as out:
            for name, data in files.items():
                entry = zipfile.ZipInfo(name, date_time=(2026, 12, 15, 0, 0, 0))
                out.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=7)
        data = temporary.read_bytes()
        if len(data) > 32 * 1024**2:
            raise ValueError("Das ZIP überschreitet die Starter-Grenze.")
        with zipfile.ZipFile(temporary) as result:
            if result.testzip() is not None or any(result.read(n) != b for n, b in files.items()):
                raise ValueError("Das erzeugte ZIP konnte nicht verifiziert werden.")
        manifest = {"schema": 1, "revision": revision, "sha256": digest(data),
                    "files": {name: digest(raw) for name, raw in files.items()}}
        meta_tmp = meta.with_suffix(".json.tmp")
        with meta_tmp.open("x", encoding="utf-8", newline="\n") as handle:
            json.dump(manifest, handle, indent=2)
            handle.write("\n")
        temporary.replace(archive)
        meta_tmp.replace(meta)
        print(f"{revision}: {len(files)} Dateien, SHA-256 {manifest['sha256']}")
    finally:
        temporary.unlink(missing_ok=True)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Aufruf: python portable/pack.py JJMMTT... (10 Ziffern)")
    pack(sys.argv[1])
