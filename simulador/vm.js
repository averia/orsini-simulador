/* ============ Núcleo de la máquina virtual (sin DOM) ============ */
const idiv = (a, b) => Math.trunc(a / b);
const U8 = v => v & 255;
/* resto como en AVR: si el divisor es 0 devuelve el dividendo */
const amod = (a, b) => b === 0 ? a : a % b;
const amap = (x, a, b, c, d) => idiv((Math.trunc(x) - a) * (d - c), b - a) + c;

class Board {
  constructor(opts = {}) {
    this.pots = [512, 512, 512, 512, 512, 512];
    this.pins = new Array(54).fill(0);          // salidas digitales
    this.held = {};                             // pulsadores: pin -> true si está apretado (LOW)
    this.clockPin = 0;                          // jack en el pin 8
    this.ms = 0;
    this.out = opts.out || (() => {});          // bytes por MIDI OUT
    this.log = opts.log || (() => {});
    this.eeprom = opts.eeprom || new Array(8).fill(255);
    this.rng = opts.rng || Math.random;
    this.servos = {};                           // id -> ángulo o pulso
    this.cv = null;                             // {code, note, gate}
  }
  analogRead(n) { return n < 6 ? this.pots[n] : 300 + Math.floor(this.rng() * 400); } // A6/A7 al aire
  digitalRead(p) { if (p === 8) return this.clockPin; return this.held[p] ? 0 : 1; }
  digitalWrite(p, v) { this.pins[p] = v ? 1 : 0; }
  random(a, b) {
    if (b === undefined) { b = a; a = 0; }
    if (a >= b) return a;
    return a + Math.floor(this.rng() * (b - a));
  }
  send(...bytes) { this.out(bytes.map(U8)); }
}

/* Librería Bounce */
class Bounce {
  constructor(hw, pin, interval) { this.hw = hw; this.pin = pin; this.interval = interval; this.state = hw.digitalRead(pin); this.raw = this.state; this.since = 0; }
  update() {
    const r = this.hw.digitalRead(this.pin);
    if (r !== this.raw) { this.raw = r; this.since = this.hw.ms; }
    if (r !== this.state && this.hw.ms - this.since >= this.interval) { this.state = r; return true; }
    return false;
  }
  read() { return this.state; }
}

/* Parser de la librería MIDI (running status incluido) */
class MidiParser {
  constructor(handler) { this.handler = handler; this.status = 0; this.data = []; }
  feed(b) {
    if (b >= 0xF8) { this.handler({ type: 'rt', byte: b }); return; }
    if (b & 0x80) { this.status = b < 0xF0 ? b : 0; this.data = []; return; }
    if (!this.status) return;
    this.data.push(b);
    const hi = this.status & 0xF0, need = (hi === 0xC0 || hi === 0xD0) ? 1 : 2;
    if (this.data.length < need) return;
    const ch = (this.status & 15) + 1, [d1, d2] = this.data; this.data = [];
    const type = { 0x80: 'off', 0x90: 'on', 0xB0: 'cc', 0xE0: 'bend' }[hi];
    if (type) this.handler({ type, ch, d1, d2 });
  }
}

class Firmware {
  constructor(hw) { this.hw = hw; this.parser = new MidiParser(m => this.onMidi(m)); this.thru = false; }
  midiIn(bytes) { if (this.thru) this.hw.out(bytes.slice()); for (const b of bytes) this.parser.feed(b); }
  onMidi() {}
  *run() { for (;;) yield 1; }
  state() { return []; }
  /* envíos de la librería MIDI 3.x */
  sendNote(on, pitch, vel, ch) { if (ch < 1 || ch > 16) return; this.hw.send((on ? 0x90 : 0x80) | (ch - 1), pitch & 127, vel & 127); }
  sendCC(cc, val, ch) { this.hw.send(0xB0 | (ch - 1), cc & 127, val & 127); }
}

/* Ejecutor: avanza el tiempo virtual */
class Machine {
  constructor(fwClass, hw, arg) { this.hw = hw; this.fw = new fwClass(hw, arg); this.gen = this.fw.run(); this.wake = hw.ms; }
  advance(to) {
    let guard = 0;
    while (this.wake <= to && guard++ < 20000) {
      this.hw.ms = Math.floor(this.wake);
      const r = this.gen.next();
      if (r.done) { this.wake = Infinity; break; }
      this.wake += Math.max(1, r.value || 0);
    }
    if (guard >= 20000) this.wake = to + 1;
    this.hw.ms = Math.floor(to);
  }
}

/* ============ Secuenciador aleatorio (5 versiones) ============ */
const SCALE_NAMES = ['cromática', 'tonos enteros', 'blues', 'javanesa', 'menor', 'menor armónica', 'árabe', 'mayor armónica', 'persa', 'oriental', 'judía', 'gitana', 'dórica', 'etíope'];
const RHYTHM_NAMES = ['4/4', 'divisiones', 'samba', '3/4', 'cubano', 'bossa nova'];

