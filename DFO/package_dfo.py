#!/usr/bin/env python3
"""Package a DFO app directory into a .dfo ZIP archive."""
import argparse
import json
import zipfile
from pathlib import Path

def main():
    parser = argparse.ArgumentParser(description="Build a FoxRevival .dfo package")
    parser.add_argument("app_dir", type=Path, help="Directory containing manifest.json and app/")
    parser.add_argument("-o", "--output", type=Path, help="Output .dfo path")
    args = parser.parse_args()
    root = args.app_dir.resolve()
    manifest_path = root / "manifest.json"
    if not manifest_path.is_file():
        raise SystemExit("manifest.json is missing")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("format") != "DFO" or manifest.get("formatVersion") != 1:
        raise SystemExit("Unsupported DFO manifest")
    entry = manifest.get("entry", "")
    if not isinstance(entry, str) or not entry.startswith("app/") or ".." in Path(entry).parts:
        raise SystemExit("Invalid manifest entry path")
    if not (root / entry).is_file():
        raise SystemExit("App entry file does not exist")
    output = args.output or (root.parent / (root.name + ".dfo"))
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(root.rglob("*")):
            if path.is_file():
                archive.write(path, path.relative_to(root).as_posix())
    print(f"Created: {output}")

if __name__ == "__main__":
    main()
