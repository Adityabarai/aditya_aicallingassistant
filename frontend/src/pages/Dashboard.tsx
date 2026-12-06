import { useEffect, useState } from 'react';
import type { CallRecord, SystemSettings } from '../types';
import { getCalls, getLiveCalls, getSettings, updateSettings, simulateIncomingCall } from '../services/api';
import { Icons } from '../components/Icons';

interface DashboardProps {
  onNavigate: (page: any) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [liveCalls, setLiveCalls] = useState<any[]>([]);
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const loadData = () => {
    Promise.all([getSettings(), getCalls(), getLiveCalls()])
      .then(([s, c, l]) => {
        setApiError(null);
        setSettings(s);
        if (s?.owner_phone_number) setPhoneInput(s.owner_phone_number);
        if (Array.isArray(c)) setCalls(c);
        if (Array.isArray(l)) setLiveCalls(l);
      })
      .catch((err) => {
        setApiError(err?.message || 'Unable to reach backend API');
      });
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleSavePhone = async () => {
    if (!phoneInput.trim() || !settings) return;
    await updateSettings({ owner_phone_number: phoneInput.trim() });
    setSettings((prev) => (prev ? { ...prev, owner_phone_number: phoneInput.trim() } : null));
    setIsEditingPhone(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleModeChange = async (newMode: string) => {
    if (!settings) return;
    await updateSettings({ current_mode: newMode as any });
    setSettings((prev) => (prev ? { ...prev, current_mode: newMode as any } : null));
  };

  const handleToggleAutoAnswer = async () => {
    if (!settings) return;
    const newVal = settings.auto_answer_enabled === 'true' ? 'false' : 'true';
    await updateSettings({ auto_answer_enabled: newVal });
    setSettings((prev) => (prev ? { ...prev, auto_answer_enabled: newVal } : null));
  };

  const handleSimulateCall = async () => {
    setLoading(true);
    try {
      await simulateIncomingCall({
        fromNumber: '+91 9000000000',
        callerName: 'Test Caller',
      });
      onNavigate('live-calls');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const totalCalls = calls.length;
  const urgentCalls = calls.filter((c) => c.urgency === 'Urgent').length;
  const todayCalls = calls.filter((c) => {
    const callDate = new Date(c.created_at).toDateString();
    return callDate === new Date().toDateString();
  });

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Top Welcome & Test Call Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Aditya's AI Call Assistant
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Automatic answering & message management for your incoming phone calls
          </p>
        </div>

        <button
          onClick={handleSimulateCall}
          disabled={loading}
          className="px-4 py-2.5 rounded-lg font-semibold text-sm bg-cyan-500 hover:bg-cyan-400 text-black transition-all shadow flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Icons.Phone className="w-4 h-4" />
          <span>{loading ? 'Starting...' : 'Test Incoming Call (Simulate)'}</span>
        </button>
      </div>

      {apiError && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-3">
          <span>⚠️ Backend connection error: {apiError}</span>
          <button onClick={loadData} className="px-2.5 py-1 rounded bg-rose-500/30 hover:bg-rose-500/50 text-white font-semibold">
            Retry
          </button>
        </div>
      )}

      {/* PRIMARY CARD: Aditya's Registered Phone Number */}
      <div className="p-5 rounded-xl bg-slate-900 border border-cyan-500/30 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Icons.Phone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-cyan-400 uppercase tracking-wide">
                Aditya's Registered Phone Number
              </div>
              {isEditingPhone ? (
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+91 9876543210"
                    className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-white text-base font-semibold focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={handleSavePhone}
                    className="px-3 py-1 rounded bg-cyan-500 text-black text-xs font-bold hover:bg-cyan-400"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setIsEditingPhone(false)}
                    className="px-2.5 py-1 text-slate-400 hover:text-white text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-xl font-bold text-white">
                    {settings?.owner_phone_number || '+91 9876543210'}
                  </span>
                  <button
                    onClick={() => setIsEditingPhone(true)}
                    className="text-xs text-cyan-400 hover:text-cyan-300 underline font-medium"
                  >
                    Change Number
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>AI Call Answering Active</span>
          </div>
        </div>

        {saveSuccess && (
          <div className="text-xs text-emerald-400 font-medium bg-emerald-500/10 p-2 rounded">
            ✓ Aditya's phone number updated successfully! AI will monitor this number.
          </div>
        )}

        {/* Clear Hindi/English explanation of how it works */}
        <div className="pt-2 border-t border-slate-800 text-xs text-slate-300 leading-relaxed space-y-1">
          <p>
            <strong>Kaise kaam karta hai:</strong> Jab koi is number par call karega aur aap (Aditya) available nahi honge, to AI call answer karke bolega:
          </p>
          <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-cyan-300 italic whitespace-pre-line">
            "{settings?.introduction_greeting || 'Hello! Namaste! Aapne Aditya ko call kiya hai. Aditya filhaal available nahi hain, lekin main unka personal AI Calling Assistant hoon.\n\nBatayiye, aap kaun bol rahe hain aur kis silsile mein call kiya hai? Main aapka message Aditya tak pahuncha dunga. Dhanyavaad!'}"
          </div>
        </div>
      </div>

      {/* Availability Mode & Auto-Answer Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Modes */}
        <div className="md:col-span-2 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Current Availability Mode</h3>
            <span className="text-xs text-amber-400 font-medium">Active: {settings?.current_mode || 'Meeting Mode'}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              { id: 'Meeting Mode', label: 'Meeting', icon: '💼' },
              { id: 'Driving Mode', label: 'Driving', icon: '🚗' },
              { id: 'Busy Mode', label: 'Busy', icon: '⏳' },
              { id: 'Personal Mode', label: 'Personal', icon: '👤' },
              { id: 'Do Not Disturb Mode', label: 'Do Not Disturb', icon: '⛔' },
              { id: 'Manual Mode', label: 'Manual Only', icon: '✋' },
            ].map((m) => {
              const active = settings?.current_mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => handleModeChange(m.id)}
                  className={`p-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all border ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <span>{m.icon}</span>
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Auto Answer Toggle */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-3">
          <h3 className="text-sm font-semibold text-white">Auto-Answer Settings</h3>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-slate-200">
                {settings?.auto_answer_enabled === 'true' ? 'Auto-Answer ON' : 'Auto-Answer OFF'}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Delay: {settings?.auto_answer_delay_seconds || 5}s before AI answers
              </div>
            </div>

            <button
              onClick={handleToggleAutoAnswer}
              className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                settings?.auto_answer_enabled === 'true' ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings?.auto_answer_enabled === 'true' ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="text-xs text-slate-400 pt-2 border-t border-slate-800">
            Gives you 5s to pick up first. If unanswered, AI assistant takes over.
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Calls Logged', value: totalCalls, color: 'text-cyan-400', icon: Icons.Phone },
          { label: 'Urgent Calls', value: urgentCalls, color: 'text-rose-400', icon: Icons.AlertTriangle },
          { label: 'Handled Today', value: todayCalls.length, color: 'text-emerald-400', icon: Icons.Check },
          { label: 'Active Live Calls', value: liveCalls.length, color: 'text-amber-400', icon: Icons.Activity },
        ].map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>{card.label}</span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div className={`text-2xl font-bold ${card.color} mt-2`}>
                {card.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Calls Section */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Recent Call Summaries</h3>
          <button
            onClick={() => onNavigate('history')}
            className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
          >
            View All Calls →
          </button>
        </div>

        <div className="space-y-3">
          {calls.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              No calls logged yet. Click "Test Incoming Call" above to try it.
            </div>
          ) : (
            calls.slice(0, 4).map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-lg bg-slate-950 border border-slate-800/80 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white">
                        {c.caller_name || c.from_number}
                      </span>
                      <span className="text-xs text-slate-400">{c.from_number}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                          c.urgency === 'Urgent'
                            ? 'bg-rose-500/20 text-rose-300'
                            : c.urgency === 'Work-related'
                            ? 'bg-blue-500/20 text-blue-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {c.urgency}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-normal">
                      {c.summary || c.purpose || 'Call handled by AI Assistant.'}
                    </p>
                  </div>

                  <span className="text-[11px] text-slate-400 flex-shrink-0">
                    {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
