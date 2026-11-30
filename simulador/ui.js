/* ============ Catálogo de sketches ============ */
const NB = '—';
const rndBtns = {2: NB, 3: NB, 4: NB, 5: NB, 6: NB};
const arpKnobs = ['Octava', 'Modo de arpegio', 'Modo de velocidad', 'Tamaño del loop', 'Desplazamiento', 'Divisor de reloj'];
const arpBtns = {2: 'Modo + · SHIFT: canal +', 3: 'Modo − · SHIFT: canal −', 4: 'Escala + · SHIFT: otra parte', 5: 'Escala − · SHIFT: otra parte', 6: 'SHIFT'};
const arpFiles = d => [d];
const drumBtns = {2: 'Divisor −', 3: 'Divisor +', 4: 'Notas +3', 5: 'Notas −3', 6: NB};
const synthBtns = {2: 'Onda +', 3: 'Onda −', 4: 'Filtro +', 5: 'Filtro −', 6: 'Guardar y reiniciar'};

const FIRMWARES = [
  {id: 'arp', group: 'Arpegiador', name: 'ORSINI ARPEGIO (carpeta ORSINI_ARPEGGIO)', cls: Arpeggio, cfg: {variant: 'main'}, dir: 'ORSINI_ARPEGGIO/examples/ORSINI_ARPEGGIO', knobs: arpKnobs, btns: arpBtns, pots: [60, 140, 1000, 1000, 0, 700], clock: 'midi',
   desc: 'Dos partes de 16 pasos (canales 1 y 2) que se rehacen al acabar cada vuelta. Necesita reloj MIDI: arráncalo abajo.',
   notes: ['Un pot no hace nada hasta que lo mueves más de 100 puntos.', 'Los parámetros valen 0 hasta que mueves su pot, así que al principio suena una sola nota. Mueve «Modo de velocidad» y «Tamaño del loop».', 'Mientras SHIFT está apretado los pots no responden (el PDF lo marca como NOTSETYET).', 'Al rellenar MODES[], la escala javanesa queda pisada por la menor.']},
  {id: 'arpPin8', group: 'Arpegiador', name: 'Arpegio con reloj en el pin 8 (ORSINI_ARPEGGIO 3.zip)', cls: Arpeggio, cfg: {variant: 'pin8'}, dir: 'ORSINI_ARPEGGIO 3.zip', knobs: arpKnobs, btns: arpBtns, pots: [60, 140, 1000, 1000, 0, 700], clock: 'pin8',
   desc: 'Como el anterior, y además avanza con pulsos en el jack del pin 8.', notes: []},
  {id: 'arpOut', group: 'Arpegiador', name: 'Arpegio con salida de reloj MIDI (midiClockOut.zip)', cls: Arpeggio, cfg: {variant: 'clockout'}, dir: 'ORSINI_ARPEGGIO_midiClockOut.zip', knobs: arpKnobs, btns: {...arpBtns, 5: 'Escala − · SHIFT: reiniciar y Start'}, pots: [60, 140, 1000, 1000, 0, 700], clock: 'pin8',
   desc: 'Cada pulso del pin 8 se reenvía como reloj MIDI. SHIFT + Escala − reinicia la secuencia y envía Start.', notes: ['El LED parpadea según el divisor de la parte activa.']},
  {id: 'arpModes', group: 'Arpegiador', name: 'Arpegio con modos (ORSINI_ARPEGGIO_MODES.zip)', cls: Arpeggio, cfg: {variant: 'modes'}, dir: 'ORSINI_ARPEGGIO_MODES.zip', knobs: arpKnobs, btns: {...arpBtns, 2: 'Modo + · SHIFT: canal +', 4: 'Escala +', 5: 'Escala − · SHIFT: reiniciar y Start'}, pots: [60, 140, 1000, 1000, 400, 700], clock: 'midi',
   desc: 'Añade el modo random walk, que se elige con los pulsadores de modo. El LED encendido indica que no estás en arpegio.', notes: ['Los dos bloques de playNotes() usan la misma parte: cada pulso toca dos pasos y la parte 2 no suena.', 'El tercer modo está contado (n_modes = 2) pero no tiene código.']},

  {id: 'drumSync', group: 'Caja de ritmos', name: 'Caja de ritmos sincronizada por MIDI clock', cls: Drums, cfg: {internal: false}, dir: 'drummmachine_midi_clock_synced_orsini', knobs: ['Densidad bombo', 'Densidad caja', 'Densidad hat', 'Mapa X', 'Mapa Y', NB], btns: drumBtns, pots: [300, 400, 350, 600, 400, 512], clock: 'midi', drums: true,
   desc: 'Batería generativa derivada del secuenciador del Anushri (de Honza Hrubes): interpola entre 9 patrones según X e Y. Envía por el canal 10.', notes: ['El pot de densidad es un umbral: más alto, menos golpes.', 'Los pulsadores actúan al soltar.', 'Si el divisor da la vuelta a 0, deja de tocar.']},
  {id: 'drumServo', group: 'Caja de ritmos', name: 'Caja de ritmos para servos (reloj interno)', cls: Drums, cfg: {internal: true}, dir: 'drummmachine_servo_orsini', knobs: ['Densidad bombo', 'Densidad caja', 'Densidad hat', 'Tempo', 'Mapa X', 'Mapa Y'], btns: drumBtns, pots: [700, 600, 650, 600, 600, 400], drums: true, chain: 'six',
   desc: 'La misma batería con reloj propio y notas 35–37, las que esperan los servos. Conecta la salida a «midi_servos».', notes: ['Aquí el pot de densidad va al revés: más alto, más golpes.']},

  ...[
    {id: 'rnd', name: 'Piano aleatorio (ors_rnd_oct)', dir: 'ors_rnd_oct/ors_rnd_oct', file: 'ors_rnd_oct.ino', cfg: {kind: 'oct', minTempo: 200, lenPot: 1, modePot: 2, loopPot: 3, velPots: [4, 5]}, knobs: ['Tempo', 'Duración + rango de octava', 'Escala + octava central', 'Largo del loop', 'Velocidad mínima', 'Velocidad máxima'], notes: ['A1 y A2 hacen dos cosas a la vez cada uno.']},
    {id: 'rnd1', name: 'Piano aleatorio, copia (1)', dir: 'ors_rnd_oct/ors_rnd_oct', file: 'ors_rnd_oct(1).ino', cfg: {kind: 'oct', minTempo: 200, lenPot: 3, modePot: 4, loopPot: 5, velPots: [6, 7]}, knobs: ['Tempo', 'Rango de octava', 'Octava central', 'Duración de nota', 'Escala', 'Largo del loop'], notes: ['La velocidad se lee de A6 y A7, que no están cableados: salen valores al azar.']},
    {id: 'rndClk', name: 'Piano aleatorio con salida de reloj MIDI', dir: 'ors_rnd_oct_clock', cfg: {kind: 'oct', minTempo: 1000, lenPot: 3, modePot: 4, loopPot: 5, velPots: [6, 7], midiClock: true}, knobs: ['Tempo', 'Rango de octava', 'Octava central', 'Duración de nota', 'Escala', 'Largo del loop'], notes: ['Mientras espera cada paso envía reloj MIDI (0xF8), uno cada más de tempo/12 ms.', 'La velocidad se lee de A6 y A7, que no están cableados.']},
    {id: 'rndSol', name: 'Piano aleatorio para solenoides (1 octava)', dir: 'ors_rnd_clock_1oct_solenoids', cfg: {kind: 'oct', minTempo: 1000, lenPot: 3, modePot: 4, loopPot: 5, velPots: [6, 7], midiClock: true, solenoid: true}, knobs: ['Tempo', 'Rango de octava', 'Octava central', 'Duración de nota', 'Escala', 'Largo del loop'], notes: ['La octava se limita a 3.', 'Envía por el canal 1; midi_solenoide solo escucha el canal 10.']},
    {id: 'player', name: 'random_player_orsini (secuencia que muta)', dir: 'MidiVox-Orsini/random_player_orsini', cfg: {kind: 'player', minTempo: 200}, knobs: ['Tempo', 'Cambios por vuelta', 'Escala', 'Largo del loop', 'Velocidad mínima', 'Velocidad máxima'], notes: ['Usa los LEDs de los pines 9, 44 y 46 (de un Arduino Mega): en la Orsini no se enciende el LED DATA.']}
  ].map(f => ({...f, group: 'Secuenciadores aleatorios', cls: RandomSeq, btns: rndBtns, pots: [700, 500, 400, 300, 150, 850],
    desc: 'Genera 128 pasos con una escala y un patrón de probabilidad al azar y los repite. «Reiniciar» sortea otra secuencia.',
    notes: f.notes.concat(['Con el pot de largo del loop al mínimo hay 0 pasos y no suena nada.', 'Cuanto más alto el pot de tempo, más corta la espera.'])})),

  {id: 'synth', group: 'Sonido y CV', name: 'MidiVox Orsini: sintetizador', cls: MidiVoxSynth, cfg: {}, dir: 'orsini/software/MidiVox_Orsini', knobs: ['Resonancia', 'Corte del filtro', 'Envolvente de filtro', 'Loop de la onda', 'Ataque', 'Release'], btns: synthBtns, pots: [300, 800, 200, 1023, 40, 250], output: 'synth', notesIn: 1,
   desc: 'Sintetizador monofónico de tabla de ondas (basado en Arduino Piano Squealer) que suena por el DAC. Activa el sonido y toca el teclado.', notes: ['Notas 0–83 por el canal 1; CC 0–7 controlan el motor, pero un pot o un pulsador solo vuelve a mandar cuando su valor es distinto del último recibido.', 'Las posiciones 0 y 1 del selector de onda dan las dos el seno.']},
  {id: 'cv', group: 'Sonido y CV', name: 'MidiVox 1 V/oct v3: MIDI a CV', cls: VPerOct, cfg: {}, dir: 'MidiVox_1VpO_v3', knobs: [NB, NB, NB, NB, NB, NB], btns: {2: NB, 3: NB, 4: NB, 5: NB, 6: 'Reset'}, pots: [512, 512, 512, 512, 512, 512], output: 'cv', notesIn: 1,
   desc: 'Convierte notas MIDI del canal 1 en voltaje por el DAC, con gate en el pin 5 y S-trigger en el 4. El sonido es un oscilador de prueba que sigue el CV.', notes: ['Al soltar la última nota se vuelve a restar 33: el CV salta aunque el gate ya esté cerrado.', 'El voltaje mostrado supone el trimmer calibrado a 58 códigos por semitono.', 'El comentario del código pide quitar una resistencia de 909 Ω y usar los pines 4 y 5 como gate; en la placa Orsini esos pines son pulsadores.']},

  {id: 'sixServos', group: 'Mecánica', name: 'midi_servos: 6 servos', cls: class extends SixServos { constructor(hw) { super(hw); } }, cfg: {}, dir: 'midi_servos', knobs: [NB, NB, NB, NB, NB, NB], btns: rndBtns, pots: [512, 512, 512, 512, 512, 512], rig: 'six', notesIn: 10,
   desc: 'Mueve 6 servos con Note On / Note Off del canal 10 (de Luis González, Hadesbox).', notes: ['Note On 35–37 mueve dos servos a la vez (1+4, 2+5, 3+6).', 'Note Off 35–37 solo devuelve los servos 1–3; para bajar 4–6 hacen falta Note Off 38–40.']},
  {id: 'sol', group: 'Mecánica', name: 'midi_solenoide: solenoides', cls: class extends Solenoids { constructor(hw) { super(hw); } }, cfg: {}, dir: 'midi_solenoide', knobs: [NB, NB, NB, NB, NB, NB], btns: rndBtns, pots: [512, 512, 512, 512, 512, 512], rig: 'sol', notesIn: 10,
   desc: 'Cada nota de percusión del canal 10 activa un pin mientras dura la nota.', notes: ['La nota 35 va al pin 4, la 36 al 5… hasta la 44 en el pin 13.', 'Las notas 45 y 46 leen fuera del array pins[12]: su efecto es indefinido.', 'El pin 7 (LED) también es la salida de la nota 38. Los pines 4–6 son pulsadores en la placa Orsini.']},
  {id: 'pca', group: 'Mecánica', name: 'servo_midi / servo_midi_test: PCA9685', cls: class extends PcaServo { constructor(hw) { super(hw); } }, cfg: {}, dir: 'servo_midi', knobs: [NB, NB, NB, NB, NB, NB], btns: rndBtns, pots: [512, 512, 512, 512, 512, 512], rig: 'pca', notesIn: 1,
   desc: 'Controla un driver de servos Adafruit PCA9685 por I2C. Usa Serial1, así que es para una placa con dos puertos serie, no para la Orsini.', notes: ['Las notas 35–46 mueven siempre el servo 0.', 'El barrido no tiene pausas: el servo solo ve el último valor. servo_midi y servo_midi_test son archivos idénticos.']},

  {id: 'bounce', group: 'Pruebas', name: 'bounce_change (ejemplo de pulsador)', cls: BounceChange, cfg: {}, dir: 'bounce_change.zip', knobs: [NB, NB, NB, NB, NB, NB], btns: {2: 'Cambiar LED 13', 3: NB, 4: NB, 5: NB, 6: NB}, pots: [512, 512, 512, 512, 512, 512],
   desc: 'Ejemplo de la librería Bounce: al soltar el pulsador del pin 2 cambia el LED del pin 13.', notes: ['La Orsini usa el pin 13 como reloj SPI; no tiene LED ahí.']}
];

