# Orsini: simulador y grabador

Simulador en el navegador y app local de grabación para la **Orsini**, una placa con ATmega328P a 16 MHz, MIDI in/out/thru, DAC MCP4921, 6 potenciómetros y 5 pulsadores, de Guillem Bayo y Albert Mol.

**[Abrir el simulador online](https://averia.github.io/orsini-simulador/)**: solo simulación; para grabar la placa hace falta la app local.

El hardware original está en [averia/Orsini](https://github.com/averia/Orsini).

## Qué hay

- `orsini_simulador.html`: la placa virtual con 17 sketches y un visor de sus códigos. Se abre con doble clic.
- `app/`: la app local, que sirve el simulador y graba la placa por ISP.
- `simulador/`: las fuentes con las que se genera el HTML.
- El resto de carpetas y los `.zip`: los sketches originales.

## Grabar la placa

En Windows, doble clic en `app/Iniciar ORSINI.bat`.

Requisitos:

- Python 3 (solo la biblioteca estándar).
- avrdude 6.4 o posterior (la app busca el del núcleo Arduino AVR Boards y, si no, el del `PATH`).
- Un programador Atmel-ICE o AVRISP mkII conectado a JP1 (ICSP). La placa necesita su propia alimentación.

La app solo escucha en `127.0.0.1`. Antes de grabar puede guardar una copia de la flash, la EEPROM y los fusibles en `app/backups/`. Los fusibles (`lfuse 0xFF`, `hfuse 0xD9`, `efuse 0xFD`) solo se escriben si lo pides.

### Aviso sobre los pulsadores

Los pulsadores de los pines 2 a 6 van directos a masa. Si un sketch pone uno de esos pines como salida en alto y lo aprietas, el pin queda en cortocircuito.

| Sketch | No aprietes |
|---|---|
| `midi_solenoide` | ningún pulsador de los pines 2 a 6 |
| `midi_servos` | pines 3, 5 y 6 |
| MidiVox 1 V/oct | pines 4 y 5 |
| Los cuatro `ors_rnd` | pin 3 |

## Estado

- El simulador es una réplica en JavaScript de cada sketch. No ejecuta el `.hex` ni emula el ATmega.
- Los 16 `.hex` de `app/firmwares/` compilan para el ATmega328P. La grabación se ha probado solo con el programador simulado de avrdude: **ningún firmware se ha probado todavía en la placa**.
- Los arpegiadores sin modos y las cajas de ritmos dejan muy poca RAM libre.
- `servo_midi` no se puede grabar: usa `Serial1`, que el ATmega328P no tiene.

## Compilar

```
python app/compilar.py
```

Usa `arduino-cli` (el que incluye Arduino IDE 2) con el núcleo Arduino AVR. Trabaja sobre copias de los sketches. Para las librerías antiguas `Bounce` y `Midi` usa los sustitutos de `app/compat/`; la app lista los cambios de cada firmware.

Para regenerar el HTML (necesita Pillow):

```
python simulador/build.py
```

## Créditos

- `drummmachine_*`: Honza Hrubes (ashimoke), a partir del secuenciador de percusión del Anushri de Mutable Instruments.
- `midi_servos`: Luis González (Hadesbox).
- `servo_midi`: parte de un ejemplo de Adafruit (Limor Fried), con licencia BSD indicada en el archivo.
- MidiVox Orsini: sintetizador basado en Arduino Piano Squealer, de Marc Nostromo (GPL v3 indicada en sus archivos).
- MidiVox 1 V/oct: Collin Cunningham (Narbotic Instruments).
- Librería MIDI 3.2 (`ORSINI_ARPEGGIO`): Francois Best / Forty Seven Effects (GPL).
- La app de grabación deriva de la de [BLEEP DRUM T37](https://github.com/averia/bleep-drum-t37).

Cada parte conserva la licencia de sus autores. Para el resto todavía no se ha elegido licencia.
