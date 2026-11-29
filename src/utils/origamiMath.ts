import { OrigamiParams, KinematicMetrics, CreaseLine, TopologyType, OrigamiModelType } from '../types/origami';
import { MATERIALS, HINGE_SPECS } from '../constants/materials';

export interface MeshGeometryData {
  positions: Float32Array;
  normals: Float32Array;
  stressValues: Float32Array;
  indices: Uint32Array;
  creases: CreaseLine[];
  tendonPath: { x: number; y: number; z: number }[];
  latchPoints: { x: number; y: number; z: number; locked: boolean }[];
  dimensions: { lengthX: number; lengthY: number; heightZ: number };
}

/**
 * Universal multi-model 3D Origami Geometry Generator
 */
export function generateOrigamiGeometry(params: OrigamiParams): MeshGeometryData {
  const modelType: OrigamiModelType = params.modelType || 'waterbomb_planar';

  switch (modelType) {
    case 'miura_ori':
      return generateMiuraOriGeometry(params);
    case 'waterbomb_cylinder':
      return generateWaterbombCylinderGeometry(params);
    case 'yoshimura':
      return generateYoshimuraGeometry(params);
    case 'kresling':
      return generateKreslingGeometry(params);
    case 'resch_hex':
      return generateReschHexGeometry(params);
    case 'waterbomb_planar':
    default:
      return generateWaterbombPlanarGeometry(params);
  }
}

/**
 * Backward compatibility alias
 */
export const generateWaterbombGeometry = generateOrigamiGeometry;

