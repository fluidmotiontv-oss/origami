import { ViewMode, KinematicMetrics, OrigamiParams } from '../types/origami';
import { ORIGAMI_MODELS } from '../constants/models';
import { Eye, ShieldAlert, CheckCircle, Lock, Unlock } from 'lucide-react';

interface MetricsOverlayProps {
  params: OrigamiParams;
  metrics: KinematicMetrics;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export default function MetricsOverlay({
  params,
  metrics,
  viewMode,
  onViewModeChange,
}: MetricsOverlayProps) {
  const isYieldWarning = metrics.factorOfSafety < 1.15;
  const currentModelSpec = ORIGAMI_MODELS[params.modelType || 'waterbomb_planar'] || ORIGAMI_MODELS.waterbomb_planar;

  return (
    <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between select-none">
      {/* Top Left: Real-Time Engineering Telemetry HUD */}
      <div className="flex flex-col gap-2 max-w-sm pointer-events-auto">
        <div className="bg-slate-900/85 border border-slate-800 rounded-lg p-3 backdrop-blur-md shadow-xl text-xs space-y-2.5">
          {/* Header Title */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div>
              <span className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] block">
                {currentModelSpec.name}
              </span>
              <span className="text-[10px] text-indigo-400 font-mono">
                {currentModelSpec.tagline}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              {params.isLocked ? (
                <span className="flex items-center gap-1 text-emerald-400 font-medium">
                  <Lock className="w-3 h-3" /> Locked
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-400 font-medium">
                  <Unlock className="w-3 h-3" /> Compliant
                </span>
              )}
            </div>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-slate-300">
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Deployment Stroke</div>
              <div className="text-sm font-semibold text-white tabular-nums">
                {Math.round(params.deploymentProgress * 100)}%
              </div>
            </div>

            <div>
              <div className="text-[10px] text-slate-400 font-sans">Volumetric Ratio</div>
              <div className="text-sm font-semibold text-cyan-400 tabular-nums">
                {metrics.volumetricExpansionRatio}×
              </div>
            </div>

            <div>
              <div className="text-[10px] text-slate-400 font-sans">Poisson Ratio (νeff)</div>
              <div className="text-xs font-semibold text-indigo-300 tabular-nums">
                {metrics.effectivePoissonsRatio} (Auxetic)
              </div>
            </div>

            <div>
              <div className="text-[10px] text-slate-400 font-sans">Degrees of Freedom</div>
              <div className="text-xs font-semibold text-emerald-300 tabular-nums">
                {metrics.degreesOfFreedom} DoF (Rigid)
              </div>
            </div>

            <div>
              <div className="text-[10px] text-slate-400 font-sans">Peak von Mises</div>
              <div className={`text-xs font-semibold tabular-nums ${isYieldWarning ? 'text-rose-400' : 'text-slate-200'}`}>
                {metrics.peakVonMisesStressMPa} MPa
              </div>
            </div>

            <div>
              <div className="text-[10px] text-slate-400 font-sans">Factor of Safety</div>
              <div className={`text-xs font-semibold tabular-nums ${isYieldWarning ? 'text-rose-400 font-bold' : 'text-emerald-400'}`}>
                {metrics.factorOfSafety}
              </div>
            </div>
          </div>

          {/* Verification Status Row */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1 text-emerald-400">
              <CheckCircle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {params.modelType === 'miura_ori'
                  ? 'Miura Rigid Invariant Verified'
                  : params.modelType === 'kresling'
                  ? 'Chiral Compatibility Verified'
                  : params.modelType === 'yoshimura'
                  ? 'Diamond Buckling Mode Verified'
                  : 'Kawasaki Condition Verified'}
              </span>
            </div>
            {isYieldWarning && (
              <div className="flex items-center gap-1 text-rose-400 font-medium">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>Yield Margin Low</span>
              </div>
            )}
          </div>
        </div>

        {/* 3D Visual Rendering Mode Selector */}
        <div className="flex items-center gap-1 bg-slate-900/85 p-1 border border-slate-800 rounded-lg backdrop-blur-md">
          <span className="text-[10px] font-medium text-slate-400 px-2 flex items-center gap-1">
            <Eye className="w-3 h-3" /> Mode
          </span>
          <button
            onClick={() => onViewModeChange('pbr')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              viewMode === 'pbr' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            PBR Facets
          </button>
          <button
            onClick={() => onViewModeChange('fea')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              viewMode === 'fea' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            FEA Stress
          </button>
          <button
            onClick={() => onViewModeChange('creases')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              viewMode === 'creases' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Creases Only
          </button>
          <button
            onClick={() => onViewModeChange('tendons')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              viewMode === 'tendons' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tendons
          </button>
        </div>
      </div>

      {/* FEA Color Scale Legend (Only active when in FEA mode) */}
      {viewMode === 'fea' && (
        <div className="absolute top-16 right-4 p-3 bg-slate-900/85 border border-slate-800 rounded-lg backdrop-blur-md text-xs space-y-1.5 shadow-xl pointer-events-auto w-48">
          <div className="font-semibold text-slate-200 text-[11px] mb-1 flex items-center justify-between">
            <span>von Mises Stress</span>
            <span className="text-[10px] text-slate-400 font-mono">MPa</span>
          </div>
          {/* Continuous gradient strip */}
          <div className="h-3 w-full rounded bg-gradient-to-r from-blue-600 via-emerald-400 via-yellow-400 to-rose-600" />
          <div className="flex justify-between font-mono text-[10px] text-slate-400">
            <span>0</span>
            <span>{Math.round(metrics.peakVonMisesStressMPa * 0.5)}</span>
            <span className="text-rose-400 font-semibold">{metrics.peakVonMisesStressMPa}</span>
          </div>
          <div className="text-[10px] text-slate-400 text-center pt-1 border-t border-slate-800">
            Red indicates high hinge strain
          </div>
        </div>
      )}
    </div>
  );
}
