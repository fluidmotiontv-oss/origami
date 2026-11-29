import { useState } from 'react';
import { OrigamiParams, KinematicMetrics } from '../types/origami';
import { ORIGAMI_MODELS } from '../constants/models';
import { generateCreasePatternSVG, downloadFile } from '../utils/exportCad';
import { Download, ZoomIn, ZoomOut, RotateCcw, CheckCircle2 } from 'lucide-react';

interface CreasePattern2DProps {
  params: OrigamiParams;
  metrics: KinematicMetrics;
  onClose?: () => void;
}

export default function CreasePattern2D({ params, metrics }: CreasePattern2DProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const { gridX, gridY, cellWidth, cellHeight, modelType = 'waterbomb_planar' } = params;
  const modelSpec = ORIGAMI_MODELS[modelType] || ORIGAMI_MODELS.waterbomb_planar;

  const padding = 50;
  const totalW = gridX * cellWidth;
  const totalH = gridY * cellHeight;
  const svgW = totalW + padding * 2;
  const svgH = totalH + padding * 2;

  const a = cellWidth / 2;
  const b = cellHeight / 2;
  const diagonalDeg = (Math.atan2(b, a) * 180) / Math.PI;

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleExportSVG = () => {
    const svgData = generateCreasePatternSVG(params);
    downloadFile(`${modelType}_crease_pattern_${gridX}x${gridY}.svg`, svgData, 'image/svg+xml');
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
      {/* CAD Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-slate-100">{modelSpec.name} 2D CAD Pattern</span>
          <span className="text-xs text-slate-400 font-mono">
            {gridX}×{gridY} Grid ({totalW.toFixed(0)} × {totalH.toFixed(0)} mm)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Kinematic Foldability Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-950/60 border border-emerald-800/80 rounded text-emerald-400 text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {modelType === 'miura_ori'
                ? 'Rigid Origami: Zero Facet Warping'
                : modelType === 'kresling'
                ? 'Chiral Kinematic Compatibility'
                : 'Kawasaki Condition: Flat-Foldable'}
            </span>
          </div>

          <div className="h-4 w-px bg-slate-800" />

          {/* Zoom controls */}
          <button
            onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(0.4, z - 0.2))}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Reset Pan/Zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-slate-800" />

          {/* Export Button */}
          <button
            onClick={handleExportSVG}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded transition-colors shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export SVG</span>
          </button>
        </div>
      </div>

      {/* SVG Canvas Container */}
      <div
        className="relative flex-1 bg-slate-950 overflow-hidden cursor-crosshair select-none flex items-center justify-center"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 0.1s ease-out',
          }}
          className="relative"
        >
          <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="bg-slate-900 shadow-2xl border border-slate-800 rounded">
            {/* Grid background reference lines */}
            <defs>
              <pattern id="smallGrid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#1e293b" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width={svgW} height={svgH} fill="url(#smallGrid)" />

            {/* Crease Pattern Boundary */}
            <rect
              x={padding}
              y={padding}
              width={totalW}
              height={totalH}
              fill="#090d16"
              stroke="#64748b"
              strokeWidth="2"
            />

            {/* MODEL SPECIFIC CREASE RENDERING */}
            {modelType === 'miura_ori' ? (
              // Miura-Ori Parallelogram Zigzag Creases
              <g>
                {Array.from({ length: gridY + 1 }).map((_, j) => {
                  const yBase = padding + j * cellHeight;
                  const isM = j % 2 === 0;
                  const offset = cellHeight * 0.22;
                  let pathD = `M ${padding} ${yBase}`;
                  for (let i = 0; i < gridX; i++) {
                    const xNext = padding + (i + 1) * cellWidth;
                    const yOff = i % 2 === 0 ? offset : -offset;
                    pathD += ` L ${xNext} ${yBase + yOff}`;
                  }
                  return (
                    <path
                      key={`miura-row-${j}`}
                      d={pathD}
                      stroke={isM ? '#ef4444' : '#3b82f6'}
                      strokeWidth="1.6"
                      strokeDasharray={isM ? '5,3' : '8,3,2,3'}
                      fill="none"
                    />
                  );
                })}
                {Array.from({ length: gridX + 1 }).map((_, i) => {
                  const x = padding + i * cellWidth;
                  const isM = i % 2 === 0;
                  return (
                    <line
                      key={`miura-col-${i}`}
                      x1={x}
                      y1={padding}
                      x2={x}
                      y2={padding + totalH}
                      stroke={isM ? '#ef4444' : '#3b82f6'}
                      strokeWidth="1.6"
                      strokeDasharray={isM ? '5,3' : '8,3,2,3'}
                    />
                  );
                })}
              </g>
            ) : modelType === 'yoshimura' || modelType === 'kresling' ? (
              // Triangular Diamond / Helical Creases
              <g>
                {Array.from({ length: gridY }).map((_, j) =>
                  Array.from({ length: gridX }).map((_, i) => {
                    const x0 = padding + i * cellWidth;
                    const y0 = padding + j * cellHeight;
                    const x1 = x0 + cellWidth;
                    const y1 = y0 + cellHeight;
                    const isM = (i + j) % 2 === 0;
                    return (
                      <g key={`tri-${i}-${j}`}>
                        <line
                          x1={x0}
                          y1={y0}
                          x2={x1}
                          y2={y1}
                          stroke={isM ? '#ef4444' : '#3b82f6'}
                          strokeWidth="1.5"
                          strokeDasharray={isM ? '5,3' : '8,3,2,3'}
                        />
                        <line
                          x1={x1}
                          y1={y0}
                          x2={x0}
                          y2={y1}
                          stroke={!isM ? '#ef4444' : '#3b82f6'}
                          strokeWidth="1.5"
                          strokeDasharray={!isM ? '5,3' : '8,3,2,3'}
                        />
                        <line
                          x1={x0}
                          y1={y1}
                          x2={x1}
                          y2={y1}
                          stroke="#3b82f6"
                          strokeWidth="1.2"
                          strokeDasharray="8,3,2,3"
                        />
                      </g>
                    );
                  })
                )}
              </g>
            ) : (
              // Waterbomb Base Cells
              <g>
                {Array.from({ length: gridY }).map((_, j) =>
                  Array.from({ length: gridX }).map((_, i) => {
                    const x0 = padding + i * cellWidth;
                    const y0 = padding + j * cellHeight;
                    const x1 = x0 + cellWidth;
                    const y1 = y0 + cellHeight;
                    const xm = (x0 + x1) / 2;
                    const ym = (y0 + y1) / 2;
                    const parity = (i + j) % 2 === 0;

                    const mColor = '#ef4444';
                    const vColor = '#3b82f6';

                    return (
                      <g key={`cell-${i}-${j}`}>
                        <rect
                          x={x0}
                          y={y0}
                          width={cellWidth}
                          height={cellHeight}
                          fill="none"
                          stroke="#334155"
                          strokeWidth="0.5"
                        />
                        <line
                          x1={x0}
                          y1={y0}
                          x2={xm}
                          y2={ym}
                          stroke={parity ? mColor : vColor}
                          strokeWidth="1.5"
                          strokeDasharray={parity ? '5,3' : '8,3,2,3'}
                        />
                        <line
                          x1={x1}
                          y1={y0}
                          x2={xm}
                          y2={ym}
                          stroke={parity ? mColor : vColor}
                          strokeWidth="1.5"
                          strokeDasharray={parity ? '5,3' : '8,3,2,3'}
                        />
                        <line
                          x1={x1}
                          y1={y1}
                          x2={xm}
                          y2={ym}
                          stroke={parity ? mColor : vColor}
                          strokeWidth="1.5"
                          strokeDasharray={parity ? '5,3' : '8,3,2,3'}
                        />
                        <line
                          x1={x0}
                          y1={y1}
                          x2={xm}
                          y2={ym}
                          stroke={parity ? mColor : vColor}
                          strokeWidth="1.5"
                          strokeDasharray={parity ? '5,3' : '8,3,2,3'}
                        />
                        <line
                          x1={x0}
                          y1={ym}
                          x2={x1}
                          y2={ym}
                          stroke={parity ? vColor : mColor}
                          strokeWidth="1.5"
                          strokeDasharray={parity ? '8,3,2,3' : '5,3'}
                        />
                        <line
                          x1={xm}
                          y1={y0}
                          x2={xm}
                          y2={y1}
                          stroke={parity ? vColor : mColor}
                          strokeWidth="1.5"
                          strokeDasharray={parity ? '8,3,2,3' : '5,3'}
                        />
                        <circle cx={xm} cy={ym} r={2.5} fill={parity ? mColor : vColor} />
                      </g>
                    );
                  })
                )}
              </g>
            )}

            {/* Dimensional annotations */}
            <g className="font-mono text-[9px] fill-slate-400">
              <line
                x1={padding}
                y1={padding + cellHeight + 15}
                x2={padding + cellWidth}
                y2={padding + cellHeight + 15}
                stroke="#64748b"
                strokeWidth="1"
              />
              <text x={padding + cellWidth / 2} y={padding + cellHeight + 28} textAnchor="middle">
                2a = {cellWidth} mm
              </text>

              <line
                x1={padding + totalW + 15}
                y1={padding}
                x2={padding + totalW + 15}
                y2={padding + cellHeight}
                stroke="#64748b"
                strokeWidth="1"
              />
              <text
                x={padding + totalW + 28}
                y={padding + cellHeight / 2}
                textAnchor="middle"
                transform={`rotate(90, ${padding + totalW + 28}, ${padding + cellHeight / 2})`}
              >
                2b = {cellHeight} mm
              </text>
            </g>
          </svg>
        </div>

        {/* Floating Legend / Crease convention */}
        <div className="absolute bottom-4 left-4 p-3 bg-slate-900/90 border border-slate-800 rounded-lg backdrop-blur-md text-xs space-y-1.5 shadow-xl pointer-events-none">
          <div className="font-semibold text-slate-200 mb-1">{modelSpec.name} Specifications</div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-0.5 border-t-2 border-dashed border-red-500 inline-block" />
            <span className="text-slate-300">Mountain Fold (--)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-0.5 border-t-2 border-dotted border-blue-500 inline-block" />
            <span className="text-slate-300">Valley Fold (-·-)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-0.5 bg-slate-400 inline-block" />
            <span className="text-slate-300">Boundary Cut Line</span>
          </div>
          <div className="pt-1.5 border-t border-slate-800 text-[11px] text-slate-400 font-mono">
            {modelType === 'miura_ori'
              ? `Miura Angle α: ${params.creaseAngleAlpha || 65}° · Rigid Degree-4`
              : modelType === 'kresling'
              ? `Chiral Inclination γ: ${params.chiralAngle || 32}° · Bistable Truss`
              : `Sector Angle β: ${diagonalDeg.toFixed(1)}° · Degree-4/6`}
          </div>
        </div>
      </div>
    </div>
  );
}
