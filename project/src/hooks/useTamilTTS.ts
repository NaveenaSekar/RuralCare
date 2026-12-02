import { useState, useRef, useCallback } from 'react';

interface TTSState {
  isPlaying: boolean;
  currentDisease: string | null;
}

export const useTamilTTS = () => {
  const [ttsState, setTtsState] = useState<TTSState>({
    isPlaying: false,
    currentDisease: null,
  });
  
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);

  const speakTamil = useCallback((disease: any) => {
    // Stop any currently playing speech
    if (speechRef.current) {
      window.speechSynthesis.cancel();
    }

    // If the same disease is already playing, stop it
    if (ttsState.isPlaying && ttsState.currentDisease === disease.name) {
      setTtsState({ isPlaying: false, currentDisease: null });
      return;
    }

    // Create full Tamil sentence with proper structure including prevention
    const preventionText = disease.prevention && disease.prevention.length > 0 
      ? `தடுப்பு வழிகள்: ${disease.prevention.join(", ")}. ` 
      : '';
    
    const tamilText = `${disease.name}. அறிகுறிகள்: ${disease.symptoms.join(", ")}. வீட்டு வைத்தியங்கள்: ${disease.remedies.join(", ")}. ${preventionText}மருத்துவரை அணுகவும்: ${disease.doctor}.`;
    
    // Log the text being spoken for debugging
    console.log('Speaking Tamil text:', tamilText);

    // Create speech utterance
    const utterance = new SpeechSynthesisUtterance(tamilText);
    speechRef.current = utterance;

    // Configure speech settings
    utterance.rate = 0.8; // Moderate speed for better comprehension
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    // Function to handle voice selection and speaking
    const speakWithVoice = () => {
      let voices = window.speechSynthesis.getVoices();
      
      // If voices are not loaded, wait a bit and try again
      if (voices.length === 0) {
        setTimeout(() => {
          voices = window.speechSynthesis.getVoices();
          selectAndSpeak(voices);
        }, 100);
        return;
      }
      
      selectAndSpeak(voices);
    };

    const selectAndSpeak = (voices: SpeechSynthesisVoice[]) => {
      // Try to find Tamil voice
      const tamilVoice = voices.find(voice => 
        voice.lang === 'ta-IN' || 
        voice.lang === 'ta' ||
        voice.lang.startsWith('ta-') ||
        voice.name.toLowerCase().includes('tamil') ||
        voice.name.toLowerCase().includes('india')
      );

      if (tamilVoice) {
        utterance.voice = tamilVoice;
        utterance.lang = 'ta-IN';
        console.log('Using Tamil voice:', tamilVoice.name, 'Language:', tamilVoice.lang);
      } else {
        // Fallback to English with warning
        console.warn('Tamil voice not found. Available voices:', voices.map(v => `${v.name} (${v.lang})`));
        console.warn('Falling back to English voice.');
        utterance.lang = 'en-US';
        utterance.rate = 0.7; // Slower for non-native speakers
      }

      // Event handlers
      utterance.onstart = () => {
        console.log('Speech started');
        setTtsState({ isPlaying: true, currentDisease: disease.name });
      };

      utterance.onend = () => {
        console.log('Speech ended');
        setTtsState({ isPlaying: false, currentDisease: null });
      };

      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event.error);
        setTtsState({ isPlaying: false, currentDisease: null });
      };

      // Start speaking
      window.speechSynthesis.speak(utterance);
    };

    // Start the voice selection and speaking process
    speakWithVoice();
  }, [ttsState.isPlaying, ttsState.currentDisease]);

  const stopSpeaking = useCallback(() => {
    if (speechRef.current) {
      window.speechSynthesis.cancel();
      setTtsState({ isPlaying: false, currentDisease: null });
    }
  }, []);

  // Cleanup on unmount
  const cleanup = useCallback(() => {
    if (speechRef.current) {
      window.speechSynthesis.cancel();
    }
  }, []);

  return {
    speakTamil,
    stopSpeaking,
    cleanup,
    isPlaying: ttsState.isPlaying,
    currentDisease: ttsState.currentDisease,
  };
};