/* ============ Estado ============ */
const $ = id => document.getElementById(id);
const el = (tag, props = {}, kids = []) => { const e = Object.assign(document.createElement(tag), props); for (const k of [].concat(kids)) e.append(k); return e; };
let fw, machine, board, chain = null, chainBoard = null;
const potStore = {};
const eeprom = new Array(8).fill(255);
let t0 = performance.now();
const now = () => performance.now() - t0;
const clock = {running: false, next: 0, pin8Off: Infinity};
let roll = [], monitorLines = [], monDirty = false, clockSeen = 0;
let outParser;
const ring = new Uint8Array(1024).fill(128); let ringPos = 0, scopeAcc = 0, lastScope = 0;

/* ============ Audio ============ */
let ac = null, master = null, proc = null, cvOsc = null, cvGain = null, noiseBuf = null;
const voices = new Map();
function startAudio() {
  if (ac) { ac.close(); ac = null; voices.clear(); $('audioBtn').textContent = 'Activar sonido'; $('audioBtn').classList.remove('on'); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = $('vol').value / 100; master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  proc = ac.createScriptProcessor(1024, 0, 1); let acc = 1, last = 0;
  proc.onaudioprocess = ev => {
    const out = ev.outputBuffer.getChannelData(0);
    const engine = machine && machine.fw.e;
    if (!engine) { out.fill(0); return; }
    const step = 15625 / ac.sampleRate;
    for (let i = 0; i < out.length; i++) {
      acc += step;
      while (acc >= 1) { acc -= 1; const c = engine.sample(); last = (c - 2048) / 2048; ring[ringPos = (ringPos + 1) & 1023] = c >> 4; }
      out[i] = last * 0.7;
    }
  };
  proc.connect(master);
  cvOsc = ac.createOscillator(); cvOsc.type = 'square'; cvGain = ac.createGain(); cvGain.gain.value = 0; cvOsc.connect(cvGain); cvGain.connect(master); cvOsc.start();
  $('audioBtn').textContent = 'Sonido activado'; $('audioBtn').classList.add('on');
}
function noiseHit(freq, type, dur, vol) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = ac.createGain();
  g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur); s.connect(f); f.connect(g); g.connect(master); s.start(); s.stop(ac.currentTime + dur);
}
function kick(vol) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(g); g.connect(master); o.start(); o.stop(t + 0.3);
}
function noteSound(on, ch, note, vel) {
  if (!ac) return;
  if (ch === 10) {
    if (!on) return;
    const v = vel / 127, kind = ((note - 35) % 3 + 3) % 3;
    if (kind === 0) kick(0.8 * v); else if (kind === 1) noiseHit(1800, 'bandpass', 0.18, 0.9 * v); else noiseHit(7500, 'highpass', 0.06, 0.5 * v);
    return;
  }
  const key = ch + ':' + note, old = voices.get(key);
  if (old) { old.g.gain.cancelScheduledValues(ac.currentTime); old.g.gain.setTargetAtTime(0, ac.currentTime, 0.03); old.o.stop(ac.currentTime + 0.25); voices.delete(key); }
  if (!on) return;
  if (voices.size > 24) { const [k, v] = voices.entries().next().value; v.o.stop(); voices.delete(k); }
  const o = ac.createOscillator(), g = ac.createGain(); o.type = ch === 2 ? 'sawtooth' : 'triangle'; o.frequency.value = 440 * Math.pow(2, (note - 69) / 12);
  const peak = (ch === 2 ? 0.12 : 0.25) * vel / 127;
  g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(peak, ac.currentTime + 0.005); g.gain.setTargetAtTime(0, ac.currentTime + 0.05, 0.7);
  o.connect(g); g.connect(master); o.start(); o.stop(ac.currentTime + 4); voices.set(key, {o, g});
}
function silence() { for (const v of voices.values()) v.o.stop(); voices.clear(); }

/* ============ MIDI OUT ============ */
let wmAccess = null, wmOutPort = null;
const NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const noteName = n => NN[n % 12] + (Math.floor(n / 12) - 1);
function logLine(text) { monitorLines.push(text); if (monitorLines.length > 200) monitorLines.shift(); monDirty = true; }
function onOut(bytes) {
  if (wmOutPort) { try { wmOutPort.send(bytes); } catch (e) { /* mensaje incompleto */ } }
  if (chain) chain.midiIn(bytes);
  for (const b of bytes) outParser.feed(b);
}
function onOutMessage(m) {
  if (m.type === 'rt') {
    if (m.byte === 0xF8) { clockSeen++; if (clockSeen % 24 === 1) logLine(`reloj  F8 ×${clockSeen}`); }
    else logLine(m.byte === 0xFA ? 'Start  FA' : 'tiempo real ' + m.byte.toString(16));
    return;
  }
  if (m.type === 'cc') { logLine(`CC   canal ${String(m.ch).padStart(2)}  nº ${m.d1} = ${m.d2}`); return; }
  if (m.type === 'bend') return;
  const on = m.type === 'on' && m.d2 > 0;
  logLine(`${on ? 'ON ' : 'off'}  canal ${String(m.ch).padStart(2)}  ${String(m.d1).padStart(3)} ${noteName(m.d1).padEnd(4)} vel ${m.d2}`);
  if (on) roll.push({t: now(), end: null, note: m.d1, ch: m.ch, vel: m.d2});
  else for (let i = roll.length - 1; i >= 0; i--) if (roll[i].note === m.d1 && roll[i].ch === m.ch && roll[i].end === null) { roll[i].end = now(); break; }
  noteSound(on, m.ch, m.d1, m.d2);
}
function midiIn(bytes) { if (machine) { machine.hw.ms = Math.floor(now()); machine.fw.midiIn(bytes); } }

/* ============ Bucle de la máquina ============ */
function tick() {
  let t = now();
  if (t - machine.wake > 500) { machine.wake = t; clock.next = t; }       // pestaña en segundo plano
  if (clock.running) {
    const period = 60000 / (+$('bpm').value) / 24, toPin = $('clkDest').value === 'pin8';
    let guard = 0;
    while (clock.next <= t && guard++ < 100) {
      const at = clock.next;
      if (toPin) {
        machine.advance(at); board.clockPin = 1; machine.advance(at + Math.max(2, period / 2)); board.clockPin = 0;
      } else { machine.advance(at); machine.fw.midiIn([0xF8]); }
      clock.next += period;
    }
  }
  if (machine.wake <= t) machine.advance(t);
  const engine = machine.fw.e;
  if (engine && !ac) {                       // sin sonido, el motor corre igual para el osciloscopio
    scopeAcc += Math.min(50, t - lastScope) * 15.625;
    while (scopeAcc >= 1) { scopeAcc--; ring[ringPos = (ringPos + 1) & 1023] = engine.sample() >> 4; }
  }
  lastScope = t;
  if (ac && cvOsc) {
    const cv = fw.output === 'cv' ? board.cv : null;
    if (cv) { const midi = cv.code / 58 + 33; cvOsc.frequency.setTargetAtTime(440 * Math.pow(2, (midi - 69) / 12), ac.currentTime, 0.003); }
    cvGain.gain.setTargetAtTime(cv && cv.gate ? 0.12 : 0, ac.currentTime, 0.005);
  }
}

/* ============ Módulo SVG ============ */
const SVGNS = 'http://www.w3.org/2000/svg';
function S(tag, attrs, parent, text) { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; }
const KNOB_POS = [[1500, 710], [1680, 710], [1860, 710], [1320, 1075], [1500, 1075], [1680, 1075]];
const BTN_POS = {2: [1320, 710], 3: [1320, 868], 6: [2038, 710], 4: [1818, 912], 5: [1838, 1075]};
const knobEls = [], btnEls = {}; let ledData, ledData2;
function drawModule() {
  const svg = $('module');
  S('rect', {x: 1245, y: 270, width: 862, height: 895, rx: 8, fill: '#14703a'}, svg);
  for (const [x, y] of [[1335, 310], [2078, 385], [1280, 955], [2085, 1150]]) S('circle', {cx: x, cy: y, r: 17, fill: '#cfd6d2', stroke: '#0c4a26', 'stroke-width': 4}, svg);
  for (const [x, label] of [[1478, 'MIDI IN'], [1668, 'MIDI OUT'], [1862, 'MIDI THRU']]) {
    S('rect', {x: x - 85, y: 245, width: 170, height: 180, rx: 8, fill: '#151719'}, svg); S('circle', {cx: x, cy: 335, r: 60, fill: '#25292c'}, svg);
    for (let i = 0; i < 5; i++) { const a = Math.PI * (i / 4); S('circle', {cx: x + Math.cos(a) * 36, cy: 335 + Math.sin(a) * 36, r: 7, fill: '#070808'}, svg); }
    S('text', {x, y: 452, 'text-anchor': 'middle', 'font-size': 20, fill: '#e8f2ec'}, svg, label);
  }
  S('rect', {x: 1955, y: 330, width: 105, height: 110, rx: 6, fill: '#151719'}, svg); S('circle', {cx: 2007, cy: 345, r: 22, fill: '#c9ced2'}, svg); S('circle', {cx: 2007, cy: 345, r: 11, fill: '#111'}, svg);
  S('text', {x: 2007, y: 464, 'text-anchor': 'middle', 'font-size': 18, fill: '#e8f2ec'}, svg, 'AUD/CV');
  S('rect', {x: 1235, y: 430, width: 125, height: 76, rx: 6, fill: '#151719'}, svg);
  S('rect', {x: 1520, y: 555, width: 125, height: 78, rx: 4, fill: '#222426'}, svg); S('rect', {x: 1625, y: 560, width: 55, height: 68, fill: '#aeb6ba'}, svg);
  for (const [x, y, w, h, t] of [[1520, 490, 70, 80, '6N138'], [1845, 510, 80, 100, 'MCP4921']]) { S('rect', {x, y, width: w, height: h, rx: 4, fill: t === '6N138' ? '#e8e2cf' : '#222426'}, svg); S('text', {x: x + w / 2, y: y + h / 2 + 5, 'text-anchor': 'middle', 'font-size': 14, fill: t === '6N138' ? '#333' : '#ddd'}, svg, t); }
  S('rect', {x: 1965, y: 540, width: 55, height: 85, fill: '#2d6fd0'}, svg);
  S('circle', {cx: 1768, cy: 585, r: 18, fill: '#3ddc62'}, svg); S('text', {x: 1742, y: 591, 'text-anchor': 'end', 'font-size': 17, fill: '#e8f2ec'}, svg, 'PWR');
  ledData = S('circle', {cx: 1768, cy: 635, r: 18, fill: '#561513', stroke: '#2b0a09', 'stroke-width': 3}, svg); S('text', {x: 1742, y: 641, 'text-anchor': 'end', 'font-size': 17, fill: '#e8f2ec'}, svg, 'DATA');
  S('rect', {x: 1390, y: 880, width: 340, height: 85, rx: 6, fill: '#17191b'}, svg);
  for (let i = 0; i < 14; i++) { S('rect', {x: 1402 + i * 23.5, y: 868, width: 9, height: 12, fill: '#c9ced2'}, svg); S('rect', {x: 1402 + i * 23.5, y: 965, width: 9, height: 12, fill: '#c9ced2'}, svg); }
  S('circle', {cx: 1405, cy: 922, r: 8, fill: '#33373a'}, svg); S('text', {x: 1560, y: 930, 'text-anchor': 'middle', 'font-size': 24, fill: '#8d979c'}, svg, 'ATMEGA328P 16 MHz');
  S('rect', {x: 1520, y: 805, width: 100, height: 30, rx: 14, fill: '#c9ced2'}, svg);
  S('text', {x: 1700, y: 1000, 'font-size': 44, fill: '#f0f7f2', 'letter-spacing': 2}, svg, 'Orsini');
  S('text', {x: 1978, y: 1112, 'font-size': 19, fill: '#e8f2ec'}, svg, 'guillem ba');
  S('text', {x: 1978, y: 1134, 'font-size': 19, fill: '#e8f2ec'}, svg, 'albert mol');
  for (const [x, y] of [[1950, 812], [2052, 820], [1946, 916], [2050, 924], [1942, 1020], [2047, 1030]]) { S('rect', {x: x - 48, y: y - 48, width: 96, height: 96, rx: 5, fill: '#17191b'}, svg); S('circle', {cx: x, cy: y, r: 31, fill: '#c9ced2'}, svg); S('circle', {cx: x, cy: y, r: 17, fill: '#101112'}, svg); }
  S('rect', {x: 1708, y: 876, width: 52, height: 52, rx: 4, fill: '#b9bfc3'}, svg); const rs = S('circle', {class: 'btn', cx: 1734, cy: 902, r: 16, fill: '#222'}, svg); S('title', {}, rs, 'Reset del ATmega'); rs.addEventListener('click', () => load(fw.id));
  for (const pin of [2, 3, 4, 5, 6]) {
    const [x, y] = BTN_POS[pin], g = S('g', {class: 'btn', tabindex: 0, role: 'button'}, svg);
    S('rect', {x: x - 54, y: y - 54, width: 108, height: 108, rx: 8, fill: '#8f979b', stroke: '#2a2e30', 'stroke-width': 4}, g);
    const cap = S('circle', {cx: x, cy: y, r: 34, fill: '#17191b'}, g);
    S('text', {x, y: y + 7, 'text-anchor': 'middle', 'font-size': 21, fill: '#e8eef0'}, g, pin);
    const title = S('title', {}, g, ''); btnEls[pin] = {cap, title, g}; bindHold(g, pin);
  }
  KNOB_POS.forEach(([x, y], i) => {
    const g = S('g', {class: 'knob', tabindex: 0, role: 'slider', 'aria-label': 'A' + i}, svg);
    S('circle', {cx: x, cy: y, r: 72, fill: '#111214'}, g); S('circle', {cx: x, cy: y, r: 58, fill: '#1d1f22', stroke: '#33373b', 'stroke-width': 5, 'stroke-dasharray': '16 7'}, g);
    const mark = S('line', {x1: x, y1: y, x2: x, y2: y - 64, stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round'}, g);
    S('text', {x, y: y + 30, 'text-anchor': 'middle', 'font-size': 22, fill: '#9aa5aa'}, g, 'A' + i);
    const title = S('title', {}, g, ''); knobEls[i] = {mark, x, y, title, g};
    let start = null;
    g.addEventListener('pointerdown', e => { start = [e.clientY, board.pots[i]]; g.setPointerCapture(e.pointerId); e.preventDefault(); });
    g.addEventListener('pointermove', e => { if (start) setPot(i, start[1] + (start[0] - e.clientY) * 6); });
    g.addEventListener('pointerup', () => start = null); g.addEventListener('pointercancel', () => start = null);
    g.addEventListener('wheel', e => { e.preventDefault(); setPot(i, board.pots[i] - Math.sign(e.deltaY) * 25); }, {passive: false});
    g.addEventListener('keydown', e => { const d = {ArrowUp: 25, ArrowRight: 25, ArrowDown: -25, ArrowLeft: -25}[e.key]; if (d) { e.preventDefault(); setPot(i, board.pots[i] + d); } });
  });
}
function setPot(i, v) {
  v = Math.max(0, Math.min(1023, Math.round(v))); board.pots[i] = v; potStore[fw.id][i] = v;
  const k = knobEls[i]; k.mark.setAttribute('transform', `rotate(${-140 + v / 1023 * 280} ${k.x} ${k.y})`);
  const s = $('pot' + i); if (s) { s.value = v; $('potv' + i).textContent = v; }
}
function setButton(pin, down) {
  board.held[pin] = down;
  btnEls[pin].cap.setAttribute('fill', down ? '#4fd1c5' : '#17191b');
  const b = $('hw' + pin); if (b) b.classList.toggle('on', down);
}
function bindHold(node, pin) {
  node.addEventListener('pointerdown', e => {
    e.preventDefault();
    if ($('latch').checked) { setButton(pin, !board.held[pin]); return; }
    setButton(pin, true);
    const up = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setTimeout(() => setButton(pin, false), 240); };  // el sintetizador filtra rebotes de 200 ms
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  node.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); setButton(pin, true); setTimeout(() => setButton(pin, false), 260); } });
}

