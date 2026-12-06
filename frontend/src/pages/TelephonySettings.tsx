import { useState, useEffect } from 'react';
import type { SystemSettings } from '../types';
import { getSettings, updateSettings, checkHealth, getProviderStatus } from '../services/api';

export default function TelephonySettings() {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [health, setHealth] = useState<any>(null);
  const [providerStatus, setProviderStatus] = useState<any>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getSettings(), checkHealth(), getProviderStatus()])
      .then(([s, h, p]) => {
        setSettings(s);
        setHealth(h);
        setProviderStatus(p);
      })
      .catch((err) => {
        setError(err?.message || 'Failed to load telephony configuration');
      });
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    try {
      setError(null);
      await updateSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err?.message || 'Failed to save settings');
    }
  };

  if (!settings) {
    return (
      <div className="p-6 max-w-5xl mx-auto text-xs text-slate-400">
        {error ? `⚠️ ${error}` : 'Loading telephony settings...'}
      </div>
    );
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Telephony, Google AI & Webhook Settings</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Provider-independent call routing status, Google Gemini AI, Supabase, and webhook endpoints
          </p>
        </div>

        <button
          onClick={handleSave}
          className="px-5 py-2 rounded-lg font-semibold text-sm bg-cyan-500 hover:bg-cyan-400 text-black transition-all"
        >
          {saved ? '✓ Saved!' : 'Save Settings'}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs">
          ⚠️ {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Provider Connection Status */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Provider Connection Status</h3>
            <span className="text-xs text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
              {providerStatus?.activeProvider || 'google-web-android'}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300 font-medium">Google Gemini AI (Backend)</span>
              <span className={health?.geminiConfigured ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                {health?.geminiConfigured ? 'Connected' : 'Missing GEMINI_API_KEY'}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300 font-medium">Supabase Database</span>
              <span className="text-cyan-400 font-semibold uppercase">
                {health?.database || 'supabase'}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300 font-medium">Google Web Speech & Gemini Audio</span>
              <span className="text-emerald-400 font-semibold">Active (Free)</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300 font-medium">Cellular SIM / Exotel / SIP Carrier</span>
              <span className={providerStatus?.exotelConfigured || providerStatus?.sipConfigured ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                {providerStatus?.exotelConfigured
                  ? 'Exotel Configured'
                  : providerStatus?.sipConfigured
                  ? 'SIP Configured'
                  : 'External Carrier Required for SIM Calls'}
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-cyan-950/20 border border-cyan-800/30 text-slate-300 leading-relaxed space-y-1.5">
              <strong className="text-cyan-400 block">Important Note for Real SIM Calls:</strong>
              <p>
                A browser app cannot intercept ordinary SIM calls by itself. To answer live cellular calls, either configure an Android missed-call automation calling <code className="text-cyan-300">/api/calls/webhook/missed</code> or connect a cloud telephony DID (Exotel / SIP) to <code className="text-cyan-300">/api/calls/webhook/incoming</code>.
              </p>
            </div>
          </div>
        </div>

        {/* Webhook URLs & Alert Preferences */}
        <div className="space-y-6">
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-white">Live Webhook Endpoints</h3>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Exotel Greeting Applet Dynamic URL (GET/HEAD text/plain):</span>
                <code className="block p-2 rounded bg-slate-950 text-cyan-400 border border-slate-800 break-all select-all mt-0.5 font-mono">
                  {origin}/api/calls/exotel/greeting
                </code>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Exotel Passthru / Voicemail Recording Webhook (GET/POST):</span>
                <code className="block p-2 rounded bg-slate-950 text-cyan-400 border border-slate-800 break-all select-all mt-0.5 font-mono">
                  {origin}/api/calls/exotel/passthru
                </code>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Generic Incoming Call Webhook (GET/POST JSON):</span>
                <code className="block p-2 rounded bg-slate-950 text-slate-300 border border-slate-800 break-all select-all mt-0.5 font-mono">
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
              <label className="block text-slate-300 font-medium mb-1">Owner Notification Email Label</label>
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
