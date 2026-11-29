import { OrigamiModelType, OrigamiParams } from '../types/origami';
import { ORIGAMI_MODELS, ENGINEERING_PRESETS } from '../constants/models';
import { soundManager } from '../utils/audio';
import { X, Sparkles, Check, ChevronRight } from 'lucide-react';

interface ModelSelectorProps {
  currentModel: OrigamiModelType;
  onSelectModel: (modelType: OrigamiModelType, defaultParams: Partial<OrigamiParams>) => void;
  onApplyPreset: (params: Partial<OrigamiParams>) => void;
  onClose: () => void;
}

export default function ModelSelector({
  currentModel,
  onSelectModel,
  onApplyPreset,
  onClose,
}: ModelSelectorProps) {
  const models = Object.values(ORIGAMI_MODELS);

  const handleModelClick = (model: (typeof models)[0]) => {
    soundManager.playClick();
    onSelectModel(model.id, model.defaultParams);
  };

  const handlePresetClick = (preset: (typeof ENGINEERING_PRESETS)[0]) => {
    soundManager.playClick();
    onApplyPreset(preset.params);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <span>Deployable Origami Model Library</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select an origami kinematic architecture or choose a pre-configured aerospace / biomedical mechanism
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Section 1: Real-World Engineering Presets */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Real-World Engineering Prototypes</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ENGINEERING_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => handlePresetClick(preset)}
                  className="flex flex-col text-left p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-indigo-500/80 hover:bg-slate-800/40 transition-all cursor-pointer group"
                >
                  <div className="text-xs font-semibold text-slate-200 group-hover:text-indigo-300 transition-colors flex items-center justify-between">
                    <span>{preset.title}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                    {preset.subtitle}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Core Deployable Origami Models Grid */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Kinematic Architectures ({models.length} Models Available)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {models.map((model) => {
                const isSelected = currentModel === model.id;
                return (
                  <div
                    key={model.id}
                    onClick={() => handleModelClick(model)}
                    className={`flex flex-col justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-950/40 border-indigo-500 shadow-md ring-1 ring-indigo-500/30'
                        : 'bg-slate-950/60 border-slate-800/90 hover:border-slate-700 hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                            <span>{model.name}</span>
                            {isSelected && (
                              <span className="flex items-center gap-1 text-[11px] font-medium text-indigo-400">
                                <Check className="w-3.5 h-3.5" /> Active
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-indigo-300 font-medium mt-0.5">
                            {model.tagline}
                          </div>
                        </div>

                        {/* Geometry Badges */}
                        <span className="text-[11px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800 shrink-0">
                          {model.poissonBehavior}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">
                        {model.description}
                      </p>
                    </div>

                    <div className="pt-3 mt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>{model.vertexType}</span>
                      <span className="text-slate-500">·</span>
                      <span className="truncate max-w-[200px]" title={model.primaryApplication}>
                        {model.primaryApplication}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-800 bg-slate-950/70 text-xs text-slate-400">
          <span>Click any model to re-parameterize the 3D kinematics, FEA stress engine, and 2D CAD pattern.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
