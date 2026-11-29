import { OrigamiParams, KinematicMetrics } from '../types/origami';
import { MATERIALS, HINGE_SPECS } from '../constants/materials';

/**
 * Generates standard vector SVG Crease Pattern
 * Mountain: Red dashed
 * Valley: Blue dot-dash
 * Boundary: Solid dark slate
 */
export function generateCreasePatternSVG(params: OrigamiParams): string {
  const { gridX, gridY, cellWidth, cellHeight, modelType = 'waterbomb_planar' } = params;
  const padding = 40;
  const totalW = gridX * cellWidth;
  const totalH = gridY * cellHeight;
  const svgW = totalW + padding * 2;
  const svgH = totalH + padding * 2;

  let linesSVG = '';

  if (modelType === 'miura_ori') {
    // Miura-ori parallelogram zigzag pattern
    const offset = cellHeight * 0.25;
    for (let j = 0; j <= gridY; j++) {
      const yBase = padding + j * cellHeight;
      const isMountainRow = j % 2 === 0;
      let pathD = `M ${padding} ${yBase}`;
      for (let i = 0; i < gridX; i++) {
        const xNext = padding + (i + 1) * cellWidth;
        const yOffset = i % 2 === 0 ? offset : -offset;
        pathD += ` L ${xNext} ${yBase + yOffset}`;
      }
      linesSVG += `
        <path d="${pathD}" stroke="${isMountainRow ? '#dc2626' : '#2563eb'}" stroke-width="1.5" stroke-dasharray="${isMountainRow ? '6,3' : '8,3,2,3'}" fill="none" />
      `;
    }
    // Vertical creases
    for (let i = 0; i <= gridX; i++) {
      const x = padding + i * cellWidth;
      const isM = i % 2 === 0;
      linesSVG += `
        <line x1="${x}" y1="${padding}" x2="${x}" y2="${padding + totalH}" stroke="${isM ? '#dc2626' : '#2563eb'}" stroke-width="1.5" stroke-dasharray="${isM ? '6,3' : '8,3,2,3'}" />
      `;
    }
  } else if (modelType === 'yoshimura' || modelType === 'kresling') {
    // Triangular diamond / helical creases
    for (let j = 0; j < gridY; j++) {
      for (let i = 0; i < gridX; i++) {
        const x0 = padding + i * cellWidth;
        const y0 = padding + j * cellHeight;
        const x1 = x0 + cellWidth;
        const y1 = y0 + cellHeight;
        const isM = (i + j) % 2 === 0;
        linesSVG += `
          <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${isM ? '#dc2626' : '#2563eb'}" stroke-width="1.5" stroke-dasharray="${isM ? '6,3' : '8,3,2,3'}" />
          <line x1="${x1}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${!isM ? '#dc2626' : '#2563eb'}" stroke-width="1.5" stroke-dasharray="${!isM ? '6,3' : '8,3,2,3'}" />
          <line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" stroke="#2563eb" stroke-width="1.2" stroke-dasharray="8,3,2,3" />
        `;
      }
    }
  } else {
    // Standard Waterbomb Base pattern
    for (let j = 0; j < gridY; j++) {
      for (let i = 0; i < gridX; i++) {
        const x0 = padding + i * cellWidth;
        const y0 = padding + j * cellHeight;
        const x1 = x0 + cellWidth;
        const y1 = y0 + cellHeight;
        const xm = (x0 + x1) / 2;
        const ym = (y0 + y1) / 2;
        const parity = (i + j) % 2 === 0;

        linesSVG += `
          <line x1="${x0}" y1="${y0}" x2="${xm}" y2="${ym}" stroke="${parity ? '#dc2626' : '#2563eb'}" stroke-width="1.5" stroke-dasharray="${parity ? '6,3' : '8,3,2,3'}" />
          <line x1="${x1}" y1="${y0}" x2="${xm}" y2="${ym}" stroke="${parity ? '#dc2626' : '#2563eb'}" stroke-width="1.5" stroke-dasharray="${parity ? '6,3' : '8,3,2,3'}" />
          <line x1="${x1}" y1="${y1}" x2="${xm}" y2="${ym}" stroke="${parity ? '#dc2626' : '#2563eb'}" stroke-width="1.5" stroke-dasharray="${parity ? '6,3' : '8,3,2,3'}" />
          <line x1="${x0}" y1="${y1}" x2="${xm}" y2="${ym}" stroke="${parity ? '#dc2626' : '#2563eb'}" stroke-width="1.5" stroke-dasharray="${parity ? '6,3' : '8,3,2,3'}" />
          <line x1="${x0}" y1="${ym}" x2="${x1}" y2="${ym}" stroke="${parity ? '#2563eb' : '#dc2626'}" stroke-width="1.5" stroke-dasharray="${parity ? '8,3,2,3' : '6,3'}" />
          <line x1="${xm}" y1="${y0}" x2="${xm}" y2="${y1}" stroke="${parity ? '#2563eb' : '#dc2626'}" stroke-width="1.5" stroke-dasharray="${parity ? '8,3,2,3' : '6,3'}" />
          <circle cx="${xm}" cy="${ym}" r="2" fill="${parity ? '#dc2626' : '#2563eb'}" />
        `;
      }
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}mm" height="${svgH}mm">
  <defs>
    <style>
      .boundary { stroke: #0f172a; stroke-width: 2; fill: none; }
      .text-meta { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 11px; fill: #475569; }
    </style>
  </defs>

  <!-- Title & Specification Block -->
  <text x="${padding}" y="${padding - 16}" class="text-meta" font-weight="600">${modelType.toUpperCase()} ORIGAMI CREASE PATTERN [${gridX}x${gridY}] — Cell: ${cellWidth}x${cellHeight}mm</text>
  <text x="${svgW - padding}" y="${padding - 16}" class="text-meta" text-anchor="end">RED: Mountain Fold (--) | BLUE: Valley Fold (-.-) | BLACK: Boundary Cut</text>

  <!-- Outer Boundary Frame -->
  <rect x="${padding}" y="${padding}" width="${totalW}" height="${totalH}" class="boundary" stroke="#0f172a" stroke-width="2" fill="none" />

  <!-- Internal Crease Lines -->
  ${linesSVG}

  <!-- Scale Indicator -->
  <line x1="${padding}" y1="${svgH - padding + 16}" x2="${padding + 50}" y2="${svgH - padding + 16}" stroke="#0f172a" stroke-width="2" />
  <text x="${padding + 25}" y="${svgH - padding + 28}" class="text-meta" text-anchor="middle">50 mm</text>
</svg>`;
}

/**
 * Downloads a file to user's computer
 */
export function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exports complete Engineering Specification as JSON
 */
export function exportEngineeringReportJSON(params: OrigamiParams, metrics: KinematicMetrics): string {
  const mat = MATERIALS[params.materialId] || MATERIALS.cfrp;
  const hinge = HINGE_SPECS[params.hingeType] || HINGE_SPECS.v_groove;

  const report = {
    project: 'Waterbomb Tessellation Deployable Mechanism Design Framework',
    timestamp: new Date().toISOString(),
    phase1_geometry: {
      gridDimensions: `${params.gridX} x ${params.gridY} cells`,
      unitCellWidthMm: params.cellWidth,
      unitCellHeightMm: params.cellHeight,
      aspectRatio: (params.cellWidth / params.cellHeight).toFixed(3),
      topology: params.topology,
      curvatureRadiusMm: params.curvatureRadius,
      degreesOfFreedom: metrics.degreesOfFreedom,
      kawasakiTheorem: {
        conditionSatisfied: metrics.kawasakiCheckPassed,
        sumAlternateSectorsA_deg: metrics.kawasakiSectorA,
        sumAlternateSectorsB_deg: metrics.kawasakiSectorB,
      },
    },
    phase2_material_and_hinges: {
      materialName: mat.name,
      materialCategory: mat.category,
      youngsModulusGPa: mat.youngsModulus,
      yieldStrengthMPa: mat.yieldStrength,
      poissonsRatio: mat.poissonsRatio,
      densityGcm3: mat.density,
      hingeArchitecture: hinge.name,
      hingeThicknessRatio: hinge.thicknessRatio,
      facetThicknessMm: params.panelThickness,
      storedElasticStrainEnergyJoules: metrics.storedStrainEnergyJoules,
    },
    phase3_actuation: {
      method: params.actuationMethod,
      deploymentProgressPercent: Math.round(params.deploymentProgress * 100),
      isLocked: params.isLocked,
      effectivePoissonsRatio: metrics.effectivePoissonsRatio,
    },
    phase4_validation_fea: {
      peakVonMisesStressMPa: metrics.peakVonMisesStressMPa,
      factorOfSafety: metrics.factorOfSafety,
      fatiguePredictedCycles: metrics.fatiguePredictedCycles,
      volumetricExpansionRatio: metrics.volumetricExpansionRatio,
      deployedDimensionsMm: {
        x: metrics.deployedLengthX,
        y: metrics.deployedLengthY,
        z: metrics.deployedHeightZ,
      },
      hasCollisionInterference: metrics.hasCollisionInterference,
      minClearanceMm: metrics.minFacetClearanceMm,
    },
  };

  return JSON.stringify(report, null, 2);
}
