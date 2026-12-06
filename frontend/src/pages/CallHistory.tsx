import { useState, useEffect } from 'react';
import type { CallRecord } from '../types';
import { getCalls, deleteCall } from '../services/api';
import { Icons } from '../components/Icons';

export default function CallHistory() {
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [search, setSearch] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCalls = () => {
    setLoading(true);
    setError(null);
    getCalls({
      search: search.trim() || undefined,
      urgency: urgencyFilter !== 'all' ? urgencyFilter : undefined,
    })
      .then((data) => {
        if (Array.isArray(data)) setCalls(data);
      })
      .catch((err) => {
        setError(err?.message || 'Failed to load call history');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCalls();
  }, [search, urgencyFilter]);

  const handleDeleteCall = async (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!window.confirm('Delete this call record permanently?')) return;
    try {
      await deleteCall(id);
      if (selectedCall?.id === id) setSelectedCall(null);
      loadCalls();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete call record');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#00f0ff]/15">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tech text-cyan-400">
            <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
            <span>COMMUNICATIONS ARCHIVE // COMPLETE CALL LOGS</span>
          </div>
          <h2 className="font-orbitron text-2xl font-black text-slate-100 tracking-wider mt-1">
            CALL <span className="text-[#00f0ff] text-cyan-glow">HISTORY</span>
          </h2>
        </div>

        <div className="hud-panel px-4 py-1.5 flex items-center gap-2 border-[#00f0ff]/30 text-xs font-mono-tech">
          <span className="text-slate-400">ARCHIVED RECORDS:</span>
          <span className="text-[#00f0ff] font-bold">{calls.length}</span>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between">
          <span>⚠️ {error}</span>
          <button onClick={loadCalls} className="underline font-semibold">Retry</button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="hud-panel p-4 flex flex-col sm:flex-row gap-3 border-[#00f0ff]/20">
        <input
          type="text"
          placeholder="Search by caller name, phone number, or discussion summary..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-[#00f0ff]"
        />

        <div className="flex gap-2">
          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value)}
            className="bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-200 text-xs font-mono-tech focus:outline-none focus:border-[#00f0ff]"
          >
            <option value="all">ALL URGENCY LEVELS</option>
            <option value="Urgent">URGENT</option>
            <option value="Work-related">WORK-RELATED</option>
            <option value="Personal">PERSONAL</option>
            <option value="General">GENERAL</option>
            <option value="Sales">SALES / MARKETING</option>
            <option value="Suspicious">SUSPICIOUS</option>
          </select>

          <button
            onClick={loadCalls}
            disabled={loading}
            className="hud-panel px-4 py-2 rounded-lg font-mono-tech text-xs font-bold text-[#00f0ff] hover:bg-[#00f0ff]/10 disabled:opacity-50"
          >
            {loading ? 'LOADING...' : 'REFRESH'}
          </button>
        </div>
      </div>

      {/* Calls List */}
      <div className="space-y-3">
        {loading && calls.length === 0 ? (
          <div className="hud-panel p-16 text-center text-cyan-400 font-mono-tech text-xs border-[#00f0ff]/15 animate-pulse">
            // LOADING CALL ARCHIVE...
          </div>
        ) : calls.length === 0 ? (
          <div className="hud-panel p-16 text-center text-slate-500 font-mono-tech text-xs border-[#00f0ff]/15">
            // NO MATCHING CALL RECORDS LOCATED IN DATABASE ARCHIVE.
          </div>
        ) : (
          calls.map((call) => (
            <div
              key={call.id}
              onClick={() => setSelectedCall(call)}
              className="hud-panel p-4.5 border-[#00f0ff]/20 hover:border-[#00f0ff]/60 transition-all cursor-pointer group"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-rajdhani font-bold text-base text-slate-100 group-hover:text-[#00f0ff]">
                      {call.caller_name || 'Unknown Caller'}
                    </span>
                    <span className="font-mono-tech text-xs text-cyan-300">{call.from_number}</span>
                    <span
                      className={`text-[10px] font-mono-tech font-bold px-2 py-0.5 rounded border uppercase ${
                        call.urgency === 'Urgent'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : call.urgency === 'Work-related'
                          ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      {call.urgency}
                    </span>
                  </div>

                  <p className="font-rajdhani text-sm text-slate-300 line-clamp-2">
                    {call.summary || call.purpose || 'Call handled by AI Assistant.'}
                  </p>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <div className="text-right font-mono-tech text-xs space-y-1">
                    <div className="text-slate-400">{new Date(call.created_at).toLocaleString()}</div>
                    <div className="text-slate-500">
                      DURATION: <strong className="text-slate-300">{call.duration_seconds || 0}s</strong> |{' '}
                      {call.callback_requested ? (
                        <span className="text-amber-400 font-bold">CALLBACK REQ</span>
                      ) : (
                        'NO CALLBACK'
                      )}
                    </div>
                  </div>
                  <button
                    onClick={(e) => handleDeleteCall(call.id, e)}
                    className="hud-panel p-2 text-rose-400 hover:bg-rose-500/20 border-rose-500/30"
                    title="Delete call record"
                  >
                    <Icons.Trash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Detailed Call Record Modal */}
      {selectedCall && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="hud-panel hud-corner max-w-2xl w-full max-h-[85vh] flex flex-col border-[#00f0ff]/40 shadow-[0_0_35px_rgba(0,240,255,0.2)]">
            {/* Modal Header */}
            <div className="p-4 border-b border-[#00f0ff]/20 flex items-center justify-between">
              <div>
                <h3 className="font-orbitron font-bold text-sm text-slate-100">
                  CALL DISPATCH RECORD // #{selectedCall.id}
                </h3>
                <span className="font-mono-tech text-xs text-cyan-300">
                  {selectedCall.caller_name} ({selectedCall.from_number})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDeleteCall(selectedCall.id)}
                  className="hud-panel px-3 py-1 font-mono-tech text-xs text-rose-400 hover:bg-rose-500/20 border-rose-500/30"
                >
                  DELETE
                </button>
                <button
                  onClick={() => setSelectedCall(null)}
                  className="hud-panel px-3 py-1 font-mono-tech text-xs text-slate-400 hover:text-white"
                >
                  ✕ CLOSE
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs font-rajdhani">
              {/* Urgency & Status Bar */}
              <div className="grid grid-cols-3 gap-2 font-mono-tech text-center">
                <div className="p-2 rounded bg-[#020510] border border-white/5">
                  <span className="text-slate-400 block text-[10px]">URGENCY:</span>
                  <span className="text-cyan-300 font-bold">{selectedCall.urgency}</span>
                </div>
                <div className="p-2 rounded bg-[#020510] border border-white/5">
                  <span className="text-slate-400 block text-[10px]">DURATION:</span>
                  <span className="text-slate-200 font-bold">{selectedCall.duration_seconds || 0}s</span>
                </div>
                <div className="p-2 rounded bg-[#020510] border border-white/5">
                  <span className="text-slate-400 block text-[10px]">CALLBACK REQ:</span>
                  <span className={selectedCall.callback_requested ? 'text-amber-400 font-bold' : 'text-slate-400'}>
                    {selectedCall.callback_requested ? 'YES' : 'NO'}
                  </span>
                </div>
              </div>

              {/* AI Summary */}
              <div>
                <span className="font-mono-tech text-[10px] text-cyan-400 uppercase tracking-wider block mb-1">
                  // AI EXECUTIVE SUMMARY:
                </span>
                <div className="p-3.5 rounded-lg bg-[#020510]/90 border border-[#00f0ff]/20 text-sm text-slate-200 leading-relaxed">
                  {selectedCall.summary || 'Summary unavailable.'}
                </div>
              </div>

              {/* Action Requested */}
              {selectedCall.action_requested && (
                <div>
                  <span className="font-mono-tech text-[10px] text-amber-400 uppercase tracking-wider block mb-1">
                    // REQUESTED ACTION FOR ADITYA:
                  </span>
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 font-mono-tech text-xs">
                    {selectedCall.action_requested}
                  </div>
                </div>
              )}

              {/* Key Points */}
              {selectedCall.key_points && selectedCall.key_points.length > 0 && (
                <div>
                  <span className="font-mono-tech text-[10px] text-emerald-400 uppercase tracking-wider block mb-1">
                    // KEY DISCUSSION POINTS:
                  </span>
                  <ul className="space-y-1 list-disc pl-4 text-slate-300">
                    {selectedCall.key_points.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Transcript */}
              {selectedCall.transcript && selectedCall.transcript.length > 0 && (
                <div>
                  <span className="font-mono-tech text-[10px] text-slate-400 uppercase tracking-wider block mb-1">
                    // COMPLETE DIALOGUE TRANSCRIPT ({selectedCall.transcript.length} turns):
                  </span>
                  <div className="p-3 rounded-lg bg-[#020510] border border-white/10 space-y-2 max-h-48 overflow-y-auto font-rajdhani text-xs">
                    {selectedCall.transcript.map((t, idx) => (
                      <div key={idx} className="pb-1.5 border-b border-white/5 last:border-none">
                        <span className="font-mono-tech font-bold uppercase text-[10px] text-cyan-300 mr-2">
                          {t.role === 'assistant' ? "ADITYA'S AI:" : `${selectedCall.caller_name}:`}
                        </span>
                        <span className="text-slate-200">{t.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
