import { useState, useCallback, useRef } from "react";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";

export function useSpeech() {
  const [transcript, setTranscript] = useState("");
  const [level, setLevel] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useSpeechRecognitionEvent("result", (e) => {
    const t = e.results?.[0]?.transcript ?? "";
    setTranscript(t);
  });

  useSpeechRecognitionEvent("error", (e) => {
    setError(e.message ?? "Speech recognition error");
    setIsListening(false);
  });

  useSpeechRecognitionEvent("end", () => {
    setIsListening(false);
  });

  useSpeechRecognitionEvent("volumechange", (e) => {
    setLevel(e.value ?? 0);
  });

  const start = useCallback(async () => {
    try {
      setError(null);
      const perm =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setError("Microphone permission denied");
        return;
      }
      setIsListening(true);
      setTranscript("");
      ExpoSpeechRecognitionModule.start({
        lang: "de-DE",
        requiresOnDeviceRecognition: true,
        interimResults: true,
        volumeChangeEventOptions: { enabled: true },
      });
    } catch (err: any) {
      setError(err?.message ?? "Failed to start speech recognition");
      setIsListening(false);
    }
  }, []);

  const stop = useCallback(() => {
    ExpoSpeechRecognitionModule.stop();
    setIsListening(false);
  }, []);

  return {
    transcript,
    setTranscript,
    level,
    isListening,
    error,
    start,
    stop,
  };
}