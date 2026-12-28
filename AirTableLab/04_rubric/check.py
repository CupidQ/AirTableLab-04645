"""Verify the sealed directory and rerun the independent Fraction oracle in a disposable directory."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def main():
    lines = (ROOT / "SHA256SUMS.txt").read_text(encoding="utf-8").splitlines()
    known = set()
    for line in lines:
        expected, name = line.split("  ", 1)
        path = ROOT / name
        if path.is_symlink() or ROOT not in path.resolve().parents or name in known:
            raise ValueError("[D01] expected unique local file | actual " + name)
        known.add(name)
        got = hashlib.sha256(path.read_bytes()).hexdigest()
        if got != expected:
            raise ValueError(f"[D01] {name} expected {expected} | actual {got}")
    print("PASS D01 | SHA-256", len(known), "files")
    ref = ROOT / "04_rubric" / "13656_reference.py"
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp) / ref.name
        shutil.copyfile(ref, copy)
        subprocess.run([sys.executable, "-B", str(copy)], check=True, stdout=subprocess.PIPE)
        got = json.loads(copy.with_suffix(".json").read_text(encoding="utf-8"))
        want = json.loads(ref.with_suffix(".json").read_text(encoding="utf-8"))
        if got != want or len(got) != 5:
            raise ValueError(f"[I01] expected {want} | actual {got}")
    print("PASS I01 | independent exact recomputation of five cases")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("FAIL [D01] expected reproducible package | actual", exc, file=sys.stderr)
        raise SystemExit(1)
