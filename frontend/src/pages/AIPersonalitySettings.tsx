import { useState, useEffect } from 'react';
import type { SystemSettings } from '../types';
import { getSettings, updateSettings } from '../services/api';

export default function AIPersonalitySettings() {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then(setSettings).catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    await updateSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (!settings) return null;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">AI Greeting & Voice Personality</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Customize what the AI assistant says when callers dial Aditya's number
          </p>
        </div>

        <button
          onClick={handleSave}
          className="px-5 py-2 rounded-lg font-semibold text-sm bg-cyan-500 hover:bg-cyan-400 text-black transition-all"
        >
          {saved ? '✓ Saved!' : 'Save Changes'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left 2 cols: Form */}
        <div className="md:col-span-2 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-base font-semibold text-white">Call Answering Greeting</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Your Name (Owner)
              </label>
              <input
                type="text"
                value={settings.owner_name || 'Aditya'}
                onChange={(e) => setSettings({ ...settings, owner_name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Your Profession & Context (Helps AI explain to callers)
              </label>
              <input
                type="text"
                value={settings.owner_profession || 'Software Engineer & Tech Entrepreneur'}
                onChange={(e) => setSettings({ ...settings, owner_profession: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                AI Spoken Greeting (When Aditya does not answer)
              </label>
              <textarea
                rows={3}
                value={
                  settings.introduction_greeting ||
                  'Hello! Namaste! Aapne Aditya ko call kiya hai. Aditya filhaal available nahi hain, lekin main unka personal AI Calling Assistant hoon.\n\nBatayiye, aap kaun bol rahe hain aur kis silsile mein call kiya hai? Main aapka message Aditya tak pahuncha dunga. Dhanyavaad!'
                }
                onChange={(e) => setSettings({ ...settings, introduction_greeting: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm leading-relaxed focus:outline-none focus:border-cyan-400"
              />
              <span className="text-xs text-slate-400 mt-1 block">
                The AI speaks this immediately when the call connects.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Primary Conversational Language
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'Hinglish', label: 'Hinglish (Natural Mix)' },
                  { id: 'English', label: 'English' },
                  { id: 'Hindi', label: 'Hindi (शुद्ध हिन्दी)' },
                ].map((lang) => {
                  const active = settings.preferred_language === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setSettings({ ...settings, preferred_language: lang.id as any })}
                      className={`p-2.5 rounded-lg text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right col: Clear Rules */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-base font-semibold text-white">Assistant Behavior Rules</h3>

          <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <strong className="text-emerald-400 block font-semibold">1. Always Identifies As Assistant</strong>
              <p>The AI never pretends to be Aditya. It clearly informs callers: "Main Aditya ka AI assistant baat kar raha hoon."</p>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <strong className="text-rose-400 block font-semibold">2. Never Shares Passwords/OTPs</strong>
              <p>Strictly refuses to share confidential info, OTPs, or financial details with any caller.</p>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <strong className="text-cyan-400 block font-semibold">3. Takes Messages & Summarizes</strong>
              <p>Asks for caller name, reason for calling, and if they need a callback, then logs it in your dashboard.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
