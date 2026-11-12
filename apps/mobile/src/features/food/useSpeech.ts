import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useEffect, useState } from 'react';

/** Speech stays on the phone: without on-device recognition this hook reports voice as not available, and the screen takes typed text. */
function onDeviceAvailable(): boolean {
  try {
    return ExpoSpeechRecognitionModule.isRecognitionAvailable() && ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
  } catch {
    return false;
  }
}

export function useSpeech(onText: (text: string) => void): { canSpeak: boolean; listening: boolean; start: () => Promise<void>; stop: () => void } {
  const [available] = useState(onDeviceAvailable);
  const [refused, setRefused] = useState(false);
  const [listening, setListening] = useState(false);

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('result', (e) => {
    const heard = e.results[0]?.transcript;
    if (heard) onText(heard);
  });
  useSpeechRecognitionEvent('error', (e) => {
    setListening(false);
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'language-not-supported') setRefused(true);
  });
  useEffect(() => () => { try { ExpoSpeechRecognitionModule.abort(); } catch { /* nothing was running */ } }, []);

  const start = useCallback(async () => {
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) { setRefused(true); return; }
      ExpoSpeechRecognitionModule.start({ lang: 'en-US', interimResults: true, continuous: false, maxAlternatives: 1, requiresOnDeviceRecognition: true, addsPunctuation: false });
    } catch {
      setRefused(true);
    }
  }, []);
  const stop = useCallback(() => { try { ExpoSpeechRecognitionModule.stop(); } catch { /* not running */ } }, []);

  return { canSpeak: available && !refused, listening, start, stop };
}
