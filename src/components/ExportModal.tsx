import { useState } from 'react';
import { X, Download, Copy, Check, FileCode, FileText } from 'lucide-react';
import { OrigamiParams, KinematicMetrics } from '../types/origami';
import { generateCreasePatternSVG, exportEngineeringReportJSON, downloadFile } from '../utils/exportCad';

interface ExportModalProps {
  params: OrigamiParams;
  metrics: KinematicMetrics;
  onClose: () => void;
}

export default function ExportModal({ params, metrics, onClose }: ExportModalProps) {
  const [copied, setCopied] = useState(false);

  const jsonContent = exportEngineeringReportJSON(params, metrics);

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(jsonContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSVG = () => {
    const svg = generateCreasePatternSVG(params);
    downloadFile(`waterbomb_pattern_${params.gridX}x${params.gridY}.svg`, svg, 'image/svg+xml');
  };

  const handleDownloadJSON = () => {
    downloadFile(`waterbomb_engineering_specs.json`, jsonContent, 'application/json');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-100">Export CAD & Engineering Specifications</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Production-ready crease pattern vector and FEA structural validation report
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-300">
          {/* Export Options Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              onClick={handleDownloadSVG}
              className="flex items-start gap-3 p-3.5 bg-slate-950/80 border border-slate-800 hover:border-indigo-500 rounded-lg transition-all text-left group"
            >
              <div className="p-2.5 bg-indigo-950/60 border border-indigo-800/80 rounded-md text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <FileCode className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors">
                  Vector SVG Crease Pattern
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Standard laser-cutter & vinyl cutting format with red mountain / blue valley fold layers.
                </div>
              </div>
            </button>

            <button
              onClick={handleDownloadJSON}
              className="flex items-start gap-3 p-3.5 bg-slate-950/80 border border-slate-800 hover:border-indigo-500 rounded-lg transition-all text-left group"
            >
              <div className="p-2.5 bg-cyan-950/60 border border-cyan-800/80 rounded-md text-cyan-400 group-hover:bg-cyan-600 group-hover:text-white transition-colors">
                <FileText className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors">
                  Engineering Spec JSON
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Complete kinematic DoF, material parameters, FEA stress values, and Kawasaki verification.
                </div>
              </div>
            </button>
          </div>

          {/* Quick Preview Code Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-300">Specification Preview (JSON)</span>
              <button
                onClick={handleCopyJSON}
                className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-indigo-400 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy to Clipboard'}</span>
              </button>
            </div>
            <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg font-mono text-[11px] text-slate-300 overflow-x-auto max-h-48 leading-relaxed">
              {jsonContent}
            </pre>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-3.5 border-t border-slate-800 bg-slate-950/60">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            Close
          </button>
          <button
            onClick={handleDownloadSVG}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download All CAD Files</span>
          </button>
        </div>
      </div>
    </div>
  );
}
