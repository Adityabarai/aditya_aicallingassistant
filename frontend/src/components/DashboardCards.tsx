import React from 'react';
import { Icons } from './Icons';

interface DashboardCardsProps {
  tasks: number;
  reminders: number;
  contacts: number;
  memories: number;
}

interface StatCardProps {
  title: string;
  code: string;
  value: number;
  icon: React.FC<{ className?: string }>;
  accent: 'cyan' | 'amber' | 'blue' | 'purple';
  status: string;
}

const colorMap = {
  cyan: {
    border: 'border-[#00f0ff]/30 hover:border-[#00f0ff]/80',
    text: 'text-[#00f0ff]',
    glow: 'shadow-[0_0_20px_rgba(0,240,255,0.15)]',
    bg: 'bg-[#00f0ff]/10',
    bar: 'from-[#00f0ff] to-cyan-300',
  },
  amber: {
    border: 'border-amber-400/30 hover:border-amber-400/80',
    text: 'text-amber-400',
    glow: 'shadow-[0_0_20px_rgba(251,191,36,0.15)]',
    bg: 'bg-amber-400/10',
    bar: 'from-amber-400 to-yellow-300',
  },
  blue: {
    border: 'border-blue-400/30 hover:border-blue-400/80',
    text: 'text-blue-400',
    glow: 'shadow-[0_0_20px_rgba(96,165,250,0.15)]',
    bg: 'bg-blue-400/10',
    bar: 'from-blue-500 to-cyan-400',
  },
  purple: {
    border: 'border-purple-400/30 hover:border-purple-400/80',
    text: 'text-purple-400',
    glow: 'shadow-[0_0_20px_rgba(192,132,252,0.15)]',
    bg: 'bg-purple-400/10',
    bar: 'from-purple-500 to-pink-400',
  },
};

function StatCard({ title, code, value, icon: Icon, accent, status }: StatCardProps) {
  const theme = colorMap[accent];

  return (
    <div className={`hud-panel hud-corner p-4 transition-all duration-300 hover:-translate-y-0.5 ${theme.border} ${theme.glow} flex flex-col justify-between group`}>
      {/* Top row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-md ${theme.bg} flex items-center justify-center border border-white/10`}>
            <Icon className={`w-4 h-4 ${theme.text}`} />
          </div>
          <div>
            <h4 className="font-orbitron font-bold text-xs uppercase tracking-wider text-slate-200">
              {title}
            </h4>
            <span className="font-mono-tech text-[10px] text-slate-400 tracking-widest block">
              {code}
            </span>
          </div>
        </div>

        <span className={`text-[10px] font-mono-tech font-bold uppercase px-2 py-0.5 rounded border border-white/10 ${theme.bg} ${theme.text}`}>
          {status}
        </span>
      </div>

      {/* Value */}
      <div className="my-3 flex items-baseline justify-between">
        <span className={`font-orbitron text-3xl font-black ${theme.text} tracking-tight drop-shadow-[0_0_10px_currentColor]`}>
          {value.toString().padStart(2, '0')}
        </span>
        <span className="font-mono-tech text-[11px] text-slate-400">
          RECORDS LOGGED
        </span>
      </div>

      {/* Mini Progress Bar */}
      <div className="w-full bg-slate-900/80 rounded-full h-1 overflow-hidden">
        <div
          className={`h-full bg-gradient-to-r ${theme.bar} transition-all duration-500`}
          style={{ width: `${Math.min(100, Math.max(15, value * 20))}%` }}
        />
      </div>
    </div>
  );
}

export default function DashboardCards({ tasks, reminders, contacts, memories }: DashboardCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="Directives"
        code="DIR // TASKS"
        value={tasks}
        icon={Icons.Tasks}
        accent="cyan"
        status="ACTIVE"
      />
      <StatCard
        title="Alert Chrono"
        code="ALR // REMIND"
        value={reminders}
        icon={Icons.Reminders}
        accent="amber"
        status="TIMED"
      />
      <StatCard
        title="Directory"
        code="DIR // COMMS"
        value={contacts}
        icon={Icons.Contacts}
        accent="blue"
        status="SYNCED"
      />
      <StatCard
        title="Engrams"
        code="MEM // NEURAL"
        value={memories}
        icon={Icons.Memory}
        accent="purple"
        status="INDEXED"
      />
    </div>
  );
}
