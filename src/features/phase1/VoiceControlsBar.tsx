import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Globe } from 'lucide-react';
import { AnimatedButton } from '@/components/AnimatedButton';
import { VoiceLanguageOption } from '@/types/neev';

export const VOICE_LANGUAGES: VoiceLanguageOption[] = [
  { label: 'English (India)', code: 'English', bcp47: 'en-IN' },
  { label: 'Hindi (हिन्दी)', code: 'Hindi', bcp47: 'hi-IN' },
  { label: 'Hinglish', code: 'Hinglish', bcp47: 'en-IN' },
  { label: 'Marathi (मराठी)', code: 'Marathi', bcp47: 'mr-IN' },
  { label: 'Tamil (தமிழ்)', code: 'Tamil', bcp47: 'ta-IN' },
  { label: 'Telugu (తెలుగు)', code: 'Telugu', bcp47: 'te-IN' },
  { label: 'Bengali (বাংলা)', code: 'Bengali', bcp47: 'bn-IN' },
  { label: 'Gujarati (ગુજરાતી)', code: 'Gujarati', bcp47: 'gu-IN' },
  { label: 'Kannada (ಕನ್ನಡ)', code: 'Kannada', bcp47: 'kn-IN' },
  { label: 'Malayalam (മലയാളം)', code: 'Malayalam', bcp47: 'ml-IN' },
  { label: 'Punjabi (ਪੰਜਾਬੀ)', code: 'Punjabi', bcp47: 'pa-IN' },
  { label: 'Odia (ଓଡ଼ିଆ)', code: 'Odia', bcp47: 'or-IN' },
];

interface VoiceControlsBarProps {
  selectedLanguage: string;
  onLanguageChange: (lang: string) => void;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  onLiveDraft?: (draft: string) => void;
  onTranscriptReady: (text: string) => void;
}

interface SpeechRecognitionResultItem {
  isFinal?: boolean;
  0?: { transcript?: string };
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<SpeechRecognitionResultItem> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export const speakBluntReply = (text: string, languageCode: string) => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const cleanText = text.replace(/[*#_`]/g, '').slice(0, 600);
  const utterance = new SpeechSynthesisUtterance(cleanText);
  const match = VOICE_LANGUAGES.find((l) => l.code === languageCode);
  utterance.lang = match?.bcp47 || 'en-IN';
  utterance.rate = 1.03;
  window.speechSynthesis.speak(utterance);
};

export const VoiceControlsBar: React.FC<VoiceControlsBarProps> = ({
  selectedLanguage,
  onLanguageChange,
  autoSpeak,
  onToggleAutoSpeak,
  onLiveDraft,
  onTranscriptReady,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const bufferRef = useRef<string>('');
  const silenceTimerRef = useRef<number | null>(null);
  const emittedRef = useRef<boolean>(false);

  const flushSpeech = () => {
    if (silenceTimerRef.current) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (emittedRef.current) return;
    const text = bufferRef.current.trim();
    emittedRef.current = true;
    bufferRef.current = '';
    onLiveDraft?.('');
    if (text) onTranscriptReady(text);
  };

  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      recognitionRef.current?.stop();
    };
  }, []);

  const handleToggleMic = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      flushSpeech();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNote('Browser voice mic requires Chrome/Edge. You can still type in any language.');
      setTimeout(() => setVoiceNote(null), 3500);
      return;
    }

    const recognition = new SpeechRec();
    const langObj = VOICE_LANGUAGES.find((l) => l.code === selectedLanguage);
    recognition.lang = langObj?.bcp47 || 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    bufferRef.current = '';
    emittedRef.current = false;

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const piece = event.results[i]?.[0]?.transcript || '';
        combined += (combined && piece ? ' ' : '') + piece.trim();
      }
      bufferRef.current = combined.trim();
      onLiveDraft?.(bufferRef.current);

      // Reset pause timer on every spoken word; wait 2.4s after user stops speaking before sending once
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = window.setTimeout(() => {
        recognition.stop();
      }, 2400);
    };

    recognition.onerror = () => {
      setIsListening(false);
      flushSpeech();
    };

    recognition.onend = () => {
      setIsListening(false);
      flushSpeech();
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-beige-200/80 border border-beige-300">
      <div className="flex items-center gap-2">
        <Globe className="w-3.5 h-3.5 text-cherry-600 shrink-0" />
        <select
          aria-label="Select chat and voice language"
          value={VOICE_LANGUAGES.some((l) => l.code === selectedLanguage) ? selectedLanguage : 'English'}
          onChange={(e) => onLanguageChange(e.target.value)}
          className="bg-beige-50 border border-beige-300 text-xs font-semibold text-ink-900 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cherry-500"
        >
          {VOICE_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>

        <AnimatedButton
          type="button"
          variant={isListening ? 'cherry' : 'beige'}
          size="sm"
          onClick={handleToggleMic}
          className={isListening ? 'animate-pulse' : ''}
        >
          {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-cherry-600" />}
          <span>{isListening ? 'Finish Speaking (Stop Mic)' : 'Voice Pitch'}</span>
        </AnimatedButton>
      </div>

      <button
        type="button"
        onClick={() => {
          if (autoSpeak && 'speechSynthesis' in window) window.speechSynthesis.cancel();
          onToggleAutoSpeak();
        }}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors ${
          autoSpeak
            ? 'bg-cherry-50 text-cherry-700 border-cherry-200'
            : 'bg-beige-50 text-ink-500 border-beige-300'
        }`}
      >
        {autoSpeak ? <Volume2 className="w-3.5 h-3.5 text-cherry-600" /> : <VolumeX className="w-3.5 h-3.5" />}
        <span>{autoSpeak ? 'Read Aloud ON' : 'Muted'}</span>
      </button>

      {isListening && (
        <p className="w-full text-[11px] font-mono text-cherry-700 pt-1">
          Listening continuously — keep speaking naturally. Text will send once you pause (2.4s) or click Stop Mic.
        </p>
      )}
      {voiceNote && (
        <p className="w-full text-[11px] font-mono text-cherry-700 pt-1">{voiceNote}</p>
      )}
    </div>
  );
};
