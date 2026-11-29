import { useState, useEffect, useMemo, useRef } from 'react';
import { OrigamiParams, ViewMode, OrigamiModelType } from './types/origami';
import { generateOrigamiGeometry, computeKinematicMetrics } from './utils/origamiMath';
import { ORIGAMI_MODELS } from './constants/models';
import { soundManager } from './utils/audio';
import TopNav from './components/TopNav';
import Viewport3D from './components/Viewport3D';
import CreasePattern2D from './components/CreasePattern2D';
import MetricsOverlay from './components/MetricsOverlay';
import BottomDock from './components/BottomDock';
import ExportModal from './components/ExportModal';
import ModelSelector from './components/ModelSelector';

export default function App() {
  // Core Origami Mechanism State
  const [params, setParams] = useState<OrigamiParams>({
    modelType: 'waterbomb_planar',
    gridX: 6,
    gridY: 4,
    cellWidth: 50,
    cellHeight: 50,
    panelThickness: 1.2,
    topology: 'planar',
    curvatureRadius: 180,
    deploymentProgress: 0.65,
    materialId: 'cfrp',
    hingeType: 'compliant_flexure',
    actuationMethod: 'tendon',
    actuationForce: 65,
    isLocked: false,
    targetFoldAngleDeg: 120,
    creaseAngleAlpha: 65,
    chiralAngle: 32,
  });

  const [activePhase, setActivePhase] = useState<number>(1);
  const [viewMode, setViewMode] = useState<ViewMode>('pbr');
  const [is2DView, setIs2DView] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isCyclingTest, setIsCyclingTest] = useState<boolean>(false);
  const [cycleCount, setCycleCount] = useState<number>(1420);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isModelSelectorOpen, setIsModelSelectorOpen] = useState<boolean>(false);

  // Animation direction ref for folding loop
  const animDirectionRef = useRef<number>(1);
  const cycleCountRef = useRef<number>(1420);

  // Compute 3D geometry & engineering metrics for the active model
  const geoData = useMemo(() => generateOrigamiGeometry(params), [params]);
  const metrics = useMemo(() => computeKinematicMetrics(params, geoData), [params, geoData]);

  // Audio mute handler
  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    soundManager.setMuted(nextMuted);
    if (!nextMuted) {
      soundManager.playClick();
    }
  };

  // Automated deployment oscillation loop
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setParams((prev) => {
        let nextP = prev.deploymentProgress + animDirectionRef.current * 0.012;
        if (nextP >= 0.95) {
          nextP = 0.95;
          animDirectionRef.current = -1;
          if (!prev.isLocked) {
            soundManager.playLatchLock();
          }
        } else if (nextP <= 0.08) {
          nextP = 0.08;
          animDirectionRef.current = 1;
        }

        soundManager.playServoTick();
        return {
          ...prev,
          deploymentProgress: nextP,
          isLocked: nextP >= 0.88,
        };
      });
    }, 40);

    return () => clearInterval(interval);
  }, [isPlaying]);

  // Automated Fatigue Cyclic Testing Simulator
  useEffect(() => {
    if (!isCyclingTest) return;

    const interval = setInterval(() => {
      cycleCountRef.current += 1;
      setCycleCount(cycleCountRef.current);

      setParams((prev) => {
        let nextP = prev.deploymentProgress + animDirectionRef.current * 0.04;
        if (nextP >= 0.92) {
          nextP = 0.92;
          animDirectionRef.current = -1;
        } else if (nextP <= 0.12) {
          nextP = 0.12;
          animDirectionRef.current = 1;
        }
        return {
          ...prev,
          deploymentProgress: nextP,
        };
      });
    }, 50);

    return () => clearInterval(interval);
  }, [isCyclingTest]);

  // Handle switching origami model
  const handleSelectModel = (modelType: OrigamiModelType, defaultParams: Partial<OrigamiParams>) => {
    soundManager.playClick();
    setParams((prev) => ({
      ...prev,
      ...defaultParams,
      modelType,
    }));
  };

  // Handle loading an engineering prototype preset
  const handleApplyPreset = (presetParams: Partial<OrigamiParams>) => {
    soundManager.playClick();
    setParams((prev) => ({
      ...prev,
      ...presetParams,
    }));
  };

  // Sync view mode automatically with active phase
  const handlePhaseChange = (phase: number) => {
    soundManager.playClick();
    setActivePhase(phase);
    if (phase === 4) {
      setViewMode('fea');
    } else if (phase === 3) {
      setViewMode('tendons');
    } else if (phase === 1 && viewMode === 'fea') {
      setViewMode('pbr');
    }
  };

  const currentModelSpec = ORIGAMI_MODELS[params.modelType || 'waterbomb_planar'] || ORIGAMI_MODELS.waterbomb_planar;

  return (
    <div className="relative w-screen h-screen bg-slate-950 overflow-hidden flex flex-col font-sans">
      {/* 3-Zone Top Bar Contract with Model Selector */}
      <TopNav
        currentModelName={currentModelSpec.name}
        onOpenModelSelector={() => {
          soundManager.playClick();
          setIsModelSelectorOpen(true);
        }}
        activePhase={activePhase}
        onPhaseChange={handlePhaseChange}
        is2DView={is2DView}
        onToggle2DView={() => {
          soundManager.playClick();
          setIs2DView(!is2DView);
        }}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenExportModal={() => {
          soundManager.playClick();
          setIsExportModalOpen(true);
        }}
      />

      {/* Main Center Stage: 3D Viewport or 2D CAD View */}
      <main className="relative flex-1 w-full h-full overflow-hidden">
        {is2DView ? (
          <div className="w-full h-full p-4 pb-32">
            <CreasePattern2D params={params} metrics={metrics} onClose={() => setIs2DView(false)} />
          </div>
        ) : (
          <>
            <Viewport3D params={params} viewMode={viewMode} />
            <MetricsOverlay
              params={params}
              metrics={metrics}
              viewMode={viewMode}
              onViewModeChange={(m) => {
                soundManager.playClick();
                setViewMode(m);
              }}
            />
          </>
        )}
      </main>

      {/* Sleek Collapsible Bottom Dock */}
      <BottomDock
        params={params}
        metrics={metrics}
        activePhase={activePhase}
        onPhaseChange={handlePhaseChange}
        onParamsChange={setParams}
        isPlaying={isPlaying}
        onTogglePlay={() => {
          soundManager.playClick();
          setIsPlaying(!isPlaying);
          if (isCyclingTest) setIsCyclingTest(false);
        }}
        isCyclingTest={isCyclingTest}
        onToggleCycleTest={() => {
          soundManager.playClick();
          setIsCyclingTest(!isCyclingTest);
          if (isPlaying) setIsPlaying(false);
        }}
        cycleCount={cycleCount}
      />

      {/* Export Specifications Modal */}
      {isExportModalOpen && (
        <ExportModal
          params={params}
          metrics={metrics}
          onClose={() => setIsExportModalOpen(false)}
        />
      )}

      {/* Model Library & Prototype Presets Modal */}
      {isModelSelectorOpen && (
        <ModelSelector
          currentModel={params.modelType || 'waterbomb_planar'}
          onSelectModel={handleSelectModel}
          onApplyPreset={handleApplyPreset}
          onClose={() => setIsModelSelectorOpen(false)}
        />
      )}
    </div>
  );
}