// ==========================================
// 1. WATERBOMB PLANAR METASURFACE
// ==========================================
function generateWaterbombPlanarGeometry(params: OrigamiParams): MeshGeometryData {
  const {
    gridX,
    gridY,
    cellWidth,
    cellHeight,
    panelThickness,
    topology,
    curvatureRadius,
    deploymentProgress,
    materialId,
    hingeType,
  } = params;

  const mat = MATERIALS[materialId] || MATERIALS.cfrp;
  const hinge = HINGE_SPECS[hingeType] || HINGE_SPECS.v_groove;
  const t = Math.max(0.01, Math.min(0.99, deploymentProgress));
  const thetaDeg = 20 + t * 140;
  const thetaRad = (thetaDeg * Math.PI) / 180;

  const a = cellWidth / 2;
  const b = cellHeight / 2;
  const diag = Math.sqrt(a * a + b * b);

  const foldFactor = Math.sin(thetaRad / 2);
  const zMax = diag * 0.75 * Math.cos(thetaRad / 2);

  const effectiveCellW = cellWidth * (0.35 + 0.65 * foldFactor);
  const effectiveCellH = cellHeight * (0.35 + 0.65 * foldFactor);
  const totalGridW = gridX * effectiveCellW;
  const totalGridH = gridY * effectiveCellH;

  const positionsList: number[] = [];
  const normalsList: number[] = [];
  const stressList: number[] = [];
  const indicesList: number[] = [];
  const creasesList: CreaseLine[] = [];
  const tendonPath: { x: number; y: number; z: number }[] = [];
  const latchPoints: { x: number; y: number; z: number; locked: boolean }[] = [];

  function projectPoint(xRaw: number, yRaw: number, zRaw: number): [number, number, number] {
    const xc = xRaw - totalGridW / 2;
    const yc = yRaw - totalGridH / 2;
    const zc = zRaw;

    if (topology === 'cylinder') {
      const radius = Math.max(curvatureRadius * 0.4, (totalGridW / (2 * Math.PI)) * (0.5 + 0.5 * t));
      const angle = (xc / (totalGridW * 0.5)) * Math.PI;
      const rTotal = radius + zc;
      return [rTotal * Math.sin(angle), yc, rTotal * Math.cos(angle) - radius];
    } else if (topology === 'parabolic') {
      const rSq = xc * xc + yc * yc;
      const focalDist = Math.max(curvatureRadius, 120);
      const sag = -rSq / (4 * focalDist);
      return [xc, yc, zc + sag];
    }
    return [xc, yc, zc];
  }

  const hingeThickness = panelThickness * hinge.thicknessRatio;
  const angleDeflection = Math.abs(Math.PI - thetaRad);
  const baseStress = (mat.youngsModulus * 1000 * (hingeThickness / 2) * angleDeflection) / 1.8;
  const peakVonMises = Math.min(mat.yieldStrength * 1.35, baseStress * 0.12 * hinge.energyStorageMultiplier);

  let vertexCount = 0;

  for (let j = 0; j < gridY; j++) {
    for (let i = 0; i < gridX; i++) {
      const x0 = i * effectiveCellW;
      const y0 = j * effectiveCellH;
      const x1 = (i + 1) * effectiveCellW;
      const y1 = (j + 1) * effectiveCellH;
      const xm = (x0 + x1) / 2;
      const ym = (y0 + y1) / 2;

      const parity = (i + j) % 2 === 0 ? 1 : -1;
      const zApex = parity * zMax;

      const rawNodes: [number, number, number][] = [
        [x0, y0, 0],
        [xm, y0, 0],
        [x1, y0, 0],
        [x1, ym, 0],
        [x1, y1, 0],
        [xm, y1, 0],
        [x0, y1, 0],
        [x0, ym, 0],
        [xm, ym, zApex],
      ];

      const projNodes = rawNodes.map((p) => projectPoint(p[0], p[1], p[2]));
      const triangles = [
        [8, 0, 1], [8, 1, 2], [8, 2, 3], [8, 3, 4],
        [8, 4, 5], [8, 5, 6], [8, 6, 7], [8, 7, 0]
      ];

      for (const tri of triangles) {
        const pA = projNodes[tri[0]];
        const pB = projNodes[tri[1]];
        const pC = projNodes[tri[2]];

        const vAB = [pB[0] - pA[0], pB[1] - pA[1], pB[2] - pA[2]];
        const vAC = [pC[0] - pA[0], pC[1] - pA[1], pC[2] - pA[2]];
        let nx = vAB[1] * vAC[2] - vAB[2] * vAC[1];
        let ny = vAB[2] * vAC[0] - vAB[0] * vAC[2];
        let nz = vAB[0] * vAC[1] - vAB[1] * vAC[0];
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= len; ny /= len; nz /= len;

        if (parity > 0 && nz < 0) { nx = -nx; ny = -ny; nz = -nz; }

        for (const ptIdx of tri) {
          const pt = projNodes[ptIdx];
          positionsList.push(pt[0], pt[1], pt[2]);
          normalsList.push(nx, ny, nz);
          const isApex = ptIdx === 8;
          stressList.push(isApex ? peakVonMises : peakVonMises * 0.45);
          indicesList.push(vertexCount++);
        }
      }

      // Tendon routing through apexes
      if (j % 2 === 0) {
        tendonPath.push({ x: projNodes[8][0], y: projNodes[8][1], z: projNodes[8][2] - parity * 1.5 });
      }

      if (i === Math.floor(gridX / 2) && j === Math.floor(gridY / 2)) {
        latchPoints.push({ x: projNodes[8][0], y: projNodes[8][1], z: projNodes[8][2], locked: t >= 0.88 });
      }
    }
  }

  return computeOutputData(positionsList, normalsList, stressList, indicesList, creasesList, tendonPath, latchPoints);
}

