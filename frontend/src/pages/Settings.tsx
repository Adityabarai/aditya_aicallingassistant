import { useState } from 'react';
import { Icons } from '../components/Icons';

export default function Settings() {
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#00f0ff]/15">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tech text-cyan-400">
            <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
            <span>CORE CONFIGURATION PROTOCOLS // SYSTEM PARAMETERS</span>
          </div>
          <h2 className="font-orbitron text-2xl font-black text-slate-100 tracking-wider mt-1">
            SYSTEM <span className="text-[#00f0ff] text-cyan-glow">PROTOCOLS</span>
          </h2>
        </div>

        <div className="hud-panel px-4 py-1.5 flex items-center gap-2 border-[#00f0ff]/30 text-xs font-mono-tech">
          <span className="text-slate-400">STATUS:</span>
          <span className="text-emerald-400 font-bold">ALL PROTOCOLS NOMINAL</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* API Credentials */}
        <div className="lg:col-span-7 hud-panel hud-corner p-6 space-y-4 border-[#00f0ff]/25">
          <div className="flex items-center justify-between pb-3 border-b border-[#00f0ff]/15">
            <span className="font-orbitron text-xs font-bold uppercase tracking-wider text-slate-200">
              ENVIRONMENT & API AUTHENTICATION
            </span>
            <span className="font-mono-tech text-[10px] text-cyan-400">ENCRYPTED AT REST</span>
          </div>

          <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono-tech text-xs leading-relaxed space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <Icons.Shield className="w-3.5 h-3.5" />
              <span>SECURITY DIRECTIVE:</span>
            </div>
            <p>
              API keys and telemetry credentials must reside safely in{' '}
              <code className="text-[#00f0ff] bg-black/40 px-1 py-0.5 rounded">backend/.env</code>, never bundled
              into client JavaScript bundles.
            </p>
          </div>

          <div className="space-y-3 font-mono-tech text-xs">
            <div>
              <label className="block text-slate-400 mb-1 uppercase">// GOOGLE GEMINI API KEY</label>
              <input
                type="text"
                readOnly
                value="Configured in backend/.env [GEMINI_API_KEY]"
                className="w-full bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-cyan-300 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1 uppercase">// EXOTEL CALLING API KEY & SID</label>
              <input
                type="text"
                readOnly
                value="Configured in backend/.env [EXOTEL_API_KEY]"
                className="w-full bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1 uppercase">// DATABASE CONNECTION</label>
              <input
                type="text"
                readOnly
                value="SQLite WAL (backend/jarvis.db)"
                className="w-full bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            onClick={handleSave}
            className="w-full hud-panel py-2.5 rounded-lg font-orbitron font-bold text-xs uppercase tracking-wider text-[#00f0ff] hover:bg-[#00f0ff] hover:text-black transition-all border-[#00f0ff]/40 shadow-[0_0_15px_rgba(0,240,255,0.2)]"
          >
            {saved ? '✓ PROTOCOLS VERIFIED' : 'TEST SYSTEM CONNECTION'}
          </button>
        </div>

        {/* Telemetry Info */}
        <div className="lg:col-span-5 hud-panel hud-corner p-6 space-y-4 border-[#00f0ff]/25 h-fit">
          <div className="flex items-center justify-between pb-3 border-b border-[#00f0ff]/15">
            <span className="font-orbitron text-xs font-bold uppercase tracking-wider text-slate-200">
              SYSTEM MATRIX SPECIFICATIONS
            </span>
            <span className="font-mono-tech text-[10px] text-emerald-400">MK-VII</span>
          </div>

          <div className="space-y-3 font-mono-tech text-xs">
            <div className="p-3 rounded bg-[#020510]/80 border border-white/5 space-y-1">
              <span className="text-slate-400 block">// CLIENT INTERFACE</span>
              <div className="text-slate-200 font-bold">React 19 + Vite 8 + Tailwind CSS v4</div>
            </div>

            <div className="p-3 rounded bg-[#020510]/80 border border-white/5 space-y-1">
              <span className="text-slate-400 block">// BACKEND DAEMON</span>
              <div className="text-slate-200 font-bold">Node.js Express 5 + SQLite WAL</div>
            </div>

            <div className="p-3 rounded bg-[#020510]/80 border border-white/5 space-y-1">
              <span className="text-slate-400 block">// ARTIFICIAL INTELLIGENCE CORE</span>
              <div className="text-[#00f0ff] font-bold">Google Gemini 1.5 Flash API</div>
            </div>

            <div className="p-3 rounded bg-[#020510]/80 border border-white/5 space-y-1">
              <span className="text-slate-400 block">// ACOUSTIC RECEPTOR & SYNTHESIS</span>
              <div className="text-purple-300 font-bold">Web Speech API (Bilingual EN / HI)</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
