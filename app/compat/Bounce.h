// Sustituto de la libreria Bounce v1 (la que usan estos sketches), escrito para compilarlos hoy.
#ifndef Bounce_h
#define Bounce_h
#include <Arduino.h>

class Bounce {
 public:
  Bounce(uint8_t pin, unsigned long interval) : pin_(pin), interval_(interval), state_(HIGH), since_(0), ready_(false) {}

  int update() {
    if (!ready_) {                      // primera lectura: se toma como estado inicial
      state_ = digitalRead(pin_);
      since_ = millis();
      ready_ = true;
      return 0;
    }
    uint8_t now = digitalRead(pin_);
    if (now != state_ && millis() - since_ >= interval_) {
      since_ = millis();
      state_ = now;
      return 1;
    }
    return 0;
  }

  int read() { return ready_ ? state_ : digitalRead(pin_); }

 private:
  uint8_t pin_;
  unsigned long interval_;
  uint8_t state_;
  unsigned long since_;
  bool ready_;
};
#endif