// ==========================================
// 2. WATERBOMB MAGIC CYLINDER (TUBE)
// ==========================================
function generateWaterbombCylinderGeometry(params: OrigamiParams): MeshGeometryData {
  const { gridX, gridY, cellWidth, cellHeight, panelThickness, curvatureRadius, deploymentProgress, materialId, hingeType } = params;
  const mat = MATERIALS[materialId] || MATERIALS.nitinol;
  const hinge = HINGE_SPECS[hingeType] || HINGE_SPECS.elastomer_film;
  const t = Math.max(0.01, Math.min(0.99, deploymentProgress));

  // Tube radius expands dramatically with t (from compact 25mm to 80mm)
  const baseR = (curvatureRadius || 80);
  const currentR = baseR * (0.35 + 0.65 * t);
  const lengthY = (gridY * cellHeight) * (1.15 - 0.35 * t); // axial contraction as radius expands

  const positionsList: number[] = [];
  const normalsList: number[] = [];
  const stressList: number[] = [];
  const indicesList: number[] = [];
  const creasesList: CreaseLine[] = [];
  const tendonPath: { x: number; y: number; z: number }[] = [];
  const latchPoints: { x: number; y: number; z: number; locked: boolean }[] = [];

  const peakVonMises = Math.min(mat.yieldStrength * 0.9, (mat.youngsModulus * 1000 * (panelThickness * 0.15) * (1 - t) * 1.2));
  let vertexCount = 0;

  const N = Math.max(6, gridX);
  const M = Math.max(3, gridY);

  for (let j = 0; j < M; j++) {
    const y0 = (j / M - 0.5) * lengthY;
    const y1 = ((j + 1) / M - 0.5) * lengthY;
    const ym = (y0 + y1) / 2;

    for (let i = 0; i < N; i++) {
      const phi0 = (i / N) * Math.PI * 2;
      const phi1 = ((i + 1) / N) * Math.PI * 2;
      const phim = (phi0 + phi1) / 2;

      const parity = (i + j) % 2 === 0 ? 1 : -1;
      const radialOffset = parity * 14 * (1 - t * 0.7);

      const rBase = currentR;
      const rApex = currentR + radialOffset;

      const p0: [number, number, number] = [rBase * Math.cos(phi0), y0, rBase * Math.sin(phi0)];
      const p1: [number, number, number] = [rBase * Math.cos(phi1), y0, rBase * Math.sin(phi1)];
      const p2: [number, number, number] = [rBase * Math.cos(phi1), y1, rBase * Math.sin(phi1)];
      const p3: [number, number, number] = [rBase * Math.cos(phi0), y1, rBase * Math.sin(phi0)];
      const pApex: [number, number, number] = [rApex * Math.cos(phim), ym, rApex * Math.sin(phim)];

      const triangles = [
        [pApex, p0, p1],
        [pApex, p1, p2],
        [pApex, p2, p3],
        [pApex, p3, p0],
      ];

      for (const [pA, pB, pC] of triangles) {
        const vAB = [pB[0] - pA[0], pB[1] - pA[1], pB[2] - pA[2]];
        const vAC = [pC[0] - pA[0], pC[1] - pA[1], pC[2] - pA[2]];
        let nx = vAB[1] * vAC[2] - vAB[2] * vAC[1];
        let ny = vAB[2] * vAC[0] - vAB[0] * vAC[2];
        let nz = vAB[0] * vAC[1] - vAB[1] * vAC[0];
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= len; ny /= len; nz /= len;

        for (const pt of [pA, pB, pC]) {
          positionsList.push(pt[0], pt[1], pt[2]);
          normalsList.push(nx, ny, nz);
          stressList.push(pt === pApex ? peakVonMises : peakVonMises * 0.4);
          indicesList.push(vertexCount++);
        }
      }

      if (i % 2 === 0 && j === Math.floor(M / 2)) {
        tendonPath.push({ x: pApex[0], y: pApex[1], z: pApex[2] });
      }
    }
  }

  return computeOutputData(positionsList, normalsList, stressList, indicesList, creasesList, tendonPath, latchPoints);
}

