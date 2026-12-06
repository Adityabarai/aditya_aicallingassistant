import { useState, useEffect } from 'react';
import type { MemoryItem } from '../types';
import { getMemories, createMemory, deleteMemory } from '../services/api';
import { Icons } from '../components/Icons';

export default function Memory() {
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [category, setCategory] = useState<'Work' | 'Personal' | 'Boundary' | 'Schedule' | 'Preference'>('Work');
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setError(null);
      const data = await getMemories();
      if (Array.isArray(data)) setMemories(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load memories');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async () => {
    if (!key.trim() || !value.trim()) {
      setError('Both Identifier Key and Approved Fact are required.');
      return;
    }
    if (!window.confirm(`Authorize JARVIS to remember "${key.trim()}" for caller conversations?`)) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await createMemory({ category, key: key.trim(), value: value.trim() });
      setKey('');
      setValue('');
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to save memory');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this personal memory rule?')) return;
    try {
      await deleteMemory(id);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete memory');
    }
  };

  const categoryColors = {
    Work: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
    Personal: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
    Boundary: 'text-rose-400 border-rose-500/40 bg-rose-500/10',
    Schedule: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
    Preference: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#00f0ff]/15">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tech text-purple-400">
            <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
            <span>PERSONAL KNOWLEDGE BASE // APPROVED CONTEXT</span>
          </div>
          <h2 className="font-orbitron text-2xl font-black text-slate-100 tracking-wider mt-1">
            AI PERSONAL <span className="text-purple-400 drop-shadow-[0_0_10px_rgba(192,132,252,0.6)]">MEMORY</span>
          </h2>
        </div>

        <div className="hud-panel px-4 py-1.5 flex items-center gap-2 border-purple-500/30 text-xs font-mono-tech">
          <span className="text-slate-400">APPROVED ENGRAMS:</span>
          <span className="text-purple-400 font-bold">{memories.length}</span>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs">
          ⚠️ {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Memory Form */}
        <div className="lg:col-span-5 hud-panel hud-corner p-6 space-y-4 border-purple-500/25 h-fit">
          <div className="flex items-center justify-between pb-3 border-b border-purple-500/15">
            <span className="font-orbitron text-xs font-bold uppercase text-slate-200">
              COMMIT APPROVED FACT
            </span>
            <span className="font-mono-tech text-[10px] text-purple-400">EXPLICIT APPROVAL ONLY</span>
          </div>

          <div className="p-3.5 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-300 font-mono-tech text-xs leading-relaxed">
            🛡️ PRIVACY SHIELD: JARVIS only uses facts you explicitly approve here. Confidential data like passwords, bank accounts, and OTPs are strictly prohibited and never disclosed.
          </div>

          <div className="space-y-3">
            <div>
              <label className="block font-mono-tech text-xs text-slate-400 mb-1">// CATEGORY</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full bg-[#030612] border border-purple-500/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-purple-400"
              >
                <option value="Work">Work & Profession Context</option>
                <option value="Personal">Personal Background</option>
                <option value="Boundary">Boundary / Privacy Rule</option>
                <option value="Schedule">Schedule & Availability</option>
                <option value="Preference">Communication Preference</option>
              </select>
            </div>

            <div>
              <label className="block font-mono-tech text-xs text-slate-400 mb-1">// IDENTIFIER KEY *</label>
              <input
                type="text"
                placeholder='e.g. "Primary Working Hours" or "Client Response Policy"'
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="w-full bg-[#030612] border border-purple-500/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block font-mono-tech text-xs text-slate-400 mb-1">// APPROVED FACT / RULE *</label>
              <textarea
                placeholder="Write the exact rule or fact the AI should remember when speaking to callers..."
                value={value}
                onChange={(e) => setValue(e.target.value)}
                rows={3}
                className="w-full bg-[#030612] border border-purple-500/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-purple-400 resize-none"
              />
            </div>
          </div>

          <button
            onClick={handleAdd}
            disabled={loading || !key.trim() || !value.trim()}
            className="w-full hud-panel py-2.5 rounded-lg font-orbitron font-bold text-xs uppercase tracking-wider text-purple-400 hover:bg-purple-400 hover:text-black transition-all border-purple-400/40 shadow-[0_0_15px_rgba(192,132,252,0.2)] disabled:opacity-40"
          >
            {loading ? 'SAVING...' : 'AUTHORIZE & COMMIT'}
          </button>
        </div>

        {/* Memory Grid */}
        <div className="lg:col-span-7 space-y-3">
          {memories.length === 0 ? (
            <div className="hud-panel p-12 text-center text-slate-500 font-mono-tech text-xs border-purple-500/15">
              // NO APPROVED MEMORIES STORED YET.
            </div>
          ) : (
            memories.map((m) => (
              <div
                key={m.id}
                className="hud-panel p-4 flex items-start justify-between border-purple-500/20 hover:border-purple-400/50 transition-all group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-mono-tech font-bold px-2 py-0.5 rounded border uppercase ${categoryColors[m.category] || categoryColors.Work}`}>
                      {m.category}
                    </span>
                    <span className="font-rajdhani font-bold text-base text-slate-100">{m.key}</span>
                  </div>
                  <p className="font-rajdhani text-sm text-slate-300 pl-1">{m.value}</p>
                  <span className="font-mono-tech text-[10px] text-slate-500 pl-1 block">
                    COMMITTED: {new Date(m.created_at).toLocaleDateString()}
                  </span>
                </div>

                <button
                  onClick={() => handleDelete(m.id)}
                  className="hud-panel p-2 text-rose-400 hover:bg-rose-500/20 border-rose-500/30"
                  title="Delete"
                >
                  <Icons.Trash className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