/* ============ Cargar un sketch ============ */
function load(id) {
  fw = FIRMWARES.find(f => f.id === id);
  silence();
  if (!potStore[id]) potStore[id] = fw.pots.slice();
  board = new Board({out: onOut, eeprom});
  board.pots = potStore[id].slice(); board.ms = Math.floor(now());
  outParser = new MidiParser(onOutMessage);
  machine = new Machine(fw.cls, board, fw.cfg);
  roll = []; monitorLines = []; clockSeen = 0; monDirty = true; ring.fill(128);
  logLine('— cargado: ' + fw.name);
  $('fwSel').value = id; $('fwDesc').textContent = fw.desc;
  $('fwNotes').replaceChildren(...fw.notes.map(n => el('li', {textContent: n})));
  $('pots').replaceChildren(...fw.knobs.map((label, i) => {
    const s = el('input', {type: 'range', min: 0, max: 1023, id: 'pot' + i, ariaLabel: 'A' + i + ' ' + label}); s.addEventListener('input', () => setPot(i, +s.value));
    return el('div', {className: 'potrow' + (label === NB ? ' muted' : '')}, [el('span', {className: 'mono', textContent: 'A' + i}), el('span', {textContent: label, title: label}), s, el('span', {className: 'mono', id: 'potv' + i})]);
  }));
  board.pots.forEach((v, i) => { setPot(i, v); knobEls[i].title.textContent = 'A' + i + ': ' + fw.knobs[i]; });
  $('hwBtns').replaceChildren(...[2, 3, 6, 4, 5].map(pin => {
    const b = el('button', {id: 'hw' + pin}, [el('small', {textContent: 'pin ' + pin}), fw.btns[pin]]); bindHold(b, pin); return b;
  }));
  for (const pin of [2, 3, 4, 5, 6]) { btnEls[pin].title.textContent = 'pin ' + pin + ': ' + fw.btns[pin]; setButton(pin, false); }
  if (fw.clock) $('clkDest').value = fw.clock;
  $('clkHint').textContent = fw.clock ? 'Este sketch avanza con el reloj: pulsa «Arrancar reloj».' : fw.drums ? 'Tiene reloj propio; un reloj MIDI externo le suma pasos.' : 'Este sketch no usa el reloj de entrada.';
  if (fw.notesIn) $('chan').value = fw.notesIn;
  $('ccBox').hidden = fw.output !== 'synth';
  $('chain').value = fw.chain || '';
  $('chain').disabled = !!fw.rig;
  setChain($('chain').value);
  syncFlash();
  $('scopeCap').textContent = fw.output === 'synth' ? 'Salida del DAC (15625 Hz, 12 bits).' : fw.output === 'cv' ? 'Voltaje de salida del DAC y gate.' : 'Notas por MIDI OUT durante los últimos 6 segundos (color por canal).';
}
function setChain(kind) {
  if (fw.rig) kind = '';
  chain = null;
  if (kind) {
    chainBoard = new Board({});
    chain = new ({six: SixServos, sol: Solenoids, pca: PcaServo}[kind])(chainBoard);
    chain.thru = false;
  }
  buildRig(fw.rig || kind);
}
let rigKind = '', rigUnits = [];
function buildRig(kind) {
  rigKind = kind; rigUnits = []; $('rigPanel').hidden = !kind; $('rig').replaceChildren();
  if (!kind) return;
  $('rigTitle').textContent = (fw.rig ? 'Mecánica conectada' : 'Placa receptora conectada a MIDI OUT') + ' · ' + {six: '6 servos', sol: 'solenoides', pca: 'PCA9685'}[kind];
  const labels = kind === 'six' ? [3, 5, 6, 9, 10, 11].map((p, i) => `servo ${i + 1} · pin ${p}`) : kind === 'sol' ? [4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((p, i) => `nota ${35 + i} · pin ${p}`) : ['canal 0'];
  labels.forEach((label, i) => {
    const svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('viewBox', '0 0 78 70');
    let part;
    if (kind === 'sol') {
      S('rect', {x: 22, y: 26, width: 34, height: 40, rx: 4, fill: '#8a5a2b'}, svg);
      part = S('g', {}, svg); S('rect', {x: 34, y: 4, width: 10, height: 34, rx: 2, fill: '#b9c2c7'}, part); S('rect', {x: 28, y: 2, width: 22, height: 6, rx: 2, fill: '#6c777d'}, part);
    } else {
      S('rect', {x: 18, y: 38, width: 42, height: 30, rx: 4, fill: '#2b59a8'}, svg);
      part = S('g', {}, svg); S('rect', {x: 36, y: 6, width: 6, height: 36, rx: 3, fill: '#e8eef0', stroke: '#667'}, part); S('circle', {cx: 39, cy: 40, r: 7, fill: '#e8eef0', stroke: '#667'}, part);
    }
    const val = el('div');
    $('rig').append(el('div', {className: 'unit'}, [svg, el('div', {textContent: label}), val]));
    rigUnits.push({part, val});
  });
}
function drawRig() {
  if (!rigKind) return;
  const dev = chain || machine.fw, hw = chain ? chainBoard : board;
  rigUnits.forEach((u, i) => {
    if (rigKind === 'sol') { const on = hw.pins[i + 4]; u.part.setAttribute('transform', `translate(0 ${on ? 14 : 0})`); u.val.textContent = on ? 'ACTIVO' : '·'; }
    else {
      const angle = rigKind === 'six' ? dev.angle[i] : (dev.pulse - 150) / 350 * 180;
      u.part.setAttribute('transform', `rotate(${angle - 90} 39 40)`); u.val.textContent = rigKind === 'six' ? angle + '°' : 'pulso ' + dev.pulse;
    }
  });
}

/* ============ Dibujo ============ */
const CH_COLORS = ['#58e0c4', '#6c9bff', '#f2b92b', '#ff6670'];
function drawScope() {
  const c = $('scope'), g = c.getContext('2d'), W = c.width, H = c.height;
  g.fillStyle = '#0e1a1d'; g.fillRect(0, 0, W, H); g.strokeStyle = '#21373b'; g.lineWidth = 1;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * W / 6, 0); g.lineTo(i * W / 6, H); g.moveTo(0, i * H / 6); g.lineTo(W, i * H / 6); g.stroke(); }
  g.font = '18px Consolas,monospace';
  if (fw.output === 'synth') {
    let start = (ringPos + 1) & 1023;
    for (let i = 0; i < 500; i++) { const a = ring[(ringPos - 900 + i) & 1023], b = ring[(ringPos - 899 + i) & 1023]; if (a < 128 && b >= 128) { start = (ringPos - 900 + i) & 1023; break; } }
    g.strokeStyle = '#58e0c4'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < 400; i++) { const y = H - ring[(start + i) & 1023] / 255 * H; i ? g.lineTo(i * W / 399, y) : g.moveTo(0, y); }
    g.stroke();
  } else if (fw.output === 'cv') {
    const cv = board.cv || {code: 0, gate: 0}, volts = cv.code / 696;
    g.fillStyle = '#58e0c4'; g.font = '64px Consolas,monospace'; g.fillText(volts.toFixed(3) + ' V', 30, 100);
    g.font = '24px Consolas,monospace'; g.fillText(`código ${cv.code} / 4095   gate ${cv.gate ? 'ALTO' : 'bajo'}`, 30, 150);
    g.strokeStyle = '#21373b'; g.strokeRect(30, 185, W - 60, 36); g.fillStyle = cv.gate ? '#58e0c4' : '#2f5b57'; g.fillRect(30, 185, (W - 60) * cv.code / 4095, 36);
  } else {
    const t = now(), span = 6000; roll = roll.filter(n => t - (n.end === null ? t : n.end) < span && t - n.t < 20000);
    const used = roll.map(n => n.note), lo = Math.min(...used, 48) - 2, hi = Math.max(...used, 72) + 2;
    for (const n of roll) {
      const x1 = W - (t - n.t) / span * W, x2 = W - (t - (n.end === null ? t : n.end)) / span * W, h = Math.max(4, H / (hi - lo));
      g.fillStyle = n.ch === 10 ? CH_COLORS[2] : CH_COLORS[(n.ch - 1) % 4]; g.globalAlpha = 0.35 + 0.65 * Math.min(127, n.vel) / 127;
      g.fillRect(x1, H - (n.note - lo) / (hi - lo) * H - h, Math.max(5, x2 - x1), h);
    }
    g.globalAlpha = 1;
    if (!roll.length) { g.fillStyle = '#7e9c98'; g.fillText('Sin notas por MIDI OUT', 20, 34); }
  }
}
let lastText = 0;
function draw(ts) {
  const led = board.pins[7];
  ledData.setAttribute('fill', led ? '#ff4a3d' : '#561513');
  drawScope(); drawRig();
  if (ts - lastText > 100) {
    lastText = ts;
    const rows = machine.fw.state().concat([['LED DATA (pin 7)', led ? 'encendido' : 'apagado']], chain ? chain.state().map(r => ['Receptor: ' + r[0], r[1]]) : []);
    $('state').replaceChildren(...rows.flatMap(([k, v]) => [el('dt', {textContent: k}), el('dd', {textContent: String(v)})]));
    if (monDirty) { monDirty = false; const m = $('monitor'); m.textContent = monitorLines.join('\n'); m.scrollTop = m.scrollHeight; }
  }
  requestAnimationFrame(draw);
}

