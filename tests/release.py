"""Verify that every offline asset is packaged byte-for-byte and no source scans are shipped."""
from pathlib import Path
import csv
import json
import zipfile

root = Path(__file__).resolve().parents[1]
rows = json.loads(json.loads((root / 'content/math/math.json').read_text())['data'])
ids = {x['id'] for x in rows}
questions = {q['id'] for x in rows for q in x['questions']}
with (root / 'content/validation/原页.csv').open() as f:
    matrix = list(csv.reader(f))[1:]
assert [int(row[0]) for row in matrix] == list(range(1,148))
for n, keys, titles, labs, refs, note in matrix:
    if int(n) in {1, 2, 27}:
        assert note == '不适用'
        continue
    assert set(keys.split(';')) <= ids and set(refs.split(';')) <= questions
    assert len(keys.split(';')) == len(refs.split(';')) == len(titles.split(';'))
    assert all(0 <= int(i) < 16 for i in labs.split(';'))
assert ids == {k for row in matrix for k in row[1].split(';') if k}
with zipfile.ZipFile(root / 'releases/Study-1.0.apk') as apk:
    assert not apk.testzip()
    assert not any(k.lower().endswith(('.pdf','.zip','.keystore','.jks','.p12')) for k in apk.namelist())
    for asset in (root/'shared').rglob('*'):
        if asset.is_file():
            assert apk.read('assets/'+asset.relative_to(root/'shared').as_posix()) == asset.read_bytes(),asset
    print('APK contains',len([k for k in apk.namelist() if k.startswith('assets/')]),'assets')
assert (root/'releases/Study-Setup-x64.exe').read_bytes().startswith(b'MZ')
print('147 source page entries checked')
