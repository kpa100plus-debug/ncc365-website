from pathlib import Path
import sys,zipfile,hashlib,json
baseline=Path(sys.argv[1]);site=Path(sys.argv[2]);dest=Path(sys.argv[3]);prefix='arcana-day.pages.dev/'
dest.parent.mkdir(exist_ok=True,parents=True)
with zipfile.ZipFile(baseline) as old, zipfile.ZipFile(dest,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as new:
    for entry in old.infolist():
        if not entry.filename.startswith(prefix):
            new.writestr(entry,old.read(entry.filename))
    for f in sorted(site.rglob('*')):
        if f.is_file():
            new.write(f,prefix+f.relative_to(site).as_posix())
with zipfile.ZipFile(baseline) as old, zipfile.ZipFile(dest) as new:
    outside=[x for x in old.namelist() if not x.startswith(prefix)]
    assert all(old.read(x)==new.read(x) for x in outside)
    assert set(outside)==set(x for x in new.namelist() if not x.startswith(prefix))
    assert new.read(prefix+'ritual/ritual.mp4')
    assert hashlib.sha256(new.read(prefix+'ritual/ritual.mp4')).hexdigest()=='7a6bddb3118052b0a609c4dc6e625800612fc2fde42c0a8f7a799c2f53604dcc'
    assert all(prefix+f'deck-v2/{i:02}.webp' in new.namelist() and prefix+f'deck-v2/fallback/{i:02}.jpg' in new.namelist() for i in range(78))
    print(json.dumps({'bytes':dest.stat().st_size,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'otherSiteEntriesUnchanged':len(outside),'arcanaEntries':sum(x.startswith(prefix) for x in new.namelist())}))