class RandomSeq extends Firmware {
  constructor(hw, cfg) { super(hw); this.cfg = cfg; this.NOTE_ON = new Array(16).fill(0); this.NOTE_OFF = new Array(16).fill(0); this.SEQ = [new Uint8Array(128), new Uint8Array(128), new Uint8Array(128)]; this.prevMillis = 0; this.step = 0; this.TEMPO = 60; this.MODE = 0; this.ODDSC = 0; this.playsteps = 16; }
  quantize(scale, note, octave) { const i = scale * 12 + note; return U8(octave * 12 + (DATA.rndModes[i] || 0)); }
  playNote(cmd, pitch, vel, dur) {
    for (let i = 0; i < 16; i++) if (this.NOTE_ON[i] === 0) { this.NOTE_ON[i] = pitch; this.NOTE_OFF[i] = this.hw.ms + dur; break; }
    this.hw.send(cmd, pitch, vel);
  }
  noteKill() {
    for (let i = 0; i < 16; i++) if (this.NOTE_ON[i] > 0 && this.NOTE_OFF[i] < this.hw.ms) { this.hw.send(0x90, this.NOTE_ON[i], 0); this.NOTE_ON[i] = 0; }
  }
  *run() {
    const hw = this.hw, c = this.cfg, A = n => hw.analogRead(n);
    const S = this.SEQ;
    let FILL = true, DENSITY = 100, LONG_SHORT = 0, BASE_time = 0;
    const ODDS = DATA.odds;
    for (;;) {
      let playsteps = 16, MODESchange = 0;
      if (FILL) {
        this.MODE = hw.random(14); this.ODDSC = hw.random(6);
        DENSITY = hw.random(190) + 10;
        LONG_SHORT = hw.random(16); BASE_time = hw.random(16);
        for (let s = 0; s < 128; s++) {
          const note = hw.random(7), oct = c.solenoid ? hw.random(2) + 1 : hw.random(5) + 3;
          const odd = ODDS[this.ODDSC][s] || 0;
          if (hw.random(DENSITY) < odd) { S[0][s] = note; S[1][s] = oct; S[2][s] = hw.random(odd + 27); }
        }
        FILL = false;
        continue;
      }
      let looped = false;
      for (let s = 0; s < playsteps && s < 128; s++) {
        looped = true; this.step = s;
        const TEMPO = this.TEMPO = amap(A(0), 0, 1024, c.minTempo, 0);
        let notelength = 0;
        if (c.kind === 'oct') notelength = hw.random(amap(A(c.lenPot), 0, 1024, 1, 10)) * TEMPO;
        this.MODE = amap(A(c.kind === 'oct' ? c.modePot : 2), 0, 1024, 0, 14);
        if (c.kind === 'player') MODESchange = U8(amap(A(1), 0, 1024, 0, 128));
        this.playsteps = playsteps = U8(idiv(A(c.kind === 'oct' ? c.loopPot : 3), 128) * 8);
        let vel = S[2][s];
        if (vel > 0) {
          const [pa, pb] = c.kind === 'oct' ? c.velPots : [4, 5];
          const mn = U8(amap(A(pa), 0, 1024, 1, 127)), mx = U8(amap(A(pb), 0, 1024, mn, 127));
          if (vel <= mn) vel = mn;
          if (vel >= mx) vel = mx;
        }
        let pitch;
        if (c.kind === 'oct') {
          const range = U8(amap(A(1), 0, 1024, 0, 7)), center = U8(amap(A(2), 0, 1024, 0, 7));
          let octave = center + hw.random(range);
          const top = c.solenoid ? 3 : 8; if (octave > top) octave = top;
          pitch = this.quantize(this.MODE, S[0][s], octave);
        } else {
          notelength = amod(s, LONG_SHORT) === 0 ? hw.random(8) * TEMPO : TEMPO * BASE_time;
          pitch = this.quantize(this.MODE, S[0][s], S[1][s]);
        }
        this.playNote(0x90, pitch, vel, notelength);
        const beat = s % 4 === 0 ? 1 : 0;
        if (c.kind === 'player') { hw.digitalWrite(9, beat); }
        else { hw.digitalWrite(7, beat); hw.digitalWrite(3, beat); }
        this.noteKill();
        if (!c.midiClock) { yield TEMPO; continue; }
        /* waitForAllTicks: reloj MIDI durante la espera */
        let tickPrev = 0;
        for (;;) {
          const now = hw.ms;
          if (now - tickPrev > idiv(TEMPO, 12)) { hw.send(0xF8); tickPrev = now; }
          if (now - this.prevMillis > TEMPO) break;
          yield 1;
        }
        this.prevMillis = hw.ms;
      }
      if (c.kind === 'player') {
        for (let i = 0; i < MODESchange; i++) {
          const ch = hw.random(128);
          if (hw.random(DENSITY) < (ODDS[this.ODDSC][ch] || 0) && S[2][ch] > 0) S[0][ch] = S[0][ch] + (hw.random(3) - 1);
        }
      }
      if (!looped) { this.playsteps = U8(idiv(A(c.kind === 'oct' ? c.loopPot : 3), 128) * 8); yield 1; }
    }
  }
  state() { return [['Escala', SCALE_NAMES[this.MODE] || this.MODE], ['Ritmo', RHYTHM_NAMES[this.ODDSC]], ['Paso', this.step + ' / ' + this.playsteps], ['Espera por paso', this.TEMPO + ' ms']]; }
}

/* ============ ORSINI ARPEGIO (3 versiones + la de la carpeta) ============ */
class ArpMode {
  constructor(hw, variant) {
    this.hw = hw; this.v = variant;
    this.clockDivider = 12; this.TYPE = 0; this.args = new Array(12).fill(0);
    this.loopSize = 16; this.offset = 0;
    const src = DATA.arpScales;                 // las 14 escalas de Mode.cpp
    this.sizes = src.map(s => s.length);
    this.modes = [];
    for (let m = 0; m < 14; m++) this.modes.push(new Array(12).fill(0));
    if (variant === 'modes') {
      const order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13];  // memcpy de 9 bytes; "oriental" se salta
      order.forEach((from, to) => { for (let i = 0; i < 9; i++) this.modes[to][i] = src[from][i] || 0; });
    } else {                                     // javanesa queda pisada por menor: el resto se desplaza
      const order = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
      order.forEach((from, to) => { for (let i = 0; i < 12; i++) this.modes[to][i] = src[from][i] || 0; });
    }
    this.mapArp = [[2, 9], [0, 4], [0, 127], [1, 15], [0, 15], [1, 16], [2, 9], [0, 4], [0, 127], [1, 15], [0, 15], [1, 16]];
    this.mapWalk = [[0, 5], [0, 4], [0, 127], [1, 15], [10, 205], [1, 16], [2, 9], [0, 4], [0, 127], [1, 15], [1, 15], [1, 15]];
    this.walkOdds = [[95,5,5,5,95,5,5,5], [95,5,95,5,95,5,95,5], [90,20,20,90,20,20,90,20,20], [95,5,95,95,5,95,95,5,95], [95,5,95,5,95,5,95,5], [95,5,95,5,5,95,5,95,5]];
  }
  update(which, arg = which) {
    const hw = this.hw, table = this.TYPE === 1 ? this.mapWalk : this.mapArp;
    if (this.TYPE > 1 || arg > 11) return;
    const val = amap(hw.analogRead(which), 0, 1023, table[arg][0], table[arg][1]);
    if (which !== 5) { this.args[arg] = val; return; }
    if (this.TYPE === 0) {
      this.clockDivider = U8(amap(hw.analogRead(5), 0, 1023, 1, 16) * 3);
      if (this.v === 'modes') this.args[arg] = val;
    } else {
      this.args[arg] = val;
      const divRand = U8(hw.random(this.args[11], 32) * 3);
      this.clockDivider = this.args[10] < 7 ? divRand : U8(this.args[5]);
    }
  }
  sc(scale, i, size) { const row = this.modes[scale]; const k = amod(i, size); return row && k >= 0 && k < 12 ? row[k] : 0; }
  newSequence(notes, vels, durs, scale) {
    if (this.TYPE === 0) {
      const size = this.sizes[scale] || 0, dir = U8(this.args[1]);
      this.loopSize = U8(this.args[3]); this.offset = U8(this.args[4]);
      const n = this.loopSize, o = this.offset;
      if (dir === 0) for (let i = 0; i < 16; i++) notes[i] = this.sc(scale, o + amod(i, n), size);
      else if (dir === 1) for (let i = 0; i < 16; i++) notes[i] = this.sc(scale, amod(o + (15 - i), n), size);
      else if (dir === 2) {
        for (let i = 0; i < n && i < 16; i++) notes[i] = this.sc(scale, amod(o + i, n), size);
        for (let i = n; i < 15; i++) notes[i] = this.sc(scale, o + amod(-i, n), size);
      } else if (dir === 3) for (let i = 0; i < 16; i++) notes[i] = this.sc(scale, o + this.hw.random(15 - o), size);
      this.velocities(vels, U8(this.args[2]));
    } else if (this.TYPE === 1) {
      const dir = U8(this.args[1]), size = U8(this.args[3]), density = U8(this.args[4]), hw = this.hw;
      const odds = i => (this.walkOdds[dir] || [])[i] || 0;
      this.loopSize = size;
      for (let s = 0; s < size && s < 16; s++) {
        hw.random(7); hw.random(5);
        if (hw.random(density) < odds(s % 9)) notes[s] = hw.random(odds(s) + 27);
      }
      for (let i = 0; i < size; i++) {
        const c = hw.random(16);
        if (hw.random(density) < odds(c) && vels[c] > 0) notes[c] = notes[c] + (hw.random(3) - 1);
      }
      this.walkVelocities(vels, U8(this.args[2]));
      durs.fill(U8(this.args[2]));
    }
  }
  velocities(s, vel) {
    const n = this.loopSize, c = U8(amap(vel, 0, 127, 0, 4)), hw = this.hw;
    const per = v => n === 0 ? -1 : idiv(v, n);   // dividir por 0 en AVR deja 0xFFFF
    if (c === 0) { const v = U8(amap(vel, 0, 31, 0, 127)); for (let i = 0; i < 15; i++) s[i] = (15 - amod(i, n)) * per(v); }
    else if (c === 1) { const v = U8(amap(vel, 31, 63, 0, 127)); for (let i = 0; i < 15; i++) s[i] = hw.random(10, v); }
    else if (c === 2) { const v = U8(amap(vel, 63, 96, 0, 127)); for (let i = 0; i < 15; i++) s[i] = amod(i, n) * per(v); }
    else if (c === 3) { const v = U8(amap(vel, 96, 127, 0, 127)); for (let i = 0; i < 15; i++) s[i] = v; }
  }
  walkVelocities(s, vel) {
    const n = this.loopSize, c = U8(amap(vel, 0, 127, 0, 3));
    for (let i = 0; i < 16; i++) {
      if (c === 0) s[i] = amap(amod(this.offset + i, n), 0, 16, vel, 0);
      else if (c === 1) s[i] = this.hw.random(0, 127);
      else if (c === 2) s[i] = amap(amod(this.offset + i, n), 0, 16, 0, vel);
      else if (c === 3) s[i] = vel;
    }
  }
}

