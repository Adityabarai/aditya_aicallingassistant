import { useState, useEffect, useRef } from 'react';
import type { DialogueTurn } from '../types';
import {
  getLiveCalls,
  sendCallTurn,
  sendAudioCallTurn,
  endCall,
  transferCall,
  simulateIncomingCall,
  getSettings,
} from '../services/api';
import { Icons } from '../components/Icons';

export default function LiveCalls() {
  const [activeCall, setActiveCall] = useState<any>(null);
  const [ownerPhone, setOwnerPhone] = useState('+91 9696747984');
  const [simPhone, setSimPhone] = useState('+91 9000000000');
  const [simName, setSimName] = useState('Test Caller');
  const [duration, setDuration] = useState(0);
  const [transcript, setTranscript] = useState<DialogueTurn[]>([]);
  const [callerInput, setCallerInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speechActive, setSpeechActive] = useState(false);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transferMessage, setTransferMessage] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    getSettings()
      .then((s) => {
        if (s.owner_phone_number) setOwnerPhone(s.owner_phone_number);
      })
      .catch(() => {});
  }, []);

  // Poll for active calls
  useEffect(() => {
    const poll = async () => {
      try {
        const live = await getLiveCalls();
        if (Array.isArray(live) && live.length > 0) {
          const current = live[0];
          setActiveCall(current);
          if (current.dialogue) setTranscript(current.dialogue);
        } else {
          setActiveCall((prev: any) => (prev?.status === 'in-progress' ? null : prev));
        }
      } catch {
        // Handled on explicit actions
      }
    };

    poll();
    const interval = setInterval(poll, 3000);
    return () => clearInterval(interval);
  }, []);

  // Duration counter
  useEffect(() => {
    let timer: any;
    if (activeCall) {
      timer = setInterval(() => setDuration((prev) => prev + 1), 1000);
    } else {
      setDuration(0);
    }
    return () => clearInterval(timer);
  }, [activeCall]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const stopAssistantSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    stopAssistantSpeech();
    const utterance = new SpeechSynthesisUtterance(text);
    const hasHindi =
      /[\u0900-\u097F]/.test(text) ||
      /\b(hai|hain|karta|namaste|hoon|aap|dhanyavaad|filhaal|bilkul)\b/i.test(text);
    utterance.lang = hasHindi ? 'hi-IN' : 'en-IN';
    utterance.rate = 1.03;
    window.speechSynthesis.speak(utterance);
  };

  const handleSendTurn = async (textToSend?: string) => {
    const text = (textToSend ?? callerInput).trim();
    if (!text || !activeCall || loading) return;

    stopAssistantSpeech();
    setLoading(true);
    setError(null);
    setCallerInput('');

    try {
      const res = await sendCallTurn(activeCall.callId, text);
      if (res.transcript) setTranscript(res.transcript);
      if (res.reply) speakText(res.reply);
    } catch (err: any) {
      setError(err?.message || 'Failed to process conversation turn');
    } finally {
      setLoading(false);
    }
  };

  const toggleSpeechRecognition = () => {
    stopAssistantSpeech();
    const SpeechRecognitionClass =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      setError('Browser SpeechRecognition requires Chrome/Edge. Use the "Audio" button for Gemini Audio instead.');
      return;
    }

    if (speechActive) {
      recognitionRef.current?.stop();
      setSpeechActive(false);
      return;
    }

    const recognition = new SpeechRecognitionClass();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setSpeechActive(true);
    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      handleSendTurn(text);
    };
    recognition.onerror = () => setSpeechActive(false);
    recognition.onend = () => setSpeechActive(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const toggleAudioRecording = async () => {
    stopAssistantSpeech();
    if (!activeCall || loading) return;

    if (recordingAudio && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingAudio(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1];
          if (!base64) return;
          setLoading(true);
          try {
            const res = await sendAudioCallTurn(activeCall.callId, base64, mimeType);
            if (res.transcript) setTranscript(res.transcript);
            if (res.reply) speakText(res.reply);
          } catch (err: any) {
            setError(err?.message || 'Gemini Audio turn failed');
          } finally {
            setLoading(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingAudio(true);
    } catch (err: any) {
      setError(err?.message || 'Microphone permission denied');
    }
  };

  const handleEndCall = async () => {
    if (!activeCall) return;
    setLoading(true);
    setError(null);
    try {
      stopAssistantSpeech();
      await endCall(activeCall.callId);
      setActiveCall(null);
      setTranscript([]);
    } catch (err: any) {
      setError(err?.message || 'Failed to end call');
    } finally {
      setLoading(false);
    }
  };

  const handleTransfer = async () => {
    if (!activeCall) return;
    try {
      const res = await transferCall(activeCall.callId);
      setTransferMessage(res.message);
      setTimeout(() => setTransferMessage(null), 6000);
    } catch (err: any) {
      setError(err?.message || 'Transfer request failed');
    }
  };

  const handleStartSimulatedCall = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await simulateIncomingCall({
        fromNumber: simPhone.trim() || '+91 9000000000',
        callerName: simName.trim() || 'Test Caller',
      });
      if (res.action === 'reject') {
        setError(`Call blocked: ${res.reason}`);
        return;
      }
      setActiveCall({
        callId: res.callId,
        callSid: res.callSid,
        fromNumber: simPhone.trim() || '+91 9000000000',
        callerName: res.callerName || simName.trim() || 'Test Caller',
        status: 'in-progress',
        mode: res.mode,
      });
      setTranscript([
        {
          role: 'assistant',
          text: res.greeting,
          timestamp: new Date().toISOString(),
        },
      ]);
      speakText(res.greeting);
    } catch (err: any) {
      setError(err?.message || 'Failed to start simulated call');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Live Call Monitor</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Real-time audio & dialogue stream handled by JARVIS (Google Gemini AI)
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!activeCall ? (
            <button
              onClick={handleStartSimulatedCall}
              disabled={loading}
              className="px-4 py-2.5 rounded-lg font-semibold text-sm bg-cyan-500 hover:bg-cyan-400 text-black transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Icons.Phone className="w-4 h-4" />
              <span>{loading ? 'Connecting...' : 'Simulate Incoming Call'}</span>
            </button>
          ) : (
            <>
              <button
                onClick={handleTransfer}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-cyan-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-all"
              >
                Transfer to Aditya
              </button>

              <button
                onClick={handleEndCall}
                disabled={loading}
                className="px-4 py-2 rounded-lg font-semibold text-xs text-white bg-rose-600 hover:bg-rose-500 transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                <Icons.MicOff className="w-4 h-4" />
                <span>End Call & Summarize</span>
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs">
          ⚠️ {error}
        </div>
      )}

      {transferMessage && (
        <div className="p-3 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs">
          📞 {transferMessage}
        </div>
      )}

      {/* Main Screen */}
      {activeCall ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Caller Details Card */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase">Incoming Call</span>
              <span className="text-xs font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded animate-pulse">
                {Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, '0')}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-slate-950 border border-slate-800/80 space-y-2">
              <div className="text-lg font-bold text-white">{activeCall.callerName}</div>
              <div className="text-xs text-cyan-400 font-mono">{activeCall.fromNumber}</div>

              <div className="pt-2 border-t border-slate-800 text-xs text-slate-300 space-y-1">
                <div>
                  <span className="text-slate-400">Received on:</span>{' '}
                  <strong className="text-white">{ownerPhone} (Aditya)</strong>
                </div>
                <div>
                  <span className="text-slate-400">Aditya's Status:</span>{' '}
                  <strong className="text-amber-400">{activeCall.mode || 'Meeting Mode'}</strong>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-cyan-950/20 border border-cyan-800/30 text-xs text-cyan-300 leading-relaxed">
              <strong>Interruption Ready:</strong> Typing or clicking Mic/Record immediately interrupts JARVIS speech so the caller can speak naturally.
            </div>
          </div>

          {/* Live Transcript & Speech Feed */}
          <div className="md:col-span-2 p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between h-[540px]">
            <div className="pb-3 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Live Conversation Transcript</h3>
              <span className="text-xs text-emerald-400 font-medium">Hindi / English / Hinglish</span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
              {transcript.map((t, idx) => {
                const isAssistant = t.role === 'assistant';
                return (
                  <div key={idx} className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}>
                    <div
                      className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm ${
                        isAssistant
                          ? 'bg-slate-800 text-white rounded-tl-none border border-slate-700/60'
                          : 'bg-cyan-600 text-white rounded-tr-none'
                      }`}
                    >
                      <div className="text-[10px] font-semibold opacity-75 mb-0.5">
                        {isAssistant ? 'JARVIS (AI Assistant)' : activeCall.callerName}
                      </div>
                      <p className="leading-relaxed whitespace-pre-wrap">{t.text}</p>
                    </div>
                  </div>
                );
              })}
              {loading && (
                <div className="text-xs text-cyan-400 animate-pulse">
                  JARVIS is thinking...
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input & Voice Controls */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={callerInput}
                  onChange={(e) => {
                    stopAssistantSpeech();
                    setCallerInput(e.target.value);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendTurn()}
                  placeholder="Speak or type as caller (Hindi, English, or Hinglish)..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-cyan-400"
                />

                <button
                  onClick={toggleSpeechRecognition}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                    speechActive
                      ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                  }`}
                  title="Browser Speech Recognition"
                >
                  <Icons.Mic className="w-4 h-4" />
                  <span>{speechActive ? 'Listening...' : 'Mic'}</span>
                </button>

                <button
                  onClick={toggleAudioRecording}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                    recordingAudio
                      ? 'bg-amber-500 text-black border-amber-400 animate-pulse'
                      : 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
                  }`}
                  title="Record raw audio and send directly to Google Gemini"
                >
                  <span>{recordingAudio ? 'Stop & Send' : 'Gemini Audio'}</span>
                </button>

                <button
                  onClick={() => handleSendTurn()}
                  disabled={loading || !callerInput.trim()}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-black transition-colors disabled:opacity-40"
                >
                  Send
                </button>
              </div>

              {/* Sample Quick Phrases */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  'Hello, Aditya hain?',
                  'Mujhe Aditya se project ke baare mein baat karni thi.',
                  'Website ka update lena tha.',
                  'Haan, please callback karwa dijiye.',
                ].map((phrase, i) => (
                  <button
                    key={i}
                    onClick={() => handleSendTurn(phrase)}
                    disabled={loading}
                    className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700/60"
                  >
                    "{phrase}"
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Empty State with Custom Simulator Inputs */
        <div className="p-10 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
            <Icons.Phone className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">No Active Calls</h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto mt-1">
              Incoming webhook or simulated calls to <strong>{ownerPhone}</strong> will appear here in real time.
            </p>
          </div>

          <div className="max-w-md mx-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
            <input
              type="text"
              value={simName}
              onChange={(e) => setSimName(e.target.value)}
              placeholder="Caller name (for test)"
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
            />
            <input
              type="text"
              value={simPhone}
              onChange={(e) => setSimPhone(e.target.value)}
              placeholder="+91 9000000000"
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <button
              onClick={handleStartSimulatedCall}
              disabled={loading}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 text-black transition-all disabled:opacity-50"
            >
              {loading ? 'Connecting...' : 'Test Incoming Call Now'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