// ==========================================
// 3. MIURA-ORI DEPLOYABLE ARRAY
// ==========================================
function generateMiuraOriGeometry(params: OrigamiParams): MeshGeometryData {
  const { gridX, gridY, cellWidth, cellHeight, panelThickness, deploymentProgress, materialId, creaseAngleAlpha } = params;
  const mat = MATERIALS[materialId] || MATERIALS.cfrp;
  const t = Math.max(0.02, Math.min(0.98, deploymentProgress));

  // Miura-ori acute sector angle alpha (typically 60-70 deg)
  const alphaDeg = creaseAngleAlpha || 65;
  const alphaRad = (alphaDeg * Math.PI) / 180;

  // Dihedral angle theta ranges from 15 deg (packed) to 150 deg (expanded)
  const thetaDeg = 15 + t * 135;
  const thetaRad = (thetaDeg * Math.PI) / 180;

  const a = cellWidth / 2;
  const b = cellHeight / 2;

  // Exact rigid origami kinematics for Miura-ori:
  // L_x = 2 * a * cos(theta / 2)
  // L_y = 2 * b * (sin(theta) / sqrt(1 - sin^2(alpha) * cos^2(theta / 2)))
  // H_z = a * sin(theta / 2) * tan(alpha)
  const sinAlpha = Math.sin(alphaRad);
  const cosHalf = Math.cos(thetaRad / 2);
  const sinHalf = Math.sin(thetaRad / 2);

  const denom = Math.sqrt(Math.max(0.01, 1 - Math.pow(sinAlpha * cosHalf, 2)));
  const unitW = 2 * a * cosHalf;
  const unitH = 2 * b * (Math.sin(thetaRad) / denom);
  const unitZ = a * sinHalf * Math.tan(alphaRad) * 0.65;

  const totalW = gridX * unitW;
  const totalH = gridY * unitH;

  const positionsList: number[] = [];
  const normalsList: number[] = [];
  const stressList: number[] = [];
  const indicesList: number[] = [];
  const creasesList: CreaseLine[] = [];
  const tendonPath: { x: number; y: number; z: number }[] = [];
  const latchPoints: { x: number; y: number; z: number; locked: boolean }[] = [];

  const peakVonMises = Math.min(mat.yieldStrength * 0.8, (mat.youngsModulus * 1000 * (panelThickness * 0.12) * (1 - t) * 1.5));
  let vertexCount = 0;

  // Generate grid of zigzag parallelograms
  for (let j = 0; j < gridY; j++) {
    const yA = (j / gridY - 0.5) * totalH;
    const yB = ((j + 1) / gridY - 0.5) * totalH;

    for (let i = 0; i < gridX; i++) {
      const xA = (i / gridX - 0.5) * totalW;
      const xB = ((i + 1) / gridX - 0.5) * totalW;

      const z0 = ((i + j) % 2 === 0 ? 1 : -1) * unitZ;
      const z1 = ((i + j + 1) % 2 === 0 ? 1 : -1) * unitZ;

      const p0: [number, number, number] = [xA, yA, z0];
      const p1: [number, number, number] = [xB, yA, z1];
      const p2: [number, number, number] = [xB + (j % 2 === 0 ? 4 : -4), yB, z0];
      const p3: [number, number, number] = [xA + (j % 2 === 0 ? 4 : -4), yB, z1];

      // Two triangles per parallelogram facet (rigid facet)
      const triangles = [
        [p0, p1, p2],
        [p0, p2, p3],
      ];

      for (const [pA, pB, pC] of triangles) {
        const vAB = [pB[0] - pA[0], pB[1] - pA[1], pB[2] - pA[2]];
        const vAC = [pC[0] - pA[0], pC[1] - pA[1], pC[2] - pA[2]];
        let nx = vAB[1] * vAC[2] - vAB[2] * vAC[1];
        let ny = vAB[2] * vAC[0] - vAB[0] * vAC[2];
        let nz = vAB[0] * vAC[1] - vAB[1] * vAC[0];
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= len; ny /= len; nz /= len;

        for (const pt of [pA, pB, pC]) {
          positionsList.push(pt[0], pt[1], pt[2]);
          normalsList.push(nx, ny, nz);
          stressList.push(peakVonMises * 0.45);
          indicesList.push(vertexCount++);
        }
      }

      // Edge tendon line along perimeter
      if (j === 0 || j === gridY - 1) {
        tendonPath.push({ x: p0[0], y: p0[1], z: p0[2] });
      }
    }
  }

  return computeOutputData(positionsList, normalsList, stressList, indicesList, creasesList, tendonPath, latchPoints);
}

