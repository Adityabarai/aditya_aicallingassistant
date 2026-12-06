import { Icons } from '../components/Icons';

export default function History() {
  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#00f0ff]/15">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tech text-cyan-400">
            <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
            <span>SESSION ARCHIVES // COGNITIVE INTERACTION LOGS</span>
          </div>
          <h2 className="font-orbitron text-2xl font-black text-slate-100 tracking-wider mt-1">
            SESSION <span className="text-[#00f0ff] text-cyan-glow">LOGS</span>
          </h2>
        </div>

        <div className="hud-panel px-4 py-1.5 flex items-center gap-2 border-[#00f0ff]/30 text-xs font-mono-tech">
          <span className="text-slate-400">STATUS:</span>
          <span className="text-[#00f0ff] font-bold">READY</span>
        </div>
      </div>

      <div className="hud-panel hud-corner p-12 text-center border-[#00f0ff]/20 space-y-3">
        <div className="w-12 h-12 rounded-full bg-[#00f0ff]/10 border border-[#00f0ff]/30 flex items-center justify-center mx-auto text-[#00f0ff]">
          <Icons.History className="w-6 h-6" />
        </div>
        <h3 className="font-orbitron text-sm font-bold uppercase text-slate-200">
          AUTOMATIC SESSION ARCHIVING ACTIVE
        </h3>
        <p className="font-rajdhani text-sm text-slate-400 max-w-md mx-auto">
          All conversation turns, acoustic transcriptions, and call preview summaries are automatically indexed and committed to the local SQLite database.
        </p>
        <span className="inline-block font-mono-tech text-[11px] text-cyan-400 bg-[#00f0ff]/10 px-3 py-1 rounded border border-[#00f0ff]/25 mt-2">
          TABLE: conversations & call_logs // 100% PERSISTENT
        </span>
      </div>
    </div>
  );
}
