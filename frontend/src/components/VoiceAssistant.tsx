import { useState, useCallback, useRef } from 'react';
import JarvisOrb from './JarvisOrb';
import { Icons } from './Icons';

type OrbStatus = 'idle' | 'listening' | 'processing' | 'speaking';

interface VoiceAssistantProps {
  onTranscript?: (text: string) => void;
}

interface ISpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function VoiceAssistant({ onTranscript }: VoiceAssistantProps) {
  const [status, setStatus] = useState<OrbStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [language, setLanguage] = useState<'en-US' | 'hi-IN'>('en-US');
  const recognitionRef = useRef<ISpeechRecognition | null>(null);

  const startListening = useCallback(() => {
    const SpeechRecognitionClass =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    const recognition: ISpeechRecognition = new SpeechRecognitionClass();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognitionRef.current = recognition;

    recognition.onstart = () => setStatus('listening');

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setTranscript(text);
      setStatus('processing');
      onTranscript?.(text);
      setTimeout(() => setStatus('idle'), 1200);
    };

    recognition.onerror = () => setStatus('idle');
    recognition.onend = () => {
      if (status === 'listening') setStatus('idle');
    };

    recognition.start();
  }, [language, status, onTranscript]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setStatus('idle');
  }, []);

  const speak = useCallback(
    (text: string) => {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.onstart = () => setStatus('speaking');
      utterance.onend = () => setStatus('idle');
      setStatus('speaking');
      window.speechSynthesis.speak(utterance);
    },
    [language]
  );

  const interrupt = useCallback(() => {
    window.speechSynthesis.cancel();
    recognitionRef.current?.stop();
    setStatus('idle');
  }, []);

  return (
    <div className="flex flex-col items-center justify-between p-6 h-full space-y-6">
      {/* Animated Reactor Core */}
      <JarvisOrb status={status} size="sm" />

      {/* Language Protocol Selector */}
      <div className="w-full space-y-2">
        <span className="font-mono-tech text-[10px] text-cyan-400 uppercase tracking-widest block text-center">
          // ACOUSTIC DIALECT SELECTOR
        </span>
        <div className="grid grid-cols-2 gap-2">
          {(['en-US', 'hi-IN'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => setLanguage(lang)}
              className={`py-2 px-3 rounded-md text-xs font-mono-tech font-bold transition-all border ${
                language === lang
                  ? 'bg-[#00f0ff]/20 text-[#00f0ff] border-[#00f0ff]/60 shadow-[0_0_12px_rgba(0,240,255,0.25)]'
                  : 'bg-[#020510] text-slate-400 border-white/10 hover:border-[#00f0ff]/30 hover:text-slate-200'
              }`}
            >
              {lang === 'en-US' ? 'EN // ENGLISH' : 'HI // हिन्दी'}
            </button>
          ))}
        </div>
      </div>

      {/* Voice Controls */}
      <div className="w-full space-y-2">
        <div className="flex gap-2">
          <button
            onClick={status === 'listening' ? stopListening : startListening}
            disabled={status === 'processing' || status === 'speaking'}
            className={`flex-1 py-3 px-4 rounded-lg font-orbitron font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 border ${
              status === 'listening'
                ? 'bg-rose-600/30 border-rose-500 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.4)] animate-pulse'
                : 'hud-panel border-[#00f0ff]/50 text-[#00f0ff] hover:bg-[#00f0ff] hover:text-black shadow-[0_0_15px_rgba(0,240,255,0.2)]'
            } disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            {status === 'listening' ? (
              <>
                <Icons.MicOff className="w-4 h-4" />
                TERMINATE
              </>
            ) : (
              <>
                <Icons.Mic className="w-4 h-4" />
                INITIATE VOICE
              </>
            )}
          </button>

          <button
            onClick={interrupt}
            disabled={status === 'idle'}
            className="hud-panel px-4 py-3 rounded-lg font-orbitron font-bold text-xs uppercase text-slate-300 border-white/10 hover:border-amber-400/50 hover:text-amber-400 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            title="Halt active speech"
          >
            HALT
          </button>
        </div>

        {/* Demo Vocalization Test */}
        <button
          onClick={() =>
            speak(
              language === 'hi-IN'
                ? 'नमस्ते। मैं जार्विस हूँ, आपका व्यक्तिगत कृत्रिम बुद्धिमत्ता सहायक।'
                : 'Acoustic vocalizer test successful. Neural network response latency nominal.'
            )
          }
          className="w-full py-1.5 text-center font-mono-tech text-[10px] text-cyan-400/70 hover:text-cyan-300 transition-colors uppercase tracking-wider"
        >
          [ RUN VOCAL SYNTHESIZER TEST ]
        </button>
      </div>

      {/* Real-time Acoustic Transcript */}
      {transcript && (
        <div className="w-full hud-panel p-3 border-[#00f0ff]/20 bg-[#020510]/80 rounded-lg">
          <div className="flex items-center justify-between pb-1 mb-1 border-b border-white/5">
            <span className="font-mono-tech text-[10px] text-cyan-400 uppercase">
              LAST CAPTURED ACOUSTIC DATA:
            </span>
            <span className="font-mono-tech text-[10px] text-emerald-400">TRANSCRIBED</span>
          </div>
          <p className="font-rajdhani text-xs text-slate-200 italic">"{transcript}"</p>
        </div>
      )}
    </div>
  );
}