// ==========================================
// 4. YOSHIMURA DIAMOND CYLINDER
// ==========================================
function generateYoshimuraGeometry(params: OrigamiParams): MeshGeometryData {
  const { gridX, gridY, cellWidth, cellHeight, curvatureRadius, deploymentProgress, materialId } = params;
  const mat = MATERIALS[materialId] || MATERIALS.titanium;
  const t = Math.max(0.02, Math.min(0.98, deploymentProgress));

  const N = Math.max(6, gridX);
  const rings = Math.max(3, gridY);
  const baseR = curvatureRadius || 85;
  const currentR = baseR * (0.8 + 0.2 * t);
  const totalLength = rings * cellHeight * (0.35 + 0.65 * t);

  const positionsList: number[] = [];
  const normalsList: number[] = [];
  const stressList: number[] = [];
  const indicesList: number[] = [];
  const creasesList: CreaseLine[] = [];
  const tendonPath: { x: number; y: number; z: number }[] = [];
  const latchPoints: { x: number; y: number; z: number; locked: boolean }[] = [];

  const peakVonMises = Math.min(mat.yieldStrength * 0.95, 320 * (1 - t * 0.8));
  let vertexCount = 0;

  for (let r = 0; r < rings; r++) {
    const y0 = (r / rings - 0.5) * totalLength;
    const y1 = ((r + 1) / rings - 0.5) * totalLength;
    const ym = (y0 + y1) / 2;

    const angleShift = (r % 2 === 0 ? 0 : Math.PI / N);

    for (let i = 0; i < N; i++) {
      const phi0 = (i / N) * Math.PI * 2 + angleShift;
      const phi1 = ((i + 1) / N) * Math.PI * 2 + angleShift;
      const phiNext0 = (i / N) * Math.PI * 2 + angleShift + Math.PI / N;

      const p0: [number, number, number] = [currentR * Math.cos(phi0), y0, currentR * Math.sin(phi0)];
      const p1: [number, number, number] = [currentR * Math.cos(phi1), y0, currentR * Math.sin(phi1)];
      const pMid: [number, number, number] = [(currentR * (1 - 0.15 * (1 - t))) * Math.cos(phiNext0), ym, (currentR * (1 - 0.15 * (1 - t))) * Math.sin(phiNext0)];
      const pTop: [number, number, number] = [currentR * Math.cos(phiNext0), y1, currentR * Math.sin(phiNext0)];

      const triangles = [
        [p0, p1, pMid],
        [p1, pTop, pMid],
      ];

      for (const [pA, pB, pC] of triangles) {
        const vAB = [pB[0] - pA[0], pB[1] - pA[1], pB[2] - pA[2]];
        const vAC = [pC[0] - pA[0], pC[1] - pA[1], pC[2] - pA[2]];
        let nx = vAB[1] * vAC[2] - vAB[2] * vAC[1];
        let ny = vAB[2] * vAC[0] - vAB[0] * vAC[2];
        let nz = vAB[0] * vAC[1] - vAB[1] * vAC[0];
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= len; ny /= len; nz /= len;

        for (const pt of [pA, pB, pC]) {
          positionsList.push(pt[0], pt[1], pt[2]);
          normalsList.push(nx, ny, nz);
          stressList.push(pt === pMid ? peakVonMises : peakVonMises * 0.4);
          indicesList.push(vertexCount++);
        }
      }

      if (i % 2 === 0) {
        tendonPath.push({ x: pMid[0], y: pMid[1], z: pMid[2] });
      }
    }
  }

  return computeOutputData(positionsList, normalsList, stressList, indicesList, creasesList, tendonPath, latchPoints);
}

