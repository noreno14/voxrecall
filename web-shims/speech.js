// WEB-ONLY mock of expo-speech-recognition. Apple's on-device recognizer is
// iOS-only; on web the user types into the editable transcript field instead.
const ExpoSpeechRecognitionModule = {
  requestPermissionsAsync: async () => ({ granted: true, status: "granted" }),
  getStateAsync: async () => "inactive",
  start: () => {},
  stop: () => {},
  abort: () => {},
};

// Event subscription hook -> no-op on web (no live transcripts).
function useSpeechRecognitionEvent(_event, _callback) {}

module.exports = { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent };
