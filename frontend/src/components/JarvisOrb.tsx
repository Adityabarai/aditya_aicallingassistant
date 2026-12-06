type OrbStatus = 'idle' | 'listening' | 'processing' | 'speaking';

interface OrbProps {
  status: OrbStatus;
  size?: 'sm' | 'md' | 'lg';
}

const statusConfig: Record<OrbStatus, { label: string; color: string; ringColor: string; coreGlow: string }> = {
  idle: {
    label: 'STANDBY // SYSTEM READY',
    color: 'text-[#00f0ff]',
    ringColor: 'border-[#00f0ff]/40',
    coreGlow: 'from-[#00f0ff]/30 to-[#0044ff]/20',
  },
  listening: {
    label: 'ACOUSTIC RECEPTORS ACTIVE',
    color: 'text-emerald-400',
    ringColor: 'border-emerald-400/70',
    coreGlow: 'from-emerald-400/40 to-cyan-500/30',
  },
  processing: {
    label: 'NEURAL COMPUTATION IN PROGRESS',
    color: 'text-amber-400',
    ringColor: 'border-amber-400/70',
    coreGlow: 'from-amber-400/40 to-orange-500/30',
  },
  speaking: {
    label: 'VOCAL SYNTHESIZER ACTIVE',
    color: 'text-purple-400',
    ringColor: 'border-purple-400/70',
    coreGlow: 'from-purple-400/40 to-blue-500/30',
  },
};

export default function JarvisOrb({ status, size = 'md' }: OrbProps) {
  const current = statusConfig[status];
  const dimension = size === 'sm' ? 'w-40 h-40' : size === 'lg' ? 'w-72 h-72' : 'w-56 h-56';

  return (
    <div className="flex flex-col items-center justify-center select-none py-2">
      {/* Reactor Wrapper */}
      <div className={`relative ${dimension} flex items-center justify-center`}>
        {/* Ambient Outer Halo */}
        <div className="absolute inset-0 rounded-full bg-[#00f0ff]/10 blur-2xl animate-pulse pointer-events-none" />

        {/* Outer Tech Ring with Ticks */}
        <div className="absolute inset-0 rounded-full border border-[#00f0ff]/20 animate-reactor-cw">
          {/* 4 cardinal notch points */}
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-3 bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]" />
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-3 bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]" />
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-3 h-1.5 bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]" />
          <span className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-1.5 bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]" />
        </div>

        {/* Segmented Ring (Rotating counter-clockwise) */}
        <div className="absolute inset-3 rounded-full border-2 border-dashed border-[#00f0ff]/30 animate-reactor-ccw" />

        {/* Geometric Hex Ring */}
        <div className="absolute inset-7 rounded-full border border-[#00aaff]/25 animate-reactor-cw" />

        {/* Dynamic Arc Reactor Core */}
        <div className={`relative w-[65%] h-[65%] rounded-full bg-gradient-to-b ${current.coreGlow} border-2 ${current.ringColor} backdrop-blur-md flex flex-col items-center justify-center shadow-[0_0_35px_rgba(0,240,255,0.4)] animate-core-pulse`}>
          {/* Arc Core Center Icon / Monogram */}
          <div className="relative flex flex-col items-center">
            <span className="font-orbitron font-black text-3xl tracking-widest text-[#00f0ff] text-cyan-glow drop-shadow-[0_0_12px_#00f0ff]">
              J
            </span>
            <span className="font-mono-tech text-[9px] uppercase tracking-widest text-cyan-300/80 -mt-0.5">
              A.I. CORE
            </span>
          </div>

          {/* Concentric Center Ring */}
          <div className="absolute inset-2.5 rounded-full border border-[#00f0ff]/30 pointer-events-none" />
        </div>

        {/* Audio Visualizer Waves (Activated when active) */}
        <div className="absolute -bottom-4 flex items-end justify-center gap-1.5 h-7">
          {[40, 75, 100, 60, 90, 45, 80, 50, 70, 95, 30].map((height, i) => {
            const isActive = status === 'listening' || status === 'speaking';
            return (
              <div
                key={i}
                className="w-1 rounded-full bg-gradient-to-t from-cyan-500 to-[#00f0ff] transition-all duration-150"
                style={{
                  height: isActive ? `${Math.max(6, (height / 100) * 26)}px` : '4px',
                  opacity: isActive ? 1 : 0.25,
                  animation: isActive ? `audio-wave 0.8s ease-in-out infinite alternate ${i * 0.08}s` : 'none',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Futuristic Telemetry Status Readout */}
      <div className="mt-8 text-center space-y-1">
        <div className="flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
          <span className={`font-mono-tech text-xs tracking-widest font-semibold uppercase ${current.color}`}>
            {current.label}
          </span>
        </div>
        <p className="font-mono-tech text-[10px] text-cyan-400/50 uppercase tracking-widest">
          FREQ: 432.08 MHz // HARMONICS STABLE
        </p>
      </div>
    </div>
  );
}