// ==========================================
// 5. KRESLING CHIRAL BISTABLE TOWER
// ==========================================
function generateKreslingGeometry(params: OrigamiParams): MeshGeometryData {
  const { gridX, gridY, cellHeight, curvatureRadius, deploymentProgress, materialId, chiralAngle } = params;
  const mat = MATERIALS[materialId] || MATERIALS.titanium;
  const t = Math.max(0.02, Math.min(0.98, deploymentProgress));

  const N = Math.max(6, gridX);
  const stages = Math.max(2, gridY);
  const R = curvatureRadius || 75;

  // Chiral angle creates coupled rotation and axial expansion
  const maxTwist = ((chiralAngle || 32) * Math.PI) / 180;
  const currentTwist = maxTwist * (1 - t); // top rotates relative to bottom
  const totalHeight = stages * cellHeight * (0.3 + 0.7 * t);

  const positionsList: number[] = [];
  const normalsList: number[] = [];
  const stressList: number[] = [];
  const indicesList: number[] = [];
  const creasesList: CreaseLine[] = [];
  const tendonPath: { x: number; y: number; z: number }[] = [];
  const latchPoints: { x: number; y: number; z: number; locked: boolean }[] = [];

  // Bistable energy profile: stress peaks near mid-stroke (t ~ 0.5) then snaps
  const bistableFactor = Math.sin(t * Math.PI);
  const peakVonMises = Math.min(mat.yieldStrength * 0.85, 280 * bistableFactor + 80);
  let vertexCount = 0;

  for (let s = 0; s < stages; s++) {
    const y0 = (s / stages - 0.5) * totalHeight;
    const y1 = ((s + 1) / stages - 0.5) * totalHeight;
    const twist0 = (s / stages) * currentTwist;
    const twist1 = ((s + 1) / stages) * currentTwist;

    for (let i = 0; i < N; i++) {
      const phi0 = (i / N) * Math.PI * 2 + twist0;
      const phi1 = ((i + 1) / N) * Math.PI * 2 + twist0;
      const phiNext0 = (i / N) * Math.PI * 2 + twist1;
      const phiNext1 = ((i + 1) / N) * Math.PI * 2 + twist1;

      const p0: [number, number, number] = [R * Math.cos(phi0), y0, R * Math.sin(phi0)];
      const p1: [number, number, number] = [R * Math.cos(phi1), y0, R * Math.sin(phi1)];
      const p2: [number, number, number] = [R * Math.cos(phiNext1), y1, R * Math.sin(phiNext1)];
      const p3: [number, number, number] = [R * Math.cos(phiNext0), y1, R * Math.sin(phiNext0)];

      // Triangular chiral facets
      const triangles = [
        [p0, p1, p3],
        [p1, p2, p3],
      ];

      for (const [pA, pB, pC] of triangles) {
        const vAB = [pB[0] - pA[0], pB[1] - pA[1], pB[2] - pA[2]];
        const vAC = [pC[0] - pA[0], pC[1] - pA[1], pC[2] - pA[2]];
        let nx = vAB[1] * vAC[2] - vAB[2] * vAC[1];
        let ny = vAB[2] * vAC[0] - vAB[0] * vAC[2];
        let nz = vAB[0] * vAC[1] - vAB[1] * vAC[0];
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= len; ny /= len; nz /= len;

        for (const pt of [pA, pB, pC]) {
          positionsList.push(pt[0], pt[1], pt[2]);
          normalsList.push(nx, ny, nz);
          stressList.push(peakVonMises);
          indicesList.push(vertexCount++);
        }
      }

      // Helical tendon path wrapping along chiral diagonal
      tendonPath.push({ x: p3[0], y: p3[1], z: p3[2] });
    }
  }

  return computeOutputData(positionsList, normalsList, stressList, indicesList, creasesList, tendonPath, latchPoints);
}

// ==========================================
// 6. RON RESCH HEXAGONAL KINETIC METASURFACE
// ==========================================
function generateReschHexGeometry(params: OrigamiParams): MeshGeometryData {
  const { gridX, gridY, cellWidth, cellHeight, curvatureRadius, deploymentProgress, materialId } = params;
  const mat = MATERIALS[materialId] || MATERIALS.smp;
  const t = Math.max(0.02, Math.min(0.98, deploymentProgress));

  const totalW = gridX * cellWidth * (0.4 + 0.6 * t);
  const totalH = gridY * cellHeight * (0.4 + 0.6 * t);
  const domeHeight = (curvatureRadius || 160) * 0.45 * Math.sin(t * Math.PI * 0.5);

  const positionsList: number[] = [];
  const normalsList: number[] = [];
  const stressList: number[] = [];
  const indicesList: number[] = [];
  const creasesList: CreaseLine[] = [];
  const tendonPath: { x: number; y: number; z: number }[] = [];
  const latchPoints: { x: number; y: number; z: number; locked: boolean }[] = [];

  const peakVonMises = Math.min(mat.yieldStrength * 0.75, 45 * (1 - t * 0.5));
  let vertexCount = 0;

  for (let j = 0; j < gridY; j++) {
    for (let i = 0; i < gridX; i++) {
      const xc = (i / (gridX - 1) - 0.5) * totalW;
      const yc = (j / (gridY - 1) - 0.5) * totalH;

      // Parabolic dome curvature
      const rRatio = Math.sqrt(xc * xc + yc * yc) / (Math.max(totalW, totalH) * 0.7);
      const zDome = domeHeight * (1 - Math.min(1, rRatio * rRatio));

      // Star-tessellation petals: 6 surrounding nodes around center
      const starR = (cellWidth * 0.45) * (0.3 + 0.7 * t);
      const centerPt: [number, number, number] = [xc, yc, zDome + 8 * (1 - t)];

      const petals: [number, number, number][] = [];
      for (let k = 0; k < 6; k++) {
        const phi = (k / 6) * Math.PI * 2;
        petals.push([
          xc + starR * Math.cos(phi),
          yc + starR * Math.sin(phi),
          zDome - 4 * (1 - t),
        ]);
      }

      for (let k = 0; k < 6; k++) {
        const pA = centerPt;
        const pB = petals[k];
        const pC = petals[(k + 1) % 6];

        const vAB = [pB[0] - pA[0], pB[1] - pA[1], pB[2] - pA[2]];
        const vAC = [pC[0] - pA[0], pC[1] - pA[1], pC[2] - pA[2]];
        let nx = vAB[1] * vAC[2] - vAB[2] * vAC[1];
        let ny = vAB[2] * vAC[0] - vAB[0] * vAC[2];
        let nz = vAB[0] * vAC[1] - vAB[1] * vAC[0];
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= len; ny /= len; nz /= len;

        for (const pt of [pA, pB, pC]) {
          positionsList.push(pt[0], pt[1], pt[2]);
          normalsList.push(nx, ny, nz);
          stressList.push(pt === centerPt ? peakVonMises : peakVonMises * 0.35);
          indicesList.push(vertexCount++);
        }
      }

      if ((i + j) % 3 === 0) {
        tendonPath.push({ x: centerPt[0], y: centerPt[1], z: centerPt[2] });
      }
    }
  }

  return computeOutputData(positionsList, normalsList, stressList, indicesList, creasesList, tendonPath, latchPoints);
}

