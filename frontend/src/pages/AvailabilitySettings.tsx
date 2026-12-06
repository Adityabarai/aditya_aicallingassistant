import { useState, useEffect } from 'react';
import type { SystemSettings, AvailabilityMode } from '../types';
import { getSettings, updateSettings } from '../services/api';

export default function AvailabilitySettings() {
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

  const modes: { id: AvailabilityMode; title: string; desc: string; icon: string }[] = [
    { id: 'Meeting Mode', title: 'Meeting Mode', desc: 'Informs caller Aditya is in a meeting; captures detailed topic and urgency.', icon: '💼' },
    { id: 'Driving Mode', title: 'Driving Mode', desc: 'Mentions Aditya is driving; asks for brief messages or callbacks.', icon: '🚗' },
    { id: 'Busy Mode', title: 'Busy Mode', desc: 'Indicates high focus work session; gathers callback request.', icon: '⏳' },
    { id: 'Personal Mode', title: 'Personal Mode', desc: 'Casual tone for family & friends; takes warm notes.', icon: '👤' },
    { id: 'Do Not Disturb Mode', title: 'Do Not Disturb', desc: 'Politely requests callers to leave a note unless critical emergency.', icon: '⛔' },
    { id: 'Manual Mode', title: 'Manual Only', desc: 'AI answers only if you explicitly transfer or trigger it.', icon: '✋' },
  ];

  if (!settings) return null;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Availability & Phone Number Settings
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Configure your registered mobile number and how AI responds when you are unavailable
          </p>
        </div>

        <button
          onClick={handleSave}
          className="px-5 py-2 rounded-lg font-semibold text-sm bg-cyan-500 hover:bg-cyan-400 text-black transition-all"
        >
          {saved ? '✓ Saved!' : 'Save Changes'}
        </button>
      </div>

      {/* ADITYA'S NUMBER SETUP CARD */}
      <div className="p-5 rounded-xl bg-slate-900 border border-cyan-500/30 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Aditya's Personal Mobile Number</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Enter your mobile number where people call you. The AI assistant uses this to identify your calls.
            </p>
          </div>
          <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded">
            Monitoring Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Your Phone Number (Aditya)
            </label>
            <input
              type="tel"
              value={settings.owner_phone_number || ''}
              onChange={(e) => setSettings({ ...settings, owner_phone_number: e.target.value })}
              placeholder="+91 9876543210"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm font-semibold focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Forwarding Number (For Urgent Calls)
            </label>
            <input
              type="tel"
              value={settings.forwarding_number || ''}
              onChange={(e) => setSettings({ ...settings, forwarding_number: e.target.value })}
              placeholder="+91 9876543210"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        {/* Easy Setup Guide */}
        <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-1.5">
          <div className="font-semibold text-cyan-400">💡 Free Google + Android Setup:</div>
          <p>
            Jab aap busy hon ya call miss karein:
          </p>
          <ul className="list-disc pl-5 space-y-0.5 text-slate-400">
            <li>Android par missed/rejected call par <code className="text-cyan-300 bg-slate-900 px-1 rounded">/api/calls/webhook/missed</code> call karein aur caller ko auto-SMS bhejein.</li>
            <li>Live Voice conversation <strong>Google Gemini AI</strong> + <strong>Google Web Speech</strong> se bina kisi third-party paid service ke chalta hai.</li>
          </ul>
        </div>
      </div>

      {/* Availability Modes */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-white">Select Current Availability Mode</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {modes.map((m) => {
            const active = settings.current_mode === m.id;
            return (
              <div
                key={m.id}
                onClick={() => setSettings({ ...settings, current_mode: m.id })}
                className={`p-4 rounded-xl cursor-pointer transition-all border ${
                  active
                    ? 'border-cyan-500 bg-cyan-950/20 shadow-sm'
                    : 'border-slate-800 hover:border-slate-700 bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{m.icon}</span>
                    <h4 className="font-semibold text-sm text-white">{m.title}</h4>
                  </div>
                  {active && <span className="w-2 h-2 rounded-full bg-cyan-400" />}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{m.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Auto Answer & Timings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <h4 className="text-sm font-semibold text-white">Auto-Answer Timing</h4>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div>
              <div className="text-sm font-medium text-white">Enable Auto-Answer</div>
              <div className="text-xs text-slate-400">AI automatically picks up unanswered calls</div>
            </div>
            <input
              type="checkbox"
              checked={settings.auto_answer_enabled === 'true'}
              onChange={(e) =>
                setSettings({ ...settings, auto_answer_enabled: e.target.checked ? 'true' : 'false' })
              }
              className="w-5 h-5 accent-cyan-500 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Answer Delay (Seconds before AI picks up):
            </label>
            <input
              type="number"
              min="0"
              max="30"
              value={settings.auto_answer_delay_seconds || '5'}
              onChange={(e) => setSettings({ ...settings, auto_answer_delay_seconds: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-cyan-400"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">
              Gives Aditya 5 seconds to answer personally first.
            </span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <h4 className="text-sm font-semibold text-white">Daily Working Hours</h4>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Start Time</label>
              <input
                type="time"
                value={settings.working_hours_start || '09:30'}
                onChange={(e) => setSettings({ ...settings, working_hours_start: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">End Time</label>
              <input
                type="time"
                value={settings.working_hours_end || '19:00'}
                onChange={(e) => setSettings({ ...settings, working_hours_end: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
