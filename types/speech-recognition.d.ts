// Minimal Web Speech API types — not in lib.dom.d.ts. Only what compose-gun.tsx uses.
export {}

declare global {
  interface SpeechRecognitionResultItem {
    transcript: string
  }

  interface SpeechRecognitionResult {
    isFinal: boolean
    [index: number]: SpeechRecognitionResultItem
  }

  interface SpeechRecognitionEvent extends Event {
    resultIndex: number
    results: { length: number; [index: number]: SpeechRecognitionResult }
  }

  interface SpeechRecognitionErrorEvent extends Event {
    error: string
  }

  interface SpeechRecognition extends EventTarget {
    lang: string
    continuous: boolean
    interimResults: boolean
    onresult: ((event: SpeechRecognitionEvent) => void) | null
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
    onend: (() => void) | null
    start(): void
    stop(): void
  }

  interface Window {
    SpeechRecognition?: new () => SpeechRecognition
    webkitSpeechRecognition?: new () => SpeechRecognition
  }
}