class ArpPart {
  constructor(hw, variant, chan) {
    this.mode = new ArpMode(hw, variant);
    this.notes = new Uint8Array(16).fill(1); this.vels = new Uint8Array(16).fill(variant === 'modes' ? 127 : 12); this.durs = new Uint8Array(16).fill(200);
    this.step = 0; this.channel = chan; this.modeSel = 0; this.scale = 0; this.octave = 3;
  }
}

class Arpeggio extends Firmware {
  constructor(hw, cfg) {
    super(hw); this.v = cfg.variant; this.thru = true;
    this.parts = [new ArpPart(hw, this.v, 1), new ArpPart(hw, this.v, 2)];
    this.sel = 0; this.shift = 0; this.counter = 0; this.tickSent = false;
    this.NOTE_ON = new Array(16).fill(0); this.NOTE_CH = new Array(16).fill(0); this.NOTE_OFF = new Array(16).fill(0);
    this.changed = new Array(6).fill(false);
    this.lastVal = [0, 2, 3, 4, 5, 6].map(n => hw.analogRead(n));
  }
  onMidi(m) {
    if (m.type !== 'rt') return;
    if (m.byte === 0xF8) this.clock();
    if (m.byte === 0xFA && this.v === 'modes') this.restart();
  }
  restart() { this.parts[0].step = 0; if (this.v !== 'modes') this.parts[1].step = 0; this.counter = 0; this.hw.send(0xFA); }
  clock() { this.counter++; this.playNotes(); this.noteKill(); this.clockLed(); }
  playPart(p, isFirst) {
    if (amod(this.counter, p.mode.clockDivider) !== 0) return;
    p.step = U8(p.step + 1);
    const s = p.step % 16;
    if (isFirst && this.v !== 'modes') this.sendCC(56, p.vels[s], 16);
    this.playNote(U8(p.octave * 12 + p.notes[s]), p.vels[s], p.durs[s], p.channel);
    if (s === 0) {
      p.mode.newSequence(p.notes, p.vels, p.durs, p.scale);
      if (isFirst && this.v !== 'modes') this.sendCC(56, 80, 16);  // memoria libre (valor fijo en el simulador)
    }
  }
  playNotes() {
    const [a, b] = this.parts;
    if (this.v === 'modes') { this.sendCC(58, this.shift, 16); this.playPart(a, false); this.playPart(a, true); return; }
    if (this.v === 'clockout') this.sendCC(67, b.octave, 16);
    this.playPart(b, false); this.playPart(a, true);
  }
  playNote(pitch, vel, dur, ch) {
    for (let i = 0; i < 16; i++) if (this.NOTE_ON[i] === 0) {
      this.NOTE_ON[i] = pitch; this.NOTE_OFF[i] = this.hw.ms + dur; this.NOTE_CH[i] = ch;
      this.sendNote(true, pitch, vel, ch); return;
    }
  }
  noteKill() { for (let i = 0; i < 16; i++) if (this.NOTE_ON[i] > 0 && this.NOTE_OFF[i] < this.hw.ms) { this.sendNote(false, this.NOTE_ON[i], 0, this.NOTE_CH[i]); this.NOTE_ON[i] = 0; } }
  clockLed() {
    let div = 6;
    if (this.v === 'clockout') div = this.parts[this.sel].mode.clockDivider;
    if (this.v === 'modes') { div = this.parts[0].mode.clockDivider; this.hw.digitalWrite(7, this.parts[0].modeSel !== 0); }
    if (amod(this.counter, div) === 0) this.hw.digitalWrite(7, 1);
    if (amod(this.counter + 2, div) === 0) this.hw.digitalWrite(7, 0);
  }
  resetAnalog() { for (let c = 0; c < 6; c++) { this.changed[c] = false; this.lastVal[c] = this.hw.analogRead(c); } }
  *run() {
    const hw = this.hw, B = p => new Bounce(hw, p, 5);
    const up = B(2), down = B(3), sUp = B(4), sDown = B(5), sh = B(6);
    const modes = this.v === 'modes';
    const external = this.v !== 'main';
    for (;;) {
      if (external) {
        if (!hw.digitalRead(8)) { if (!modes) hw.digitalWrite(7, 0); this.tickSent = false; }
        else if (!this.tickSent) { this.clock(); if (this.v !== 'pin8') hw.send(0xF8); if (!modes) hw.digitalWrite(7, 1); this.tickSent = true; }
      }
      if (modes) { if (sh.update()) { if (sh.read()) this.shift = 0; else { this.shift = 1; this.resetAnalog(); } } }
      else { sh.update(); if (sh.read()) this.shift = 0; else { this.shift = 1; this.resetAnalog(); } }
      const target = () => this.parts[modes ? 0 : this.sel];
      for (const [btn, dir] of [[up, 1], [down, -1]]) {
        if (btn.update() && !btn.read()) {
          const p = target();
          if (this.shift) { if (dir > 0 ? p.channel < 16 : true) p.channel = U8(p.channel + dir); }
          else if (modes) {
            if (dir > 0 ? p.modeSel < 2 : p.modeSel > 0) { p.modeSel += dir; p.mode.TYPE = p.modeSel; }
          }
        }
      }
      if (sUp.update() && !sUp.read()) {
        const p = target();
        if (this.shift) this.sel ^= 1;
        else if (p.scale < 14) p.scale++;
      }
      if (sDown.update() && !sDown.read()) {
        for (let c = 0; c < 6; c++) { this.changed[c] = false; this.lastVal[c] = hw.analogRead(c); }
        const p = target();
        if (this.shift) { if (this.v === 'clockout' || modes) this.restart(); else this.sel ^= 1; }
        else if (p.scale > 0) p.scale--;
      }
      for (let c = 0; c < 6; c++) { const v = hw.analogRead(c); if (this.lastVal[c] < v - 100 || this.lastVal[c] > v + 100) this.changed[c] = true; }
      const p = target();
      if (this.changed[0]) p.octave = U8(amap(hw.analogRead(0), 0, 1024, 2, 16));
      if (modes) {
        for (let c = 0; c < 6; c++) if (this.sel === 1 || this.changed[c]) p.mode.update(c, c + this.shift * 6);
      } else {
        for (let k = 1; k < 6; k++) {
          const n = this.sel === 0 ? k + this.shift * 5 : k;
          if (n < 6 && this.changed[n]) p.mode.update(n);
        }
      }
      yield 1;
    }
  }
  state() {
    const show = this.v === 'modes' ? [0] : [0, 1];
    const rows = [];
    if (this.v !== 'modes') rows.push(['Parte activa', this.sel + 1]);
    for (const i of show) {
      const p = this.parts[i], m = p.mode, t = this.v === 'modes' ? 'Parte' : 'Parte ' + (i + 1);
      rows.push([t, `canal ${p.channel} · octava ${p.octave} · escala ${p.scale} · divisor ${m.clockDivider} · paso ${p.step % 16}`]);
      if (this.v === 'modes') rows.push(['Modo', ['arpegio', 'random walk', 'sin definir'][p.modeSel]]);
    }
    rows.push(['Pulsos de reloj', this.counter]);
    return rows;
  }
}

