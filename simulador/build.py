import re, io, json, base64, zipfile, pathlib, sys

HERE = pathlib.Path(__file__).parent
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent
CODE = ('.ino', '.cpp', '.h')

def text(b):
    try:
        s = b.decode('utf-8')
    except UnicodeDecodeError:
        s = b.decode('mac_roman')
    return s.replace('\r\n', '\n').replace('\r', '\n')

files = []
for p in sorted(ROOT.rglob('*'), key=lambda p: str(p).lower()):
    rel = p.relative_to(ROOT)
    if p.is_file() and p.suffix.lower() in CODE and '.git' not in rel.parts and rel.parts[0] not in ('app', 'github', 'simulador') and not p.name.startswith('._'):
        files.append({'dir': rel.parent.as_posix(), 'name': p.name, 'text': text(p.read_bytes())})
folder = list(files)
for z in sorted(ROOT.glob('*.zip'), key=lambda p: p.name.lower()):
    with zipfile.ZipFile(z) as zf:
        for n in sorted(zf.namelist()):
            q = pathlib.PurePosixPath(n)
            if '__MACOSX' in q.parts or q.name.startswith('._') or q.suffix.lower() not in CODE:
                continue
            f = {'dir': z.name, 'name': q.name, 'text': text(zf.read(n))}
            twin = next((o for o in folder if o['name'] == f['name'] and o['text'].rstrip() == f['text'].rstrip()), None)
            if twin:
                f['same'] = twin['dir']
            files.append(f)

def get(d, n):
    return next(f['text'] for f in files if f['dir'] == d and f['name'] == n)

def nocomment(s):
    return re.sub(r'//[^\n]*|/\*.*?\*/', '', s, flags=re.S)

def nums(s):
    return [int(x, 0) for x in re.findall(r'0x[0-9A-Fa-f]+|\d+', s)]

rnd = get('ors_rnd_oct_clock', 'ors_rnd_oct_clock.ino')
modes_block = nocomment(rnd[rnd.index('byte MODES[MODE_COUNT][12]'):rnd.index('byte ODDS[ODDS_COUNT]')]).split('=', 1)[1]
rows = [nums(r) for r in re.findall(r'\{([^{}]*)\}', modes_block)]
assert len(rows) == 14, len(rows)
rnd_modes = [v for r in rows for v in (r + [0] * 12)[:12]]
odds_block = nocomment(rnd[rnd.index('byte ODDS[ODDS_COUNT]'):rnd.index('void setup')]).split('=', 1)[1]
odds = [(nums(r) + [0] * 128)[:128] for r in re.findall(r'\{([^{}]*)\}', odds_block)]
assert len(odds) == 6, len(odds)

mode_cpp = get('ORSINI_ARPEGGIO/examples/ORSINI_ARPEGGIO', 'Mode.cpp')
arp = [nums(m) for m in re.findall(r'byte\s+\w+\s*\[\]\s*=\s*\{([^}]*)\}', mode_cpp)]
assert len(arp) == 14, len(arp)

drum = get('drummmachine_midi_clock_synced_orsini', 'drummmachine_midi_clock_synced_orsini.ino')
clusters = []
for inst in ('BD', 'SD', 'HH'):
    c = [nums(re.search(r'int %scluster%d\[16\]\s*=\s*\{([^}]*)\}' % (inst, i), drum).group(1)) for i in range(1, 10)]
    assert all(len(x) == 16 for x in c)
    clusters.append(c)

synth = get('orsini/software/MidiVox_Orsini', 'SynthData.cpp')
waves = []
for name in ('sineTable', 'triTable', 'sawTable', 'squareTable', 'stairExpTable', 'particularHardTable'):
    body = re.search(name + r'\[\]\s*PROGMEM\s*=\s*\{(.*?)\}', synth, re.S).group(1)
    v = nums(nocomment(body))
    print(name, len(v))
    waves.append((v + [128] * 256)[:256])

from PIL import Image, ImageOps
im = ImageOps.exif_transpose(Image.open(ROOT / 'MidiVox-Orsini' / 'ors.JPG'))
im.thumbnail((1100, 1100))
buf = io.BytesIO()
im.convert('RGB').save(buf, 'JPEG', quality=80)
photo = 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()

def js(o):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')

data = {'rndModes': rnd_modes, 'odds': odds, 'arpScales': arp, 'clusters': clusters, 'waves': waves}
html = (HERE / 'template.html').read_text('utf-8')
for key, val in (('__DATA__', js(data)), ('__FILES__', js(files)), ('__PHOTO__', photo),
                 ('__VM__', (HERE / 'vm.js').read_text('utf-8')), ('__UI__', (HERE / 'ui.js').read_text('utf-8'))):
    html = html.replace(key, val, 1)
out = ROOT / 'orsini_simulador.html'
out.write_text(html, 'utf-8')
(HERE / 'data.json').write_text(js(data), 'utf-8')
print(out, len(html), 'files', len(files))
