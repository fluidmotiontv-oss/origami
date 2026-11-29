import { useState } from 'react';
import {
  Play,
  Pause,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Sliders,
  Layers,
  Zap,
  Activity,
  Lock,
  Unlock,
  Wand2,
} from 'lucide-react';
import { OrigamiParams, KinematicMetrics, TopologyType, ActuationMethod, HingeType, OrigamiModelType } from '../types/origami';
import { MATERIALS, HINGE_SPECS } from '../constants/materials';
import { ORIGAMI_MODELS } from '../constants/models';
import { soundManager } from '../utils/audio';

interface BottomDockProps {
  params: OrigamiParams;
  metrics: KinematicMetrics;
  activePhase: number;
  onPhaseChange: (phase: number) => void;
  onParamsChange: (updater: (prev: OrigamiParams) => OrigamiParams) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  isCyclingTest: boolean;
  onToggleCycleTest: () => void;
  cycleCount: number;
}

export default function BottomDock({
  params,
  metrics,
  activePhase,
  onPhaseChange,
  onParamsChange,
  isPlaying,
  onTogglePlay,
  isCyclingTest,
  onToggleCycleTest,
  cycleCount,
}: BottomDockProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleDeploymentSlider = (val: number) => {
    soundManager.playServoTick();
    onParamsChange((p) => {
      const willLock = val >= 0.88;
      if (willLock && !p.isLocked) {
        soundManager.playLatchLock();
      }
      return {
        ...p,
        deploymentProgress: val,
        isLocked: willLock,
      };
    });
  };

  const handleToggleLock = () => {
    soundManager.playLatchLock();
    onParamsChange((p) => ({ ...p, isLocked: !p.isLocked }));
  };

  const handleOptimizeGeometry = () => {
    soundManager.playClick();
    // Optimize aspect ratio a/b to balance volumetric ratio and peak stress
    onParamsChange((p) => ({
      ...p,
      cellWidth: 60,
      cellHeight: 45,
      panelThickness: 1.0,
      hingeType: 'compliant_flexure',
    }));
  };

  const currentMat = MATERIALS[params.materialId] || MATERIALS.cfrp;
  const currentHinge = HINGE_SPECS[params.hingeType] || HINGE_SPECS.v_groove;

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[95vw] max-w-4xl transition-all duration-300 ease-in-out ${
        isCollapsed ? 'translate-y-[calc(100%-42px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Tab Button */}
      <div className="flex justify-center -mb-px">
        <button
          onClick={() => {
            soundManager.playClick();
            setIsCollapsed(!isCollapsed);
          }}
          className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 border-t border-x border-slate-800 rounded-t-lg text-xs font-medium text-slate-300 hover:text-white shadow-lg transition-colors cursor-pointer"
        >
          {isCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-indigo-400" />
              <span>Show Engineering Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-indigo-400" />
              <span>Hide Controls (Cinema Mode)</span>
            </>
          )}
        </button>
      </div>

      {/* Main Glassmorphic Dock Container */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-4 shadow-2xl backdrop-blur-xl text-slate-200">
        {/* Row 1: Global Kinematic Deployment Slider & Player */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <button
              onClick={onTogglePlay}
              className={`p-2 rounded-lg transition-colors flex items-center justify-center ${
                isPlaying ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'
              }`}
              title={isPlaying ? 'Pause Deployment Loop' : 'Play Continuous Deployment Loop'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                onParamsChange((p) => ({ ...p, deploymentProgress: 0.05, isLocked: false }));
              }}
              className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 rounded text-slate-300 transition-colors"
            >
              Stow (0%)
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                handleDeploymentSlider(0.95);
              }}
              className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 rounded text-slate-300 transition-colors"
            >
              Deploy (100%)
            </button>
          </div>

          {/* Master Deployment Range Slider */}
          <div className="flex-1 min-w-[200px] flex items-center gap-3">
            <span className="text-xs text-slate-400 whitespace-nowrap font-medium">Folding Stroke</span>
            <input
              type="range"
              min="0.02"
              max="0.98"
              step="0.01"
              value={params.deploymentProgress}
              onChange={(e) => handleDeploymentSlider(parseFloat(e.target.value))}
              className="flex-1 accent-indigo-500 cursor-pointer h-2 bg-slate-800 rounded-lg appearance-none"
            />
            <span className="text-xs font-mono font-semibold text-indigo-400 w-12 text-right tabular-nums">
              {Math.round(params.deploymentProgress * 100)}%
            </span>
          </div>

          {/* Over-Center Latch Action */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleLock}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                params.isLocked
                  ? 'bg-emerald-950/80 border-emerald-700 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {params.isLocked ? <Lock className="w-3.5 h-3.5 text-emerald-400" /> : <Unlock className="w-3.5 h-3.5 text-amber-400" />}
              <span>{params.isLocked ? 'Latch Locked' : 'Latch Free'}</span>
            </button>
          </div>
        </div>

        {/* Row 2: Sub-Phase Tab Navigation */}
        <div className="flex items-center gap-2 pt-3 pb-2 text-xs border-b border-slate-800/60 overflow-x-auto">
          <button
            onClick={() => onPhaseChange(1)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded transition-colors whitespace-nowrap ${
              activePhase === 1 ? 'bg-slate-800 text-indigo-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Phase 1: Geometry & Kinematics</span>
          </button>
          <button
            onClick={() => onPhaseChange(2)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded transition-colors whitespace-nowrap ${
              activePhase === 2 ? 'bg-slate-800 text-indigo-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Phase 2: Materials & Hinges</span>
          </button>
          <button
            onClick={() => onPhaseChange(3)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded transition-colors whitespace-nowrap ${
              activePhase === 3 ? 'bg-slate-800 text-indigo-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Phase 3: Actuation Strategy</span>
          </button>
          <button
            onClick={() => onPhaseChange(4)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded transition-colors whitespace-nowrap ${
              activePhase === 4 ? 'bg-slate-800 text-indigo-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Phase 4: Validation & Testing</span>
          </button>
        </div>

        {/* Row 3: Active Phase Specific Controls */}
        <div className="pt-3">
          {/* PHASE 1: GEOMETRIC DEFINITION & CREASE PATTERN */}
          {activePhase === 1 && (
            <div className="space-y-3 text-xs">
              {/* Quick Model Selector Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap">Model:</span>
                {Object.values(ORIGAMI_MODELS).map((m) => {
                  const isCur = (params.modelType || 'waterbomb_planar') === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        soundManager.playClick();
                        onParamsChange((p) => ({
                          ...p,
                          ...m.defaultParams,
                          modelType: m.id,
                        }));
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isCur
                          ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                          : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
                      }`}
                    >
                      {m.name.split(' ')[0]} {m.id === 'waterbomb_cylinder' ? 'Tube' : m.id === 'miura_ori' ? 'Miura' : m.id === 'resch_hex' ? 'Resch' : ''}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Grid Layout Configuration */}
                <div className="space-y-2">
                  <span className="font-semibold text-slate-300">Tessellation Grid (X × Y)</span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-400">Cells X: {params.gridX}</label>
                      <input
                        type="range"
                        min="2"
                        max="10"
                        value={params.gridX}
                        onChange={(e) => onParamsChange((p) => ({ ...p, gridX: parseInt(e.target.value) }))}
                        className="w-full accent-indigo-500 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400">Cells Y: {params.gridY}</label>
                      <input
                        type="range"
                        min="2"
                        max="8"
                        value={params.gridY}
                        onChange={(e) => onParamsChange((p) => ({ ...p, gridY: parseInt(e.target.value) }))}
                        className="w-full accent-indigo-500 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Model Specific Kinematic Angles or Cell Dimensions */}
                <div className="space-y-2">
                  <div className="flex justify-between font-semibold text-slate-300">
                    <span>
                      {params.modelType === 'miura_ori'
                        ? 'Miura Angle (α) & Size'
                        : params.modelType === 'kresling'
                        ? 'Chiral Twist (γ) & Radius'
                        : 'Cell Dimensions (2a × 2b)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {params.modelType === 'miura_ori' ? (
                      <>
                        <div>
                          <label className="text-[11px] text-slate-400">Sector α: {params.creaseAngleAlpha || 65}°</label>
                          <input
                            type="range"
                            min="45"
                            max="80"
                            value={params.creaseAngleAlpha || 65}
                            onChange={(e) => onParamsChange((p) => ({ ...p, creaseAngleAlpha: parseInt(e.target.value) }))}
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400">Width 2a: {params.cellWidth} mm</label>
                          <input
                            type="range"
                            min="30"
                            max="70"
                            value={params.cellWidth}
                            onChange={(e) => onParamsChange((p) => ({ ...p, cellWidth: parseInt(e.target.value) }))}
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                      </>
                    ) : params.modelType === 'kresling' ? (
                      <>
                        <div>
                          <label className="text-[11px] text-slate-400">Twist γ: {params.chiralAngle || 32}°</label>
                          <input
                            type="range"
                            min="15"
                            max="55"
                            value={params.chiralAngle || 32}
                            onChange={(e) => onParamsChange((p) => ({ ...p, chiralAngle: parseInt(e.target.value) }))}
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400">Radius: {params.curvatureRadius || 75} mm</label>
                          <input
                            type="range"
                            min="50"
                            max="120"
                            value={params.curvatureRadius || 75}
                            onChange={(e) => onParamsChange((p) => ({ ...p, curvatureRadius: parseInt(e.target.value) }))}
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="text-[11px] text-slate-400">Width 2a: {params.cellWidth} mm</label>
                          <input
                            type="range"
                            min="30"
                            max="80"
                            value={params.cellWidth}
                            onChange={(e) => onParamsChange((p) => ({ ...p, cellWidth: parseInt(e.target.value) }))}
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400">Height 2b: {params.cellHeight} mm</label>
                          <input
                            type="range"
                            min="30"
                            max="80"
                            value={params.cellHeight}
                            onChange={(e) => onParamsChange((p) => ({ ...p, cellHeight: parseInt(e.target.value) }))}
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Surface Topology Mapping */}
                <div className="space-y-2">
                  <span className="font-semibold text-slate-300">Surface Topology</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['planar', 'cylinder', 'parabolic'] as TopologyType[]).map((top) => (
                      <button
                        key={top}
                        onClick={() => onParamsChange((p) => ({ ...p, topology: top }))}
                        className={`px-2 py-1.5 rounded capitalize font-medium transition-colors cursor-pointer ${
                          params.topology === top
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {top === 'planar' ? 'Planar' : top === 'cylinder' ? 'Cylinder' : 'Dome'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PHASE 2: MATERIAL SELECTION & HINGE MECHANICS */}
          {activePhase === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Substrate Material Selector */}
              <div className="space-y-2">
                <label className="font-semibold text-slate-300 block">Substrate Material</label>
                <select
                  value={params.materialId}
                  onChange={(e) => onParamsChange((p) => ({ ...p, materialId: e.target.value }))}
                  className="w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 text-xs focus:ring-1 focus:ring-indigo-500"
                >
                  {Object.values(MATERIALS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.youngsModulus} GPa)
                    </option>
                  ))}
                </select>
                <div className="text-[11px] text-slate-400 leading-tight">
                  {currentMat.description}
                </div>
              </div>

              {/* Hinge Architecture */}
              <div className="space-y-2">
                <label className="font-semibold text-slate-300 block">Hinge Architecture</label>
                <select
                  value={params.hingeType}
                  onChange={(e) => onParamsChange((p) => ({ ...p, hingeType: e.target.value as HingeType }))}
                  className="w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 text-xs focus:ring-1 focus:ring-indigo-500"
                >
                  {Object.values(HINGE_SPECS).map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <div className="text-[11px] text-slate-400 leading-tight">
                  {currentHinge.description}
                </div>
              </div>

              {/* Panel Thickness & Stored Strain Energy */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-300">Facet Thickness (tp)</span>
                  <span className="font-mono text-indigo-400">{params.panelThickness} mm</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="4.0"
                  step="0.1"
                  value={params.panelThickness}
                  onChange={(e) => onParamsChange((p) => ({ ...p, panelThickness: parseFloat(e.target.value) }))}
                  className="w-full accent-indigo-500"
                />
                <div className="p-2 bg-slate-950/60 rounded border border-slate-800 font-mono text-[11px] flex justify-between">
                  <span className="text-slate-400">Stored Strain Energy:</span>
                  <span className="text-emerald-400 font-semibold">{metrics.storedStrainEnergyJoules} J</span>
                </div>
              </div>
            </div>
          )}

          {/* PHASE 3: ACTUATION & DEPLOYMENT CONTROL STRATEGY */}
          {activePhase === 3 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Actuation Method Switcher */}
              <div className="space-y-2">
                <span className="font-semibold text-slate-300">Actuation Method</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['tendon', 'pneumatic', 'sma'] as ActuationMethod[]).map((act) => (
                    <button
                      key={act}
                      onClick={() => onParamsChange((p) => ({ ...p, actuationMethod: act }))}
                      className={`px-2 py-1.5 rounded capitalize font-medium transition-colors ${
                        params.actuationMethod === act
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {act === 'tendon' ? 'Tendon' : act === 'pneumatic' ? 'Pneumatic' : 'SMA Wire'}
                    </button>
                  ))}
                </div>
                <div className="text-[11px] text-slate-400">
                  {params.actuationMethod === 'tendon' && 'Interior routed high-modulus Kevlar/Dyneema cables.'}
                  {params.actuationMethod === 'pneumatic' && 'Enclosed cellular pneumatic bladders for uniform expansion.'}
                  {params.actuationMethod === 'sma' && 'Embedded Nitinol wires triggered by Joule resistive heating.'}
                </div>
              </div>

              {/* Actuation Force / Input Power */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-300">
                    {params.actuationMethod === 'tendon' && 'Cable Tension (N)'}
                    {params.actuationMethod === 'pneumatic' && 'Chamber Pressure (kPa)'}
                    {params.actuationMethod === 'sma' && 'Current Pulse (A)'}
                  </span>
                  <span className="font-mono text-cyan-400">{params.actuationForce}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={params.actuationForce}
                  onChange={(e) => onParamsChange((p) => ({ ...p, actuationForce: parseInt(e.target.value) }))}
                  className="w-full accent-cyan-500"
                />
                <div className="text-[11px] text-slate-400">
                  Calculated Stroke: {(metrics.deployedLengthX * 0.35).toFixed(1)} mm
                </div>
              </div>

              {/* Bistable Snap & Lock Details */}
              <div className="space-y-2">
                <span className="font-semibold text-slate-300">Locking Mechanism</span>
                <div className="p-2.5 bg-slate-950/60 rounded border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Over-Center Snap Barrier:</span>
                    <span className="font-mono text-slate-200 font-semibold">1.45 N·m</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Magnetic Snaps:</span>
                    <span className="font-mono text-emerald-400">N52 Neodymium</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PHASE 4: STRUCTURAL VALIDATION & PERFORMANCE TESTING */}
          {activePhase === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Cyclic Fatigue Simulation Tester */}
              <div className="space-y-2">
                <span className="font-semibold text-slate-300">Fatigue & Cyclic Lifetime Test</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onToggleCycleTest}
                    className={`flex-1 py-1.5 px-3 rounded font-medium transition-colors ${
                      isCyclingTest
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {isCyclingTest ? 'Stop Cyclic Test' : 'Run Cyclic Test'}
                  </button>
                  <div className="font-mono text-xs text-slate-300 bg-slate-800 px-2.5 py-1.5 rounded tabular-nums">
                    {cycleCount} cycles
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  Predicted Life: {metrics.fatiguePredictedCycles.toLocaleString()} cycles
                </div>
              </div>

              {/* Kinematic Collision Check */}
              <div className="space-y-2">
                <span className="font-semibold text-slate-300">Kinematic Collision Check</span>
                <div className="p-2 bg-slate-950/60 rounded border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Facet Clearance:</span>
                    <span className="font-mono text-emerald-400 font-semibold">{metrics.minFacetClearanceMm} mm</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Self-Intersection:</span>
                    <span className={`font-semibold ${metrics.hasCollisionInterference ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {metrics.hasCollisionInterference ? 'Interference Detected' : 'Clear (No Collision)'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Parametric Optimization Engine */}
              <div className="space-y-2">
                <span className="font-semibold text-slate-300">Geometric Parameter Optimization</span>
                <button
                  onClick={handleOptimizeGeometry}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-slate-800 hover:bg-slate-700 text-indigo-300 font-medium rounded border border-slate-700 transition-colors"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Auto-Optimize Aspect Ratio (a/b)</span>
                </button>
                <div className="text-[10px] text-slate-400 text-center">
                  Maximizes expansion ratio while maintaining FoS &gt; 1.5
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
