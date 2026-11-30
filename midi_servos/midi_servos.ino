/*
created 2017
 by Hadesbox (Luis Gonzalez)
 
*/ 

#include <MIDI.h>

#include <Servo.h>

#define LED 7   		// LED pin on Arduino board

Servo myservo1;
Servo myservo2;
Servo myservo3;
Servo myservo4;
Servo myservo5;
Servo myservo6;

int min_angle = 75;
int max_angle = 120;
int step_delay = 0;


MIDI_CREATE_DEFAULT_INSTANCE();

void setup() {
  pinMode(LED, OUTPUT);
  MIDI.begin(10);
  MIDI.setHandleNoteOn(HandleNoteOn);
  MIDI.setHandleNoteOff(HandleNoteOff);

  myservo1.attach(3);
  myservo2.attach(5);
  myservo3.attach(6);

  myservo4.attach(9);
  myservo5.attach(10);
  myservo6.attach(11);

}

void loop() {
  MIDI.read();
}

void HandleNoteOn(byte channel, byte pitch, byte velocity) {

  digitalWrite(LED, LOW);
  digitalWrite(LED, HIGH);

  int angle = 0;
  // Do whatever you want when you receive a Note On.
  if (pitch == 35) {
    for (angle = min_angle; angle < max_angle; angle++)
    {
      myservo1.write(angle);
      delay(step_delay);
    }
  }

  if (pitch == 36) {

    for (angle = min_angle; angle < max_angle; angle++)
    {
      myservo2.write(angle);
      delay(step_delay);
    }
  }
  
  if (pitch == 37) {
    for (angle = min_angle; angle < max_angle; angle++)
    {
      myservo3.write(angle);
      delay(step_delay);
    }
  }

  if (pitch == 35) {
    for (angle = min_angle; angle < max_angle; angle++)
    {
      myservo4.write(angle);
      delay(step_delay);
    }
  }

  if (pitch == 36) {
    for (angle = min_angle; angle < max_angle; angle++)
    {
      myservo5.write(angle);
      delay(step_delay);
    }
  }

  if (pitch == 37) {
    for (angle = min_angle; angle < max_angle; angle++)
    {
      myservo6.write(angle);
      delay(step_delay);
    }
  }

}


void HandleNoteOff(byte channel, byte pitch, byte velocity) {

  digitalWrite(LED, LOW);
  
  int angle = 0;

  // Do whatever you want when you receive a Note On.
  if (pitch == 35) {
    for (angle = max_angle; angle > min_angle; angle--)
    {
      myservo1.write(angle);
      delay(step_delay);
    }
  }

  if (pitch == 36) {
    for (angle = max_angle; angle > min_angle; angle--)
    {
      myservo2.write(angle);
      delay(step_delay);
    }
  }
  
  if (pitch == 37) {
    for (angle = max_angle; angle > min_angle; angle--)
    {
      myservo3.write(angle);
      delay(step_delay);
    }
  }
  
  if (pitch == 38) {
    for (angle = max_angle; angle > min_angle; angle--)
    {
      myservo4.write(angle);
      delay(step_delay);
    }
  }

  if (pitch == 39) {
    for (angle = max_angle; angle > min_angle; angle--)
    {
      myservo5.write(angle);
      delay(step_delay);
    }
  }

  if (pitch == 40) {
    for (angle = max_angle; angle > min_angle; angle--)
    {
      myservo6.write(angle);
      delay(step_delay);
    }
  }

}