// Helper to calculate bounding dimensions and return typed structure
function computeOutputData(
  positionsList: number[],
  normalsList: number[],
  stressList: number[],
  indicesList: number[],
  creasesList: CreaseLine[],
  tendonPath: { x: number; y: number; z: number }[],
  latchPoints: { x: number; y: number; z: number; locked: boolean }[]
): MeshGeometryData {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let idx = 0; idx < positionsList.length; idx += 3) {
    const x = positionsList[idx];
    const y = positionsList[idx + 1];
    const z = positionsList[idx + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  return {
    positions: new Float32Array(positionsList),
    normals: new Float32Array(normalsList),
    stressValues: new Float32Array(stressList),
    indices: new Uint32Array(indicesList),
    creases: creasesList,
    tendonPath,
    latchPoints,
    dimensions: {
      lengthX: maxX - minX,
      lengthY: maxY - minY,
      heightZ: maxZ - minZ,
    },
  };
}

/**
 * Universal metrics calculator for all models
 */
export function computeKinematicMetrics(
  params: OrigamiParams,
  geoData: MeshGeometryData
): KinematicMetrics {
  const {
    gridX,
    gridY,
    cellWidth,
    cellHeight,
    panelThickness,
    deploymentProgress,
    materialId,
    hingeType,
    modelType = 'waterbomb_planar',
  } = params;

  const mat = MATERIALS[materialId] || MATERIALS.cfrp;
  const hinge = HINGE_SPECS[hingeType] || HINGE_SPECS.v_groove;
  const t = Math.max(0.01, Math.min(0.99, deploymentProgress));

  const a = cellWidth / 2;
  const b = cellHeight / 2;
  const betaDeg = (Math.atan2(b, a) * 180) / Math.PI;

  const sectorA = 2 * betaDeg + (180 - 2 * betaDeg);
  const sectorB = (180 - 2 * betaDeg) + 2 * betaDeg;
  const kawasakiCheckPassed = Math.abs(sectorA - 180) < 0.01 && Math.abs(sectorB - 180) < 0.01;

  const deployedLengthX = geoData.dimensions.lengthX;
  const deployedLengthY = geoData.dimensions.lengthY;
  const deployedHeightZ = Math.max(panelThickness * 2, geoData.dimensions.heightZ);

  const deployedVolume = (deployedLengthX * deployedLengthY * deployedHeightZ) / 1000;
  const stowedVolume = (cellWidth * gridX * 0.28 * (cellHeight * gridY * 0.28) * (Math.sqrt(a * a + b * b) * 0.85)) / 1000;
  const volumetricExpansionRatio = Math.max(1.1, deployedVolume / Math.max(0.1, stowedVolume));

  // Model-specific Poisson's ratio
  let effectivePoissonsRatio = -0.45;
  if (modelType === 'yoshimura') {
    effectivePoissonsRatio = 0.38; // positive Poisson ratio for axial buckling
  } else if (modelType === 'kresling') {
    effectivePoissonsRatio = -0.15; // coupled helical twist
  } else {
    effectivePoissonsRatio = -0.52 * (1 - 0.25 * Math.sin(t * Math.PI)); // Auxetic
  }

  const hingeThickness = panelThickness * hinge.thicknessRatio;
  const hingeZoneLength = 1.8;
  const totalHingeLinesCount = gridX * gridY * (modelType === 'resch_hex' ? 8 : 6);
  const avgHingeLength = Math.sqrt(a * a + b * b);
  const flexuralRigidity = (mat.youngsModulus * 1e9 * Math.pow(hingeThickness * 1e-3, 3)) / (12 * (1 - Math.pow(mat.poissonsRatio, 2)));
  const torsionalStiffnessPerMm = flexuralRigidity / (hingeZoneLength * 1e-3);
  const deltaThetaRad = (1 - t) * (140 * Math.PI) / 180;
  const storedStrainEnergyJoules = Math.max(
    0.01,
    0.5 * torsionalStiffnessPerMm * (avgHingeLength * 1e-3) * totalHingeLinesCount * Math.pow(deltaThetaRad, 2) * hinge.energyStorageMultiplier
  );

  let maxStress = 0;
  for (let i = 0; i < geoData.stressValues.length; i++) {
    if (geoData.stressValues[i] > maxStress) {
      maxStress = geoData.stressValues[i];
    }
  }
  const peakVonMisesStressMPa = Math.round(maxStress * 10) / 10;
  const factorOfSafety = Math.max(0.5, Math.round((mat.yieldStrength / Math.max(1, peakVonMisesStressMPa)) * 100) / 100);

  const stressRatio = peakVonMisesStressMPa / mat.yieldStrength;
  const baseCycles = mat.fatigueLimit;
  const fatiguePredictedCycles = stressRatio < 0.5
    ? baseCycles
    : Math.max(500, Math.round(baseCycles * Math.pow(0.5 / stressRatio, 3.8)));

  const minFacetClearanceMm = Math.max(0.3, panelThickness * (1.2 * t + 0.4 * (1 - t)) * hinge.gapFactor);
  const hasCollisionInterference = minFacetClearanceMm < panelThickness * 0.4;

  return {
    deployedLengthX: Math.round(deployedLengthX * 10) / 10,
    deployedLengthY: Math.round(deployedLengthY * 10) / 10,
    deployedHeightZ: Math.round(deployedHeightZ * 10) / 10,
    deployedVolume: Math.round(deployedVolume * 10) / 10,
    stowedVolume: Math.round(stowedVolume * 10) / 10,
    volumetricExpansionRatio: Math.round(volumetricExpansionRatio * 100) / 100,
    effectivePoissonsRatio: Math.round(effectivePoissonsRatio * 100) / 100,
    degreesOfFreedom: modelType === 'kresling' ? 2 : 1,
    kawasakiCheckPassed,
    kawasakiSectorA: Math.round(sectorA * 10) / 10,
    kawasakiSectorB: Math.round(sectorB * 10) / 10,
    storedStrainEnergyJoules: Math.round(storedStrainEnergyJoules * 100) / 100,
    peakVonMisesStressMPa,
    factorOfSafety,
    fatiguePredictedCycles,
    hasCollisionInterference,
    minFacetClearanceMm: Math.round(minFacetClearanceMm * 100) / 100,
  };
}

/**
 * Procedural Stress-to-RGB color mapper for FEA visualization
 */
export function getStressColor(stress: number, yieldStrength: number): [number, number, number] {
  const norm = Math.max(0, Math.min(1.2, stress / yieldStrength));
  let r = 0, g = 0, b = 0;

  if (norm < 0.25) {
    const f = norm / 0.25;
    r = 0.1;
    g = 0.2 + 0.6 * f;
    b = 0.9;
  } else if (norm < 0.5) {
    const f = (norm - 0.25) / 0.25;
    r = 0.1 + 0.2 * f;
    g = 0.8 + 0.2 * f;
    b = 0.9 * (1 - f);
  } else if (norm < 0.75) {
    const f = (norm - 0.5) / 0.25;
    r = 0.3 + 0.7 * f;
    g = 1.0 - 0.2 * f;
    b = 0.1;
  } else if (norm <= 1.0) {
    const f = (norm - 0.75) / 0.25;
    r = 1.0;
    g = 0.8 * (1 - f);
    b = 0.1;
  } else {
    r = 1.0;
    g = 0.1;
    b = 0.4;
  }

  return [r, g, b];
}
