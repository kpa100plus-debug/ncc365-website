#!/usr/bin/env bash
# Read-only deployment assembly; original full archive remains immutable rollback.
set -euo pipefail
base="$1"
out="$2"
parts="$3"
if [[ ! -f "$parts/manifest.json" ]]; then
  printf '%s\n' "$base"
  exit 0
fi
python - "$base" "$out" "$parts" <<'PY'
import hashlib,json,sys,zipfile
from pathlib import Path
base,out,parts=map(Path,sys.argv[1:]);m=json.loads((parts/'manifest.json').read_text())
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
assert digest(base)==m['baselineSha256'], "Legacy archive changed: retire/update chunk manifest deliberately after carrying forward current Arcana files."
assert m['candidateSha256']=='5bd226b246791a3257ba534432f4072af2d951ad8487b9b33a95d75cc070ca81'
assert m['candidateBytes']==23996065
assert [p['name'] for p in m['parts']]==[f'part-{i:02}.bin' for i in range(6)]
out.parent.mkdir(parents=True,exist_ok=True)
with out.open('wb') as handle:
 for entry in m['parts']:
  p=parts/entry['name'];b=p.read_bytes()
  assert len(b)==entry['bytes'] and hashlib.sha256(b).hexdigest()==entry['sha256'],entry['name']
  handle.write(b)
assert out.stat().st_size==m['candidateBytes'] and digest(out)==m['candidateSha256'],"Reconstructed ZIP mismatch"
with zipfile.ZipFile(base) as b,zipfile.ZipFile(out) as n:
 prefix='arcana-day.pages.dev/'
 outside=[x for x in b.namelist() if not x.startswith(prefix)]
 assert len(outside)==32
 assert set(outside)==set(x for x in n.namelist() if not x.startswith(prefix))
 assert all(b.read(x)==n.read(x) for x in outside),"Non-Arcana source changed"
 assert n.testzip() is None
 assert hashlib.sha256(n.read(prefix+'ritual/ritual.mp4')).hexdigest()=='7a6bddb3118052b0a609c4dc6e625800612fc2fde42c0a8f7a799c2f53604dcc'
 assert all(prefix+f'deck-v2/{i:02}.webp' in n.namelist() and prefix+f'deck-v2/fallback/{i:02}.jpg' in n.namelist() for i in range(78))
print(f"Exact archive ready: {out.stat().st_size} bytes, {len(outside)} other-site entries unchanged.",file=sys.stderr)
PY
overlay="$(dirname "$parts")/arcana-deep-20261231"
if [[ -f "$overlay/manifest.json" ]]; then
  deep_out="${out%.zip}.deep.zip"
  python "$(dirname "${BASH_SOURCE[0]}")/apply-arcana-deep-overlay.py" "$out" "$overlay" "$deep_out"
  printf '%s\n' "$deep_out"
else
  printf '%s\n' "$out"
fi

# 2026-12-31: manifest-verified Arcana responsive layout deployment trigger.

# 2026-12-31: manifest-verified Arcana ambient motion deployment trigger.