/* ============ Caja de ritmos generativa (2 versiones) ============ */
class Drums extends Firmware {
  constructor(hw, cfg) {
    super(hw); this.cfg = cfg; this.thru = true;
    this.NOTE_ON = new Array(16).fill(0); this.NOTE_OFF = new Array(16).fill(0);
    this.counter = -1; this.pos = 0; this.division = cfg.internal ? 1 : 2; this.note = cfg.internal ? 0 : 1;
    this.sector = 0; this.x = 0; this.y = 0; this.hits = [0, 0, 0]; this.thr = [0, 0, 0]; this.interval = 1000; this.prev = 0;
  }
  onMidi(m) { if (m.type !== 'rt') return; if (m.byte === 0xF8) this.clock(); if (m.byte === 0xFA) { this.counter = 0; this.pos = 0; } }
  clock() {
    const d = 3 * this.division;
    if (amod(this.counter, d) === 0) { this.play(); this.pos++; }
    this.noteKill();
    if (amod(this.counter, d) === 0) this.hw.digitalWrite(7, 1);
    if (amod(this.counter + 2, d) === 0) this.hw.digitalWrite(7, 0);
    this.counter++;
  }
  noteKill() { for (let i = 0; i < 16; i++) if (this.NOTE_ON[i] > 0 && this.NOTE_OFF[i] < this.hw.ms) { this.sendNote(false, this.NOTE_ON[i], 0, 10); this.NOTE_ON[i] = 0; } }
  playNote(p) { for (let i = 0; i < 16; i++) if (this.NOTE_ON[i] === 0) { this.NOTE_ON[i] = p; this.NOTE_OFF[i] = this.hw.ms + 1000; this.sendNote(true, p, 127, 10); return; } }
  play() {
    const hw = this.hw, P = this.pos % 16, internal = this.cfg.internal;
    const thr = [0, 1, 2].map(i => internal ? 255 - amap(hw.analogRead(i), 0, 1023, 40, 200) : amap(hw.analogRead(i), 0, 1023, 0, 255));
    let X = amap(hw.analogRead(internal ? 4 : 3), 0, 1023, -100, 100), Y = amap(hw.analogRead(internal ? 5 : 4), 0, 1023, -100, 100);
    if (X < 0 && Y < 0) this.sector = 1;
    if (X < 0 && Y > 0) this.sector = 2;
    if (X >= 0 && Y >= 0) this.sector = 3;
    if (X >= 0 && Y <= 0) this.sector = 4;
    this.x = X / 100; this.y = Y / 100;
    X = Math.abs(X / 100); Y = Math.abs(Y / 100);
    const val = [0, 1, 2].map(inst => {
      const c = n => DATA.clusters[inst][n - 1][P], L = (a, b, t) => a * t + b * (1 - t);
      switch (this.sector) {
        case 1: return L(L(c(1), c(2), X), L(c(4), c(5), X), Y);
        case 2: return L(L(c(7), c(8), X), L(c(4), c(5), X), Y);
        case 3: return L(L(c(9), c(8), X), L(c(6), c(5), X), Y);
        case 4: return L(L(c(3), c(2), X), L(c(6), c(5), X), Y);
        default: return 0;
      }
    });
    this.thr = thr;
    val.forEach((v, i) => { this.hits[i] = v > thr[i] ? 1 : 0; if (this.hits[i]) this.playNote(35 + i + this.note); });
  }
  *run() {
    const hw = this.hw, B = p => new Bounce(hw, p, 5);
    const dd = B(2), du = B(3), nd = B(5), nu = B(4);
    for (;;) {
      if (du.update() && du.read()) this.division = (this.division + 2) % 16;
      if (dd.update() && dd.read()) { if (this.division > 2) this.division -= 2; }
      if (nu.update() && nu.read()) this.note = (this.note + 3) % 64;
      if (nd.update() && nd.read()) { if (this.note >= 3) this.note -= 3; }
      if (this.cfg.internal) {
        this.interval = 510 - amap(hw.analogRead(3), 0, 1023, 10, 500);
        if (hw.ms - this.prev > this.interval) { this.prev = hw.ms; this.clock(); }
      }
      yield 1;
    }
  }
  state() {
    const r = [['Notas MIDI', `${35 + this.note} · ${36 + this.note} · ${37 + this.note} (canal 10)`], ['Divisor', this.division + ' (un paso cada ' + 3 * this.division + ' pulsos)'], ['Paso', this.pos ? ((this.pos - 1) % 16) + 1 : 0], ['Mapa', `sector ${this.sector} · X ${this.x.toFixed(2)} · Y ${this.y.toFixed(2)}`], ['Bombo / caja / hat', this.hits.map(h => h ? '●' : '○').join(' ')]];
    if (this.cfg.internal) r.push(['Intervalo del reloj', this.interval + ' ms']);
    return r;
  }
}

