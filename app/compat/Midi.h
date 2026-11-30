// Sustituto minimo de la libreria "Midi" de Tymm Twillman (solo lo que usan los MidiVox).
#ifndef ORSINI_COMPAT_MIDI_H
#define ORSINI_COMPAT_MIDI_H
#include <Arduino.h>

class Midi {
 public:
  static const int PARAM_SEND_FULL_COMMANDS = 1;

  Midi(HardwareSerial &s) : serial_(s), channel_(0), status_(0), count_(0) {}

  void begin(unsigned int channel = 0) {   // 0 = todos los canales
    channel_ = channel;
    serial_.begin(31250);
  }

  void setParam(int, int) {}               // estos sketches no envian MIDI

  void poll() {
    while (serial_.available() > 0) parse((uint8_t)serial_.read());
  }

  virtual void handleNoteOn(unsigned int, unsigned int, unsigned int) {}
  virtual void handleNoteOff(unsigned int, unsigned int, unsigned int) {}
  virtual void handleControlChange(unsigned int, unsigned int, unsigned int) {}
  virtual void handlePitchChange(unsigned int) {}

 private:
  void parse(uint8_t b) {
    if (b >= 0xF8) return;                 // tiempo real: no corta el mensaje en curso
    if (b & 0x80) {
      status_ = b < 0xF0 ? b : 0;
      count_ = 0;
      return;
    }
    if (!status_) return;
    data_[count_++] = b;
    uint8_t kind = status_ & 0xF0;
    uint8_t need = (kind == 0xC0 || kind == 0xD0) ? 1 : 2;
    if (count_ < need) return;
    count_ = 0;                            // se admite running status
    unsigned int ch = (status_ & 0x0F) + 1;
    if (channel_ && ch != channel_) return;
    if (kind == 0x90) handleNoteOn(ch, data_[0], data_[1]);
    else if (kind == 0x80) handleNoteOff(ch, data_[0], data_[1]);
    else if (kind == 0xB0) handleControlChange(ch, data_[0], data_[1]);
    else if (kind == 0xE0) handlePitchChange(data_[0] | ((unsigned int)data_[1] << 7));
  }

  HardwareSerial &serial_;
  unsigned int channel_;
  uint8_t status_;
  uint8_t count_;
  uint8_t data_[2];
};
#endif
