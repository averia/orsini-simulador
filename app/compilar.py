#!/usr/bin/env python3
"""Compila los sketches de la carpeta ORSINI para ATmega328P a 16 MHz (sin bootloader).

Trabaja siempre sobre copias en una carpeta temporal: los originales no se tocan.
Uso:  python compilar.py            (todos)
      python compilar.py arp synth  (solo esos)
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

APP = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(APP)
COMPAT = os.path.join(APP, 'compat')
OUT = os.path.join(APP, 'firmwares')
SOURCE_EXT = ('.ino', '.cpp', '.h')
ARP = 'ORSINI_ARPEGGIO/examples/ORSINI_ARPEGGIO'
MIDI32 = [ARP + '/MIDI.h', ARP + '/MIDI.cpp']      # libreria MIDI 3.2 incluida en la carpeta

# Avisos electricos. En la Orsini los pulsadores de los pines 2-6 van directos a masa: si el sketch
# pone uno de esos pines como salida en ALTO y se aprieta, el pin queda en cortocircuito.
W_RND = 'El pin 3 es salida de reloj: no aprietes el pulsador del pin 3 mientras corre.'
W_SERVOS = 'Pensado para otra conexion: saca señal por los pines 3, 5, 6 (pulsadores) y 9, 11 (DAC). No aprietes los pulsadores de los pines 3, 5 y 6.'
W_SOL = 'Pone como salida los pines 2 a 13, incluidos los de los pulsadores (2-6). No aprietes ningun pulsador mientras corre.'
W_CV = 'Usa los pines 4 y 5 como gate y el 4 esta en ALTO en reposo: no aprietes los pulsadores de los pines 4 y 5.'

# id: (nombre, orden, sketch principal, archivos, aviso, notas de compilacion)
# Un archivo es "ruta" o ("zip", nombre_del_zip)
FIRMWARES = {
    'arp': ('ORSINI ARPEGIO (carpeta)', 1, 'ORSINI_ARPEGGIO.ino', [ARP], None),
    'arpPin8': ('Arpegio con reloj en el pin 8', 2, 'ORSINI_ARPEGGIO.ino', [('zip', 'ORSINI_ARPEGGIO 3.zip')], None),
    'arpOut': ('Arpegio con salida de reloj MIDI', 3, 'ORSINI_ARPEGGIO.ino', [('zip', 'ORSINI_ARPEGGIO_midiClockOut.zip')], None),
    'arpModes': ('Arpegio con modos', 4, 'ORSINI_ARPEGGIO.ino', [('zip', 'ORSINI_ARPEGGIO_MODES.zip')], None),
    'drumSync': ('Caja de ritmos sincronizada por MIDI clock', 5, 'drummmachine_midi_clock_synced_orsini.ino',
                 ['drummmachine_midi_clock_synced_orsini'] + MIDI32, None),
    'drumServo': ('Caja de ritmos para servos', 6, 'drummmachine_servo_orsini.ino',
                  ['drummmachine_servo_orsini'] + MIDI32, None),
    'rnd': ('Piano aleatorio', 7, 'ors_rnd_oct.ino', ['ors_rnd_oct/ors_rnd_oct/ors_rnd_oct.ino'], None),
    'rnd1': ('Piano aleatorio, copia (1)', 8, 'ors_rnd_oct(1).ino', ['ors_rnd_oct/ors_rnd_oct/ors_rnd_oct(1).ino'], None),
    'rndClk': ('Piano aleatorio con reloj MIDI', 9, 'ors_rnd_oct_clock.ino', ['ors_rnd_oct_clock'], W_RND),
    'rndSol': ('Piano aleatorio para solenoides', 10, 'ors_rnd_clock_1oct_solenoids.ino', ['ors_rnd_clock_1oct_solenoids'], W_RND),
    'player': ('random_player_orsini', 11, 'random_player_orsini.ino', ['MidiVox-Orsini/random_player_orsini'], None),
    'synth': ('MidiVox Orsini: sintetizador', 12, 'MidiVox_Orsini.ino', ['orsini/software/MidiVox_Orsini'], None),
    'cv': ('MidiVox 1 V/oct v3', 13, 'MidiVox_1VpO_v3.ino', ['MidiVox_1VpO_v3'], W_CV),
    'sixServos': ('midi_servos', 14, 'midi_servos.ino', ['midi_servos'] + MIDI32, W_SERVOS),
    'sol': ('midi_solenoide', 15, 'midi_solenoide.ino', ['midi_solenoide'] + MIDI32, W_SOL),
    'bounce': ('bounce_change', 16, 'bounce_change.ino', [('zip', 'bounce_change.zip')], None),
}
# 'pca' (servo_midi) no esta: usa Serial1, que el ATmega328P no tiene.
# En 'rnd' y 'rnd1' el pin 3 tambien se configura como salida.
for _id in ('rnd', 'rnd1'):
    FIRMWARES[_id] = FIRMWARES[_id][:4] + (W_RND,)


def find_cli():
    candidates = [os.environ.get('ARDUINO_CLI'), shutil.which('arduino-cli'),
                  r'C:\Program Files\Arduino IDE\resources\app\lib\backend\resources\arduino-cli.exe',
                  os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Programs', 'Arduino IDE', 'resources', 'app',
                               'lib', 'backend', 'resources', 'arduino-cli.exe')]
    return next((c for c in candidates if c and os.path.isfile(c)), None)


def gather(sources):
    """Devuelve {nombre: bytes} con los archivos de un sketch."""
    files = {}
    for src in sources:
        if isinstance(src, tuple):
            with zipfile.ZipFile(os.path.join(ROOT, src[1])) as z:
                for n in z.namelist():
                    base = n.split('/')[-1]
                    if '__MACOSX' not in n and not base.startswith('._') and base.lower().endswith(SOURCE_EXT):
                        files[base] = z.read(n)
            continue
        path = os.path.join(ROOT, *src.split('/'))
        paths = [os.path.join(path, n) for n in os.listdir(path)] if os.path.isdir(path) else [path]
        for p in paths:
            base = os.path.basename(p)
            if os.path.isfile(p) and not base.startswith('._') and base.lower().endswith(SOURCE_EXT):
                with open(p, 'rb') as f:
                    files[base] = f.read()
    return files


def adapt(fid, files):
    """Cambios minimos para compilar hoy. Devuelve (archivos, lista de cambios)."""
    texts = {n: b.decode('latin-1').replace('\r\n', '\n').replace('\r', '\n') for n, b in files.items()}
    changes = []

    def note(msg):
        if msg not in changes:
            changes.append(msg)

    for name in list(texts):
        t = texts[name]
        for old, new in (('<Bounce2.h>', '"Bounce.h"'), ('<Bounce.h>', '"Bounce.h"'), ('<MIDIOLD.h>', '"MIDI.h"'),
                         ('<MIDI.h>', '"MIDI.h"'), ('<Part.h>', '"Part.h"'), ('<Midi.h>', '"Midi.h"'),
                         ('<wiring.h>', '<Arduino.h>')):
            if old in t:
                t = t.replace(old, new)
                note('include %s cambiado por %s' % (old, new))
        if fid == 'sixServos' and 'MIDI_CREATE_DEFAULT_INSTANCE();' in t:
            t = t.replace('MIDI_CREATE_DEFAULT_INSTANCE();', '')
            note('quitado MIDI_CREATE_DEFAULT_INSTANCE(): la libreria 3.2 ya crea el objeto MIDI')
        if name == 'SynthData.h' and 'prog_uint8_t' in t:
            t = t.replace('#include <avr/pgmspace.h>', '#include <avr/pgmspace.h>\ntypedef uint8_t prog_uint8_t;')
            note('definido prog_uint8_t, que las versiones actuales de avr-libc ya no traen')
        texts[name] = t

    includes = ''.join(texts.values())
    if '"Bounce.h"' in includes:
        texts['Bounce.h'] = open(os.path.join(COMPAT, 'Bounce.h'), encoding='utf-8').read()
        note('libreria Bounce sustituida por app/compat/Bounce.h')
    if '"Midi.h"' in includes:
        texts['Midi.h'] = open(os.path.join(COMPAT, 'Midi.h'), encoding='utf-8').read()
        note('libreria Midi (Twillman) sustituida por app/compat/Midi.h')
    return {n: t.encode('latin-1', 'replace') for n, t in texts.items()}, changes


def build(fid, cli, keep_log=False):
    name, order, main, sources, warning = FIRMWARES[fid]
    files, changes = adapt(fid, gather(sources))
    sketch_name = re.sub(r'\W', '_', os.path.splitext(main)[0])
    with tempfile.TemporaryDirectory() as tmp:
        sketch = os.path.join(tmp, sketch_name)
        os.makedirs(sketch)
        for n, data in files.items():
            target = sketch_name + '.ino' if n == main else n
            with open(os.path.join(sketch, target), 'wb') as f:
                f.write(data)
        out = os.path.join(tmp, 'out')
        p = subprocess.run([cli, 'compile', '--fqbn', 'arduino:avr:uno', '--output-dir', out, sketch],
                           capture_output=True, text=True, errors='replace', timeout=600)
        log = p.stdout + p.stderr
        if p.returncode:
            return False, log
        folder = os.path.join(OUT, fid)
        os.makedirs(folder, exist_ok=True)
        shutil.copyfile(os.path.join(out, sketch_name + '.ino.hex'), os.path.join(folder, 'firmware.hex'))
    flash = re.search(r'(?:uses|usa) (\d+) bytes', log)
    ram = re.search(r'(?:Global variables use|Las variables Globales usan) (\d+) bytes', log, re.I)
    info = {'name': name, 'order': order, 'engine': fid, 'warning': warning, 'changes': changes,
            'flash': int(flash.group(1)) if flash else None, 'ram': int(ram.group(1)) if ram else None}
    with open(os.path.join(folder, 'info.json'), 'w', encoding='utf-8') as f:
        json.dump(info, f, ensure_ascii=False, indent=2)
    return True, log


def main():
    cli = find_cli()
    if not cli:
        sys.exit('No encuentro arduino-cli. Instala Arduino IDE 2 o define ARDUINO_CLI.')
    wanted = sys.argv[1:] or list(FIRMWARES)
    failed = []
    for fid in wanted:
        ok, log = build(fid, cli)
        print('%-10s %s' % (fid, 'compilado' if ok else 'FALLA'), flush=True)
        if not ok:
            failed.append(fid)
            print('\n'.join([l for l in log.split('\n') if 'error' in l.lower()][:12]) or log[-1500:])
        else:
            for line in log.split('\n'):
                if 'bytes' in line:
                    print('    ' + line.strip()[:110])
    if failed:
        sys.exit('Fallan: ' + ', '.join(failed))


if __name__ == '__main__':
    main()