/* ============ Receptores MIDI: servos y solenoides ============ */
class Receiver extends Firmware {
  constructor(hw, channel) { super(hw); this.channel = channel; this.last = '—'; this.thru = true; }
  onMidi(m) {
    if ((m.type !== 'on' && m.type !== 'off') || m.ch !== this.channel) return;
    const on = m.type === 'on' && m.d2 > 0;
    this.last = (on ? 'Note On ' : 'Note Off ') + m.d1;
    if (on) this.noteOn(m.d1, m.d2); else this.noteOff(m.d1);
  }
  state() { return [['Escucha el canal', this.channel], ['Última nota', this.last]]; }
}
class SixServos extends Receiver {
  constructor(hw) { super(hw, 10); this.angle = [90, 90, 90, 90, 90, 90]; }
  noteOn(p) { this.hw.digitalWrite(7, 1); if (p >= 35 && p <= 37) { this.angle[p - 35] = 119; this.angle[p - 32] = 119; } }
  noteOff(p) { this.hw.digitalWrite(7, 0); if (p >= 35 && p <= 40) this.angle[p - 35] = 76; }
}
class Solenoids extends Receiver {
  constructor(hw) { super(hw, 10); this.undef = ''; }
  set(p, v) {
    if (p < 35 || p > 46) return;
    const idx = p - 33;                       // pins[2] … pins[13] de un array de 12
    if (idx > 11) { this.undef = `nota ${p}: pins[${idx}] se sale del array`; return; }
    this.hw.digitalWrite(idx + 2, v);
  }
  noteOn(p) { this.set(p, 1); }
  noteOff(p) { this.set(p, 0); }
  state() { return super.state().concat(this.undef ? [['Aviso', this.undef]] : []); }
}
class PcaServo extends Receiver {
  constructor(hw) { super(hw, 1); this.pulse = 151; }
  noteOn(p) { if (p >= 35 && p <= 46) for (let l = 150; l < 500; l += 100) this.pulse = l; }
  noteOff(p) { if (p >= 35 && p <= 46) { this.hw.digitalWrite(7, 0); for (let l = 500; l > 150; l--) this.pulse = l; } }
  state() { return super.state().concat([['Servo 0 del PCA9685', this.pulse + ' / 4096']]); }
}

/* ============ MidiVox 1 V/oct ============ */
class VPerOct extends Firmware {
  constructor(hw) { super(hw); this.buf = [255, 255, 255, 255, 255]; this.noteVal = 0; this.code = 0; this.gate = 0; hw.digitalWrite(4, 1); }
  onMidi(m) {
    if ((m.type !== 'on' && m.type !== 'off') || m.ch !== 1) return;
    if (m.type === 'on' && m.d2 && m.d1) this.insert(m.d1);
    else if (m.type === 'off' || !m.d2) this.remove(m.d1);
  }
  insert(n) { for (let i = 4; i > 0; i--) this.buf[i] = this.buf[i - 1]; this.buf[0] = n; this.play(); }
  remove(n) {
    let pos = this.buf.indexOf(n); if (pos < 0) return;
    for (let i = pos; i < 4; i++) this.buf[i] = this.buf[i + 1];
    this.buf[4] = 255; this.play();
  }
  play() {
    const hw = this.hw, on = this.buf[0] !== 255;
    hw.digitalWrite(7, on); hw.digitalWrite(5, on); hw.digitalWrite(4, !on); this.gate = on ? 1 : 0;
    if (on) this.noteVal = this.buf[0];
    this.noteVal = (this.noteVal - 33) & 0xFFFF;   // al soltar se vuelve a restar 33 (así está en el código)
    this.code = ((this.noteVal * 58) & 0xFFFF) & 0x0FFF;
    hw.cv = { code: this.code, gate: this.gate };
  }
  *run() { for (;;) { if (!this.hw.digitalRead(6)) { this.buf.fill(255); this.noteVal = 0; this.code = 0; this.gate = 0; this.hw.cv = { code: 0, gate: 0 }; } yield 5; } }
  state() { return [['Notas en memoria', this.buf.filter(n => n !== 255).join(', ') || 'ninguna'], ['Código del DAC', this.code], ['Gate (pin 5)', this.gate ? 'ALTO' : 'bajo'], ['S-Trigger (pin 4)', this.gate ? 'bajo' : 'ALTO']]; }
}

