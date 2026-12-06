import { useState, useEffect } from 'react';
import type { SystemSettings } from '../types';
import { getSettings, updateSettings, checkHealth } from '../services/api';

export default function TelephonySettings() {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [health, setHealth] = useState<any>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then(setSettings).catch(() => {});
    checkHealth().then(setHealth).catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    await updateSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (!settings) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Google AI & Free Call Setup</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            100% Free Google Gemini AI + Google Web Speech + Supabase + Android Webhook (no third-party paid telephony)
          </p>
        </div>

        <button
          onClick={handleSave}
          className="px-5 py-2 rounded-lg font-semibold text-sm bg-cyan-500 hover:bg-cyan-400 text-black transition-all"
        >
          {saved ? '✓ Saved!' : 'Save Settings'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Google Free API & System Status */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Free Google API Stack</h3>
            <span className="text-xs text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
              Free Tier Active
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300 font-medium">Google Gemini API</span>
              <span className={health?.geminiConfigured ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                {health?.geminiConfigured ? 'Configured in Server Env' : 'Missing GEMINI_API_KEY'}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300 font-medium">Database Storage</span>
              <span className="text-cyan-400 font-semibold uppercase">
                {health?.database || 'Checking...'}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300 font-medium">Google Chrome / Android Speech</span>
              <span className="text-emerald-400 font-semibold">Built-in (Free)</span>
            </div>

            <div className="p-3.5 rounded-lg bg-cyan-950/20 border border-cyan-800/30 text-slate-300 leading-relaxed space-y-1.5">
              <strong className="text-cyan-400 block">How it works without third-party services:</strong>
              <p>
                1. <strong>Google Gemini API</strong> handles English, Hindi & Hinglish replies, audio understanding (<code className="text-cyan-300">/audio-turn</code>), and post-call summaries.
              </p>
              <p>
                2. <strong>Google Web Speech API</strong> (Chrome/Android) handles live voice input & spoken replies for free.
              </p>
              <p>
                3. <strong>Android Automation (MacroDroid/Tasker)</strong> can call the missed-call webhook below when you reject or miss a call and auto-reply with an SMS containing your assistant link.
              </p>
            </div>
          </div>
        </div>

        {/* Webhook URLs & Notification Email */}
        <div className="space-y-6">
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-white">Your Live Webhook URLs</h3>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Incoming Call Webhook (POST JSON):</span>
                <code className="block p-2 rounded bg-slate-950 text-cyan-400 border border-slate-800 break-all select-all mt-0.5 font-mono">
                  {origin}/api/calls/webhook/incoming
                </code>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Android Missed-Call Webhook (POST JSON):</span>
                <code className="block p-2 rounded bg-slate-950 text-emerald-400 border border-slate-800 break-all select-all mt-0.5 font-mono">
                  {origin}/api/calls/webhook/missed
                </code>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Direct Audio Turn via Google Gemini (POST):</span>
                <code className="block p-2 rounded bg-slate-950 text-slate-300 border border-slate-800 break-all select-all mt-0.5 font-mono">
                  {origin}/api/calls/:id/audio-turn
                </code>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Call Status Webhook (POST):</span>
                <code className="block p-2 rounded bg-slate-950 text-slate-300 border border-slate-800 break-all select-all mt-0.5 font-mono">
                  {origin}/api/calls/webhook/status
                </code>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-white">Owner Alert Preferences</h3>
            <div className="text-xs">
              <label className="block text-slate-300 font-medium mb-1">Owner Notification Label / Email</label>
              <input
                type="email"
                placeholder="aditya@gmail.com"
                value={settings.notification_email || ''}
                onChange={(e) => setSettings({ ...settings, notification_email: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-white focus:outline-none focus:border-cyan-400"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                All urgent & summary alerts are saved automatically in your Call Alerts tab.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
