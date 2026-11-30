#include <MIDI.h>


#define LED 7   		// LED pin on Arduino board
int leds[12];
int pins[12];

void setup() {
 pinMode(LED, OUTPUT);
  MIDI.begin(10); 
  MIDI.setHandleNoteOn(HandleNoteOn);
  MIDI.setHandleNoteOff(HandleNoteOff);
	 for (int i = 0; i < 12; ++i)
	 {
	 	pins[i]=i+2;
	 	pinMode(pins[i], OUTPUT);
	 	
	 }
             	// Launch MIDI with default options
				// input channel is set to 4
}


void loop() {
	 MIDI.read();
	 //turnOff();
}

void turnOneOff(int nLed){
	digitalWrite(nLed, LOW);
}


void HandleNoteOn(byte channel, byte pitch, byte velocity) { 
	//openLed(LED);

  // Do whatever you want when you receive a Note On.
	if(pitch==35){
		openLed(pins[2]);
	}
	
	if(pitch==36){
		openLed(pins[3]);
	}
  	if(pitch==37){
		openLed(pins[4]);
	}
	
	if(pitch==38){
		openLed(pins[5]);
	}
  	if(pitch==39){
		openLed(pins[6]);
	}
	
	if(pitch==40){
		openLed(pins[7]);
	}
  	if(pitch==41){
		openLed(pins[8]);
	}
	
	if(pitch==42){
		openLed(pins[9]);
	}
	if(pitch==43){
		openLed(pins[10]);
	}
	
	if(pitch==44){
		openLed(pins[11]);
	}
  	if(pitch==45){
		openLed(pins[12]);
	}
	
	if(pitch==46){
		openLed(pins[13]);
	}
  
}

void HandleNoteOff(byte channel, byte pitch, byte velocity) { 
	//openLed(LED);

  // Do whatever you want when you receive a Note On.
	if(pitch==35){
		turnOneOff(pins[2]);
	}
	
	if(pitch==36){
		turnOneOff(pins[3]);
	}
  	if(pitch==37){
		turnOneOff(pins[4]);
	}
	
	if(pitch==38){
		turnOneOff(pins[5]);
	}
  	if(pitch==39){
		turnOneOff(pins[6]);
	}
	
	if(pitch==40){
		turnOneOff(pins[7]);
	}
  	if(pitch==41){
		turnOneOff(pins[8]);
	}
	
	if(pitch==42){
		turnOneOff(pins[9]);
	}
	if(pitch==43){
		turnOneOff(pins[10]);
	}
	
	if(pitch==44){
		turnOneOff(pins[11]);
	}
  	if(pitch==45){
		turnOneOff(pins[12]);
	}
	
	if(pitch==46){
		turnOneOff(pins[13]);
	}
  
}

void openLed(int nPin){
	digitalWrite(nPin, HIGH);
}