/* ============ MidiVox Orsini: sintetizador de tabla de ondas ============ */
const WAVE_NAMES = ['seno', 'triángulo', 'sierra', 'cuadrada', 'escalera exp.', 'dura'];
const s16 = v => (v << 16) >> 16;
const fpmul = (x, y) => s16(Math.imul(x, y) >> 8);
const fl2fp = v => s16(Math.trunc(v * 256));

class SynthEngine {
  constructor() {
    this.running = false; this.pos = 0; this.speed = 0; this.shape = 0; this.len = 0; this.note = 0; this.bend = -12;
    this.fcut = 256; this.fres = 0; this.fmix = 0; this.width = 1; this.height = 0; this.fspeed = 0; this.delay = 0; this.gain = 0; this.freqParam = 0;
    this.setNote(0); this.setShape(0.9);
  }
  setFrequency(f) { if (!f) { this.freqParam = 0; this.running = false; } else { this.running = true; this.freqParam = f; this.speed = (f * this.len) / 15625; } }
  setNote(n) { this.note = n; this.setFrequency(261.6255653006 * Math.pow(2, (n + this.bend) / 12)); }
  setBend(b) { this.bend = b; if (this.freqParam) this.setFrequency(261.6255653006 * Math.pow(2, (this.note + b) / 12)); }
  loopPoints() { this.len = Math.trunc(256 * this.width); this.setFrequency(this.freqParam); }
  setShape(s) { const n = Math.max(0, Math.min(5, Math.trunc(s * 6 - 0.01))); if (n === this.shape) return; this.shape = n; this.loopPoints(); this.pos = 0; }
  setWidth(w) { this.width = w; this.loopPoints(); }
  setCut(c) { this.fcut = fl2fp(c * c); }
  setMix(m) { this.fmix = fl2fp(m); }
  setOutput(o) { this.gain = fl2fp(o); }
  setRes(r) { const t = 1 - r; this.fres = fl2fp(1 - t * t * t); }
  sample() {                                    // ISR de 15625 Hz; devuelve el código de 12 bits del DAC
    if (!this.running) return 2048;
    this.pos += this.speed;
    let idx = Math.trunc(this.pos);
    if (idx >= this.len) { this.pos -= this.len; idx -= this.len; }
    const raw = DATA.waves[this.shape][idx & 255];
    let osc = s16((raw - 0x80) << 4);
    const lpin = fpmul(osc, s16(256 - this.fmix)), hpin = s16(-fpmul(osc, this.fmix));
    const dif = s16(lpin - this.height);
    this.fspeed = fpmul(this.fspeed, this.fres);
    this.fspeed = s16(this.fspeed + fpmul(dif, this.fcut));
    this.height = s16(this.height + this.fspeed);
    this.height = s16(this.height + this.delay - hpin);
    osc = this.height;
    if (this.height > 2048) this.height = 2048; else if (this.height < -2048) this.height = -2048;
    this.delay = hpin;
    osc = s16(fpmul(osc, this.gain) << 2);
    return ((osc + 0x8000) & 0xFFFF) >> 4;
  }
}