/* ============ Teclado, pads y controles ============ */
const heldNotes = new Map();
function noteOn(n, node) { if (heldNotes.has(n)) return; const ch = +$('chan').value - 1; heldNotes.set(n, {ch, node}); node && node.classList.add('held', 'on'); midiIn([0x90 | ch, n, 100]); }
function noteOff(n) { const h = heldNotes.get(n); if (!h) return; heldNotes.delete(n); h.node && h.node.classList.remove('held', 'on'); midiIn([0x80 | h.ch, n, 0]); }
function bindNote(node, n) {
  node.addEventListener('pointerdown', e => { e.preventDefault(); noteOn(n, node); const up = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); noteOff(n); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); });
  node.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); noteOn(n, node); } });
  node.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') noteOff(n); });
}
let demoTimer = null;
function demo() {
  if (demoTimer) { clearInterval(demoTimer); demoTimer = null; [...heldNotes.keys()].forEach(noteOff); $('demoBtn').classList.remove('on'); return; }
  let i = 0, prev = null; $('demoBtn').classList.add('on');
  demoTimer = setInterval(() => {
    if (prev !== null) noteOff(prev);
    const seq = +$('chan').value === 10 ? [35, 36, 37, 35, 38, 39, 40, 37] : [48, 55, 60, 63, 67, 60, 58, 55];
    prev = seq[i++ % seq.length]; setTimeout(((n) => () => noteOn(n))(prev), 20);
  }, 280);
}
async function useWebMidi() {
  if (!navigator.requestMIDIAccess) { $('wmMsg').textContent = 'Este navegador no tiene Web MIDI (prueba Chrome o Edge).'; return; }
  try { wmAccess = await navigator.requestMIDIAccess(); } catch (e) { $('wmMsg').textContent = 'Sin permiso para usar MIDI.'; return; }
  for (const [sel, map, first] of [['wmIn', wmAccess.inputs, 'entrada: ninguna'], ['wmOut', wmAccess.outputs, 'salida: ninguna']]) {
    $(sel).replaceChildren(el('option', {value: '', textContent: first}), ...[...map.values()].map(p => el('option', {value: p.id, textContent: p.name}))); $(sel).hidden = false;
  }
  $('wmIn').onchange = () => { for (const p of wmAccess.inputs.values()) p.onmidimessage = p.id === $('wmIn').value ? ev => midiIn([...ev.data]) : null; };
  $('wmOut').onchange = () => wmOutPort = wmAccess.outputs.get($('wmOut').value) || null;
  $('wmMsg').textContent = '';
}

