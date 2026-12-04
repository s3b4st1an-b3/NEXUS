"""Stage the signed universal APK in chunks for Sites' per-file size limit."""
import hashlib
import json
from pathlib import Path


root = Path(__file__).resolve().parents[1]
apk = root / "releases" / "android" / "nexus-ghost-survivor.apk"
output = root.parent / "public" / "ghost-android"
output.mkdir(parents=True, exist_ok=True)
data = apk.read_bytes()
digest = hashlib.sha256(data).hexdigest()
chunk_size = 12 * 1024 * 1024
parts = []
for index, start in enumerate(range(0, len(data), chunk_size)):
    name = f"nexus-{digest[:12]}-{index + 1:02}.bin"
    (output / name).write_bytes(data[start:start + chunk_size])
    parts.append(name)
manifest = output / "release.json"
temporary = manifest.with_suffix(".tmp")
temporary.write_text(json.dumps({"parts": parts, "sha256": digest, "bytes": len(data)}), encoding="utf8")
temporary.replace(manifest)
for previous in output.glob("nexus-*.bin"):
    if previous.name not in parts:
        previous.unlink()
print(f"APK staged in {len(parts)} parts · {len(data)} bytes")

