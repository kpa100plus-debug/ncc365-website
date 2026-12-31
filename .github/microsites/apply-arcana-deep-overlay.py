#!/usr/bin/env python3
"""Verify an immutable Arcana source archive and apply only manifest-listed text overrides and the exact verified Korean font subset."""
from __future__ import annotations
import hashlib, json, sys, zipfile
from pathlib import Path, PurePosixPath

PREFIX = 'arcana-day.pages.dev/'
BASE_SHA = '5bd226b246791a3257ba534432f4072af2d951ad8487b9b33a95d75cc070ca81'
EXTENSIONS = {'.mjs', '.js', '.html', '.css', '.json', '.md'}
APPROVED_IDLE_SHA = '48fab57816c54e1107551966911e4f1287b3b5cc2652a1a341d0039c8475cbeb'
APPROVED_SOURCE_PATH = 'ritual/SOURCE.txt'

def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()

def main(base: Path, overlay: Path, output: Path) -> None:
    assert base.resolve() != output.resolve(), 'Immutable input must remain separate'
    manifest = json.loads((overlay/'manifest.json').read_text('utf-8'))
    assert manifest['baselineSha256'] == BASE_SHA == sha(base.read_bytes()), 'Wrong previous Arcana archive'
    changes: dict[str, bytes] = {}
    listed: set[str] = set()
    for entry in manifest['files']:
        rel = entry['path']; p = PurePosixPath(rel)
        assert p.as_posix() == rel and not p.is_absolute() and all(x not in ('', '.', '..') for x in p.parts), rel
        assert (p.suffix in EXTENSIONS or rel in {'deck-v2/fonts/kr-context.woff','ritual/idle.mp4',APPROVED_SOURCE_PATH}) and not rel.endswith(('/art-manifest.json','/fallback-manifest.json')), rel
        assert not rel.startswith('ritual/') or p.suffix == '.css' or rel in {'ritual/idle.mp4',APPROVED_SOURCE_PATH}, rel
        assert rel not in listed, rel
        listed.add(rel); f = overlay/'files'/rel
        assert f.is_file() and not f.is_symlink() and (overlay/'files').resolve() in f.resolve().parents, rel
        b = f.read_bytes(); assert b and len(b)==entry['bytes'] and sha(b)==entry['sha256'], rel
        if rel == 'deck-v2/fonts/kr-context.woff':
            assert sha(b) == '39e45cc5995d27db6f633496fb223a547fbe1ea59dab6868d7699cf583b3b056' and b[:4] == b'wOFF', rel
        elif rel == 'ritual/idle.mp4':
            assert sha(b) == APPROVED_IDLE_SHA and b[4:8] == b'ftyp' and len(b)==133657, rel
        else:
            b.decode('utf-8')
        changes[PREFIX+rel] = b
    assert changes and 'index.html' in listed and 'deck-v2/app.mjs' in listed
    actual = {p.relative_to(overlay/'files').as_posix() for p in (overlay/'files').rglob('*') if p.is_file()}
    assert actual == listed, ('unlisted files', actual ^ listed)
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(base) as src, zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as dst:
        base_names=src.namelist(); assert len(base_names)==len(set(base_names)) and src.testzip() is None
        for entry in src.infolist():
            name=entry.filename; b=changes.get(name,src.read(name))
            dst.writestr(entry,b)
        for name,b in sorted(changes.items()):
            if name not in base_names: dst.writestr(name,b)
    with zipfile.ZipFile(base) as src,zipfile.ZipFile(output) as dst:
        assert dst.testzip() is None
        expected=set(src.namelist())|set(changes); assert set(dst.namelist()) == expected
        unchanged=[n for n in src.namelist() if n not in changes]
        for n in unchanged: assert src.read(n)==dst.read(n),n
        for n,b in changes.items(): assert dst.read(n)==b,n
        outside=[n for n in src.namelist() if not n.startswith(PREFIX)]; assert len(outside)==32
        for i in range(78):
            for ext in (f'deck-v2/{i:02}.webp',f'deck-v2/fallback/{i:02}.jpg'):
                n=PREFIX+ext;assert src.read(n)==dst.read(n),n
        assert sha(dst.read(PREFIX+'ritual/ritual.mp4'))=='7a6bddb3118052b0a609c4dc6e625800612fc2fde42c0a8f7a799c2f53604dcc'
        assert sha(dst.read(PREFIX+'ritual/idle.mp4'))==APPROVED_IDLE_SHA
    print(f'Arcana deep overlay: {len(changes)} verified changed/new files; {len(unchanged)} unchanged files; {len(outside)} non-Arcana entries unchanged; result sha256={sha(output.read_bytes())}',file=sys.stderr)

if __name__=='__main__':
    assert len(sys.argv)==4, 'usage: base.zip overlay/ output.zip'
    main(*map(Path,sys.argv[1:]))