/* ============ Visor de código ============ */
let current = 0;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])')|(^[ \t]*#\w+)|\b(void|int|byte|bool|boolean|char|float|long|unsigned|const|class|struct|enum|typedef|return|if|else|for|while|switch|case|break|continue|static|volatile|public|private|extern|uint8_t|uint16_t|int16_t|int32_t|true|false)\b|\b(0x[0-9A-Fa-f]+|\d+(?:\.\d+)?f?)\b/gm;
function highlight(src) {
  let out = '', last = 0;
  for (const m of src.matchAll(TOKEN)) {
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'p' : m[4] ? 'k' : 'n';
    out += esc(src.slice(last, m.index)) + m[0].split('\n').map(s => `<span class="${cls}">${esc(s)}</span>`).join('\n');
    last = m.index + m[0].length;
  }
  return (out + esc(src.slice(last))).split('\n').map(l => `<span class="ln">${l || ' '}</span>`).join('');
}
function showFile(i, line) {
  current = i; const f = FILES[i];
  $('fileName').textContent = f.dir + ' / ' + f.name;
  $('code').innerHTML = highlight(f.text); $('code').scrollTop = 0;
  if (line) $('code').scrollTop = Math.max(0, (line - 4) * 18.6);
  for (const b of $('tree').querySelectorAll('button')) b.classList.toggle('on', +b.dataset.i === i);
}
function buildTree(query = '') {
  const q = query.trim().toLowerCase(); let dir = null, hits = 0; $('tree').replaceChildren();
  FILES.forEach((f, i) => {
    let line = 0;
    if (q) { const at = f.text.toLowerCase().indexOf(q); if (at < 0 && !f.name.toLowerCase().includes(q)) return; if (at >= 0) line = f.text.slice(0, at).split('\n').length; }
    hits++;
    if (f.dir !== dir) { dir = f.dir; $('tree').append(el('h3', {textContent: dir})); }
    const b = el('button', {textContent: f.name + (line ? '  (línea ' + line + ')' : '') + (f.same ? '  = ' + f.same : '')}); b.dataset.i = i; b.classList.toggle('on', i === current); b.onclick = () => showFile(i, line); $('tree').append(b);
  });
  $('searchMsg').textContent = q ? hits + ' archivos' : FILES.length + ' archivos';
}

