import { Volume2, VolumeX, Download, Layers, Box, Shapes } from 'lucide-react';

interface TopNavProps {
  currentModelName: string;
  onOpenModelSelector: () => void;
  activePhase: number;
  onPhaseChange: (phase: number) => void;
  is2DView: boolean;
  onToggle2DView: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenExportModal: () => void;
}

export default function TopNav({
  currentModelName,
  onOpenModelSelector,
  activePhase,
  onPhaseChange,
  is2DView,
  onToggle2DView,
  isMuted,
  onToggleMute,
  onOpenExportModal,
}: TopNavProps) {
  const phases = [
    { id: 1, label: '01. Geometry & Kinematics' },
    { id: 2, label: '02. Materials & Hinges' },
    { id: 3, label: '03. Actuation & Controls' },
    { id: 4, label: '04. Validation & FEA' },
  ];

  return (
    <header className="flex items-center justify-between gap-8 px-6 py-3.5 bg-slate-950/90 border-b border-slate-800/80 backdrop-blur-md shrink-0 z-30">
      {/* Zone 1: Brand title wordmark & Model Selector */}
      <div className="flex items-center gap-3">
        <a href="/" className="text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-white transition-colors">
          Origami Deployable Framework
        </a>
        <button
          onClick={onOpenModelSelector}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-indigo-950/80 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-700/60 rounded-md transition-all shadow-sm cursor-pointer whitespace-nowrap"
          title="Switch Deployable Origami Architecture"
        >
          <Shapes className="w-3.5 h-3.5 text-indigo-400" />
          <span>Model: {currentModelName}</span>
          <span className="text-[10px] text-indigo-400 bg-indigo-900/80 px-1 py-0.2 rounded font-mono">6 Models</span>
        </button>
      </div>

      {/* Zone 2: 4 clean single-line navigation links/tabs */}
      <nav className="hidden md:flex items-center gap-1 bg-slate-900/60 p-1 border border-slate-800/60 rounded-lg">
        {phases.map((phase) => {
          const isActive = activePhase === phase.id;
          return (
            <button
              key={phase.id}
              onClick={() => onPhaseChange(phase.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              {phase.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Primary Action & Utilities */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Toggle 2D CAD vs 3D Viewport */}
        <button
          onClick={onToggle2DView}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-all whitespace-nowrap shrink-0 ${
            is2DView
              ? 'bg-slate-800 text-white border-slate-700'
              : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:text-white hover:bg-slate-800'
          }`}
          title="Toggle between 3D Viewport and 2D Crease Pattern"
        >
          {is2DView ? <Box className="w-3.5 h-3.5 text-indigo-400" /> : <Layers className="w-3.5 h-3.5 text-indigo-400" />}
          <span>{is2DView ? '3D Viewport' : '2D Crease CAD'}</span>
        </button>

        {/* Audio Mute Toggle */}
        <button
          onClick={onToggleMute}
          className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-800/80 rounded-md transition-colors"
          title={isMuted ? 'Unmute Mechanical Audio' : 'Mute Mechanical Audio'}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-slate-300" />}
        </button>

        {/* Export CAD & Engineering Specs */}
        <button
          onClick={onOpenExportModal}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-md shadow-sm transition-all whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Specs</span>
        </button>
      </div>
    </header>
  );
}