class MidiVoxSynth extends Firmware {
  constructor(hw) {
    super(hw);
    this.e = new SynthEngine();
    const e = this.e;
    const fns = [v => e.setShape(v), v => e.setWidth(v), v => e.setMix(v), v => e.setCut(v), v => e.setRes(v), v => e.setOutput(v)];
    this.P = [0, 1, 0, 1, 0, 0].map((cur, i) => ({ update: fns[i], current: cur, env: 0, status: 0, target: 0, speed: 0 }));
    this.P.forEach(p => p.update(p.current));
    this.setParam(5, 0, true);
    this.presets = [47, 93, 0, 0, 34, 71, 7, 12, 64];
    this.filterVal = 0; this.attack = 0; this.release = 0; this.buf = [255, 255, 255, 255, 255]; this.noteOut = 255; this.lastKeys = 255;
    this.wf = 0; this.ft = 0;
    for (let i = 0; i < 8; i++) this.fill(i, hw.eeprom[i] === 255 ? this.presets[i] : hw.eeprom[i]);
  }
  setParam(which, value, reset) { const p = this.P[which]; p.current = value; if (p.status === 0 || reset) { p.status = 1; p.env = 0; } }
  setEnvelope(which, target, time) {
    const p = this.P[which];
    if (time < 0.001) { p.env = target; p.status = 1; return; }
    p.target = target;
    if (target < p.env) { p.speed = (p.env - target) / time / 200; p.status = 3; }
    else { p.speed = (target - p.env) / time / 200; p.status = 2; }
  }
  processEnvelopes() {
    for (const p of this.P) {
      if (!p.status) continue;
      p.update(Math.max(0, Math.min(1, p.current + p.env)));
      if (p.status === 2) { p.env += p.speed; if (p.env > p.target) { p.env = p.target; p.status = 1; } }
      else if (p.status === 3) { p.env -= p.speed; if (p.env < p.target) { p.env = p.target; p.status = 1; } }
    }
  }
  trigger() {
    const k = this.noteOut;
    if (this.lastKeys === k) return;
    this.lastKeys = k;
    if (k < 84) { this.e.setNote(k - 48); if (this.filterVal > 0) this.setEnvelope(3, 1, this.filterVal); this.setEnvelope(5, 1, this.attack); }
    else { if (this.filterVal > 0) this.setEnvelope(3, 0, this.filterVal); this.setEnvelope(5, 0, this.release); }
  }
  fill(cc, v) {
    if (cc > 8) return;
    this.presets[cc] = v;
    if (cc === 0) this.setParam(0, v / 127);
    else if (cc === 1) this.setParam(4, v / 127);
    else if (cc === 2) this.setParam(3, (v + 10) / 137);
    else if (cc === 3) this.setParam(2, v / 127);
    else if (cc === 4) this.filterVal = v / 137;
    else if (cc === 5) this.setParam(1, (v + 8) / 135);
    else if (cc === 6) this.attack = v / 48;
    else if (cc === 7) this.release = v / 32;
  }
  onMidi(m) {
    if (m.type === 'rt' || m.ch !== 1) return;
    if (m.type === 'cc') this.fill(m.d1, m.d2);
    else if (m.type === 'bend') this.e.setBend(amap(m.d1 | (m.d2 << 7), 0, 127, 0, 128) / 690 - 23.95);
    else {
      const n = m.d1;
      if (m.type === 'off' || !m.d2) this.remove(n); else if (n < 84) this.insert(n);
      this.noteOut = this.buf[0];
      this.hw.digitalWrite(7, this.noteOut !== 255);
    }
  }
  insert(n) { this.remove(n); this.buf.pop(); this.buf.unshift(n); }
  remove(n) { const i = this.buf.indexOf(n); if (i >= 0) { this.buf.splice(i, 1); this.buf.push(255); } }
  *run() {
    const hw = this.hw, B = p => new Bounce(hw, p, 200);
    const w1 = B(2), w2 = B(3), f1 = B(4), f2 = B(5);
    const potCC = [1, 2, 4, 5, 6, 7];           // A0 … A5
    hw.digitalWrite(7, 1); yield 100; hw.digitalWrite(7, 0); yield 100; hw.digitalWrite(7, 1); yield 100; hw.digitalWrite(7, 0);
    let sub = 0;
    for (;;) {
      if (w1.update() && !w1.read()) this.wf = this.wf >= 5 ? 0 : this.wf + 1;
      if (w2.update() && !w2.read()) this.wf = this.wf <= 0 ? 5 : this.wf - 1;
      let v = idiv(this.wf * 127, 6); if (v !== this.presets[0]) this.fill(0, v);
      if (f1.update() && !f1.read()) this.ft = this.ft >= 10 ? 0 : this.ft + 1;
      if (f2.update() && !f2.read()) this.ft = this.ft <= 0 ? 10 : this.ft - 1;
      v = idiv(this.ft * 127, 10); if (v !== this.presets[3]) this.fill(3, v);
      potCC.forEach((cc, a) => { const x = amap(hw.analogRead(a), 0, 1024, 0, 127); if (x !== this.presets[cc]) this.fill(cc, x); });
      /* vuelta del loop(): se estima en 2 ms */
      this.processEnvelopes(); this.trigger();
      if (!hw.digitalRead(6)) {                 // saveAndReset()
        for (let i = 0; i < 8; i++) hw.eeprom[i] = this.presets[i];
        this.buf.fill(255); this.noteOut = 255;
        while (!hw.digitalRead(6)) yield 10;
        this.setEnvelope(5, 0, 0);
      }
      yield 2;
    }
  }
  state() { return [['Onda', WAVE_NAMES[this.e.shape]], ['Mezcla del filtro', this.ft + ' / 10'], ['Corte / resonancia', this.presets[2] + ' / ' + this.presets[1]], ['Env. filtro / loop', this.presets[4] + ' / ' + this.presets[5]], ['Ataque / release', this.attack.toFixed(2) + ' s / ' + this.release.toFixed(2) + ' s'], ['Nota', this.noteOut === 255 ? '—' : this.noteOut]]; }
}

/* ============ Ejemplo bounce_change ============ */
class BounceChange extends Firmware {
  *run() { const b = new Bounce(this.hw, 2, 5); let led = 0; for (;;) { if (b.update() && b.read()) { led ^= 1; this.hw.digitalWrite(13, led); } yield 1; } }
  state() { return [['LED del pin 13', this.hw.pins[13] ? 'encendido' : 'apagado']]; }
}