/* ============ Grabación (necesita la app local app/orsini_app.py) ============ */
const prog = {token: null, list: [], busy: false};
function setMsg(text, cls) { $('progMsg').textContent = text; $('progMsg').className = cls || ''; }
const chosenFw = () => prog.list.find(f => f.id === $('flashFw').value);
function showFwInfo() {
  const f = chosenFw(); $('flashConfirm').hidden = true;
  $('fwInfo').textContent = f ? `${f.size} bytes de flash (de 32768)` + (f.ram ? ` · ${f.ram} bytes de RAM fija (de 2048)` + (f.ram > 1750 ? ' · queda muy poca libre' : '') : '') : '';
  $('fwWarn').textContent = f && f.warning ? '⚠ ' + f.warning : '';
  $('fwChangesBox').hidden = !(f && f.changes.length);
  $('fwChanges').replaceChildren(...(f ? f.changes : []).map(c => el('li', {textContent: c})));
  setBusy(prog.busy);
}
function renderFirmwares(select) {
  $('flashFw').replaceChildren(...prog.list.map(f => el('option', {value: f.id, textContent: f.name})));
  if (prog.list.some(f => f.id === select)) $('flashFw').value = select;
  showFwInfo();
}
/* al cambiar de sketch en el simulador se preselecciona su firmware */
function syncFlash() {
  if (!prog.token || prog.busy) return;
  const f = prog.list.find(x => x.engine === fw.id);
  if (f) { $('flashFw').value = f.id; showFwInfo(); setMsg('', ''); }
  else { $('flashFw').selectedIndex = -1; showFwInfo(); setMsg('«' + fw.name + '» no se puede grabar en el ATmega328P' + (fw.id === 'pca' ? ': usa Serial1, que este chip no tiene.' : '.'), 'err'); }
}
function setBusy(b) {
  prog.busy = b;
  for (const id of ['detectBtn', 'flashYes', 'fuseBtn', 'fuseYes', 'addBtn']) $(id).disabled = b || !prog.token;
  $('flashBtn').disabled = b || !prog.token || !chosenFw();
}
async function api(path, body) {
  const res = await fetch(path, body ? {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Orsini-Token': prog.token}, body: JSON.stringify(body)} : undefined);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || ('Error ' + res.status));
  return data;
}
async function operate(path, extra, doing) {
  setBusy(true); setMsg(doing + ' No desconectes nada.', ''); $('progLog').hidden = true;
  try {
    const r = await api(path, {programmer: $('pgm').value, part: 'm328p', slow: $('isp').value === 'slow', ...extra});
    const log = r.steps.map(s => '— ' + s.title + (s.code === 0 ? ' (correcto)' : ' (falló)') + '\n> ' + s.command + '\n' + s.output).join('\n\n');
    $('progLog').textContent = log; $('progLog').hidden = !log;
    let text = r.message || (r.ok ? 'Chip detectado.' : 'No se pudo leer el chip. Revisa alimentación, cable y driver.');
    if (r.fuses && Object.keys(r.fuses).length) text += ' Fusibles: ' + Object.entries(r.fuses).map(([k, v]) => k + ' 0x' + v.toString(16).toUpperCase().padStart(2, '0')).join(', ') + '.';
    if (r.backup) text += ' Copia guardada en ' + r.backup + '.';
    if (r.warning) text += ' ' + r.warning;
    setMsg(text, r.ok && !r.warning ? 'ok' : 'err');
  } catch (err) { setMsg(err.message, 'err'); }
  setBusy(false);
}
const hideConfirms = () => { $('flashConfirm').hidden = true; $('fuseConfirm').hidden = true; };
$('flashFw').onchange = () => { showFwInfo(); setMsg('', ''); };
$('goFlash').onclick = () => $('progPanel').scrollIntoView({behavior: 'smooth'});
$('detectBtn').onclick = () => operate('/api/detect', {}, 'Leyendo el chip…');
$('flashBtn').onclick = () => {
  const f = chosenFw(); if (!f) return;
  $('flashAsk').textContent = `Vas a borrar el chip y grabar «${f.name}» con ${$('pgm').selectedOptions[0].text}.` + ($('backup').checked ? '' : ' Sin copia de seguridad.') + (f.warning ? ' Atención: ' + f.warning : '');
  $('flashConfirm').hidden = false;
};
$('flashNo').onclick = hideConfirms;
$('flashYes').onclick = () => { hideConfirms(); operate('/api/flash', {firmware: $('flashFw').value, backup: $('backup').checked}, 'Grabando…'); };
for (const id of ['pgm', 'isp', 'backup', 'flashFw']) $(id).addEventListener('change', hideConfirms);
$('fuseBtn').onclick = () => { if (!$('resonator').checked) { setMsg('Marca antes la casilla del cristal.', 'err'); return; } $('fuseConfirm').hidden = false; };
$('fuseNo').onclick = hideConfirms;
$('fuseYes').onclick = () => { hideConfirms(); operate('/api/fuses', {confirm: true, resonator: $('resonator').checked}, 'Escribiendo fusibles…'); };
$('addBtn').onclick = async () => {
  const file = $('addFile').files[0];
  if (!file) { setMsg('Elige un archivo .hex.', 'err'); return; }
  if (file.size > 200000) { setMsg('Ese archivo es demasiado grande para un ATmega328P.', 'err'); return; }
  setBusy(true);
  try {
    const r = await api('/api/firmwares', {name: $('addName').value, hex: await file.text()});
    prog.list = (await api('/api/firmwares')).firmwares; renderFirmwares(r.id);
    $('addName').value = ''; $('addFile').value = ''; setMsg('Firmware añadido.', 'ok');
  } catch (err) { setMsg(err.message, 'err'); }
  setBusy(false);
};
async function connectApp() {
  setBusy(false);
  try {
    if (location.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(location.hostname)) throw new Error('sin app');
    const st = await api('/api/status');
    if (st.app !== 'orsini') throw new Error('sin app');
    prog.token = st.token;
    if (st.dryrun) $('pgm').append(el('option', {value: 'dryrun', textContent: 'Simulado (pruebas)'}));
    prog.list = (await api('/api/firmwares')).firmwares;
    renderFirmwares(); syncFlash();
    $('progState').textContent = st.avrdude ? 'app local conectada · avrdude ' + st.avrdude : 'app local conectada · falta avrdude 6.4 o posterior';
  } catch (e) {
    $('progState').textContent = 'solo simulador';
    setMsg('Para grabar la placa, abre «Iniciar ORSINI.bat» en la carpeta app. Abriendo solo el HTML no se puede acceder al programador.', '');
  }
  setBusy(false);
}

/* ============ Arranque ============ */
drawModule();
for (const group of [...new Set(FIRMWARES.map(f => f.group))]) $('fwSel').append(el('optgroup', {label: group}, FIRMWARES.filter(f => f.group === group).map(f => el('option', {value: f.id, textContent: f.name}))));
for (let c = 1; c <= 16; c++) $('chan').append(el('option', {value: c, textContent: c}));
['onda', 'resonancia', 'corte', 'mezcla del filtro', 'env. de filtro', 'loop de onda', 'ataque', 'release'].forEach((n, i) => $('ccNum').append(el('option', {value: i, textContent: i + ' · ' + n})));
for (let n = 48; n <= 72; n++) { const black = [1, 3, 6, 8, 10].includes(n % 12); const k = el('button', {className: 'key' + (black ? ' black' : ''), textContent: n % 12 === 0 ? noteName(n) : '', ariaLabel: noteName(n)}); bindNote(k, n); $('keys').append(k); }
for (let n = 35; n <= 46; n++) { const b = el('button', {className: 'mono', textContent: n}); bindNote(b, n); $('pads').append(b); }
$('fwSel').onchange = () => load($('fwSel').value);
$('resetBtn').onclick = () => load(fw.id);
$('audioBtn').onclick = startAudio;
$('vol').oninput = () => { if (ac) master.gain.value = $('vol').value / 100; };
$('bpm').oninput = () => $('bpmVal').textContent = $('bpm').value;
$('clkBtn').onclick = () => { clock.running = !clock.running; clock.next = now(); board.clockPin = 0; $('clkBtn').textContent = clock.running ? 'Parar reloj' : 'Arrancar reloj'; $('clkBtn').classList.toggle('on', clock.running); if (!clock.running) silence(); };
$('startBtn').onclick = () => midiIn([0xFA]);
$('panic').onclick = () => { if (demoTimer) demo(); [...heldNotes.keys()].forEach(noteOff); silence(); };
$('demoBtn').onclick = demo;
$('ccVal').oninput = () => midiIn([0xB0 | ($('chan').value - 1), +$('ccNum').value, +$('ccVal').value]);
$('bend').oninput = () => midiIn([0xE0 | ($('chan').value - 1), $('bend').value & 127, $('bend').value >> 7]);
$('bend').onchange = () => { $('bend').value = 8192; $('bend').oninput(); };
$('chain').onchange = () => setChain($('chain').value);
$('clearMon').onclick = () => { monitorLines = []; monDirty = true; };
$('webmidiBtn').onclick = useWebMidi;
$('search').oninput = () => buildTree($('search').value);
$('copyBtn').onclick = () => navigator.clipboard.writeText(FILES[current].text).then(() => { $('copyBtn').textContent = 'Copiado'; setTimeout(() => $('copyBtn').textContent = 'Copiar', 1200); });
$('saveBtn').onclick = () => { const a = el('a', {href: URL.createObjectURL(new Blob([FILES[current].text], {type: 'text/plain'})), download: FILES[current].name}); a.click(); URL.revokeObjectURL(a.href); };
$('seeCode').onclick = () => {
  const names = fw.file ? [fw.file] : [fw.dir.split('/').pop() + '.ino', 'ORSINI_ARPEGGIO.ino', 'bounce_change.ino', 'servo_midi.ino'];
  const found = names.map(n => FILES.findIndex(f => f.dir.startsWith(fw.dir) && f.name === n)).find(i => i >= 0);
  showFile(found === undefined ? 0 : found); $('codeSec').scrollIntoView({behavior: 'smooth'});
};
const KEYPINS = {'1': 2, '2': 3, '3': 4, '4': 5, '5': 6, 'r': 6};
addEventListener('keydown', e => { if (e.target.id === 'search' || e.repeat || e.ctrlKey || e.metaKey) return; const p = KEYPINS[e.key]; if (p) setButton(p, true); });
addEventListener('keyup', e => { const p = KEYPINS[e.key]; if (p) setTimeout(() => setButton(p, false), 220); });
buildTree(); showFile(0);
load('drumServo');
connectApp();
setInterval(tick, 4);
requestAnimationFrame(draw);
