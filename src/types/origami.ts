export type TopologyType = 'planar' | 'cylinder' | 'parabolic';

export type OrigamiModelType = 
  | 'waterbomb_planar' 
  | 'waterbomb_cylinder' 
  | 'miura_ori' 
  | 'yoshimura' 
  | 'kresling' 
  | 'resch_hex';

export type ViewMode = 'pbr' | 'fea' | 'creases' | 'tendons';

export type ActuationMethod = 'tendon' | 'pneumatic' | 'sma';

export type HingeType = 'v_groove' | 'elastomer_film' | 'compliant_flexure' | 'tape_spring';

export interface OrigamiModelSpec {
  id: OrigamiModelType;
  name: string;
  tagline: string;
  vertexType: string; // e.g. "Degree-4 Vertex", "Degree-6 Vertex"
  rigidFoldable: boolean;
  poissonBehavior: 'Auxetic (ν < 0)' | 'Positive (ν > 0)' | 'Coupled Chiral' | 'Bistable';
  primaryApplication: string;
  description: string;
  defaultParams: Partial<OrigamiParams>;
}

export interface MaterialSpec {
  id: string;
  name: string;
  category: 'Composite' | 'Shape Memory Alloy' | 'Metal Foil' | 'Polymer';
  youngsModulus: number; // in GPa
  yieldStrength: number; // in MPa
  poissonsRatio: number;
  density: number; // in g/cm3
  color: string;
  metalness: number;
  roughness: number;
  maxElasticStrain: number; // percentage
  fatigueLimit: number; // cycles at nominal strain
  description: string;
}

export interface HingeSpec {
  id: HingeType;
  name: string;
  thicknessRatio: number; // hinge thickness / panel thickness
  gapFactor: number; // gap between rigid facets / panel thickness
  dampingCoeff: number;
  energyStorageMultiplier: number;
  description: string;
}

export interface OrigamiParams {
  gridX: number; // Number of cells horizontally (e.g. 4-8)
  gridY: number; // Number of cells vertically (e.g. 3-6)
  cellWidth: number; // 2a in mm (e.g. 50 mm)
  cellHeight: number; // 2b in mm (e.g. 50 mm)
  panelThickness: number; // mm (e.g. 1.2 mm)
  modelType: OrigamiModelType;
  topology: TopologyType; // planar, cylinder, parabolic
  curvatureRadius: number; // mm (for cylinder or parabolic radius)
  deploymentProgress: number; // 0.0 (stowed) to 1.0 (deployed)
  materialId: string;
  hingeType: HingeType;
  actuationMethod: ActuationMethod;
  actuationForce: number; // 0 to 100%
  isLocked: boolean; // Over-center latch state
  targetFoldAngleDeg: number; // Dihedral target angle
  chiralAngle?: number; // for Kresling helical twist
  creaseAngleAlpha?: number; // for Miura-ori facet acute angle
}

export interface KinematicMetrics {
  deployedLengthX: number; // mm
  deployedLengthY: number; // mm
  deployedHeightZ: number; // mm
  deployedVolume: number; // cm3
  stowedVolume: number; // cm3
  volumetricExpansionRatio: number; // V_dep / V_stow
  effectivePoissonsRatio: number; // nu_eff
  degreesOfFreedom: number; // Maxwell-Calladine DoF
  kawasakiCheckPassed: boolean;
  kawasakiSectorA: number; // Sum of alternate angles (deg)
  kawasakiSectorB: number; // Sum of opposite alternate angles (deg)
  storedStrainEnergyJoules: number; // J
  peakVonMisesStressMPa: number; // MPa
  factorOfSafety: number; // FoS
  fatiguePredictedCycles: number;
  hasCollisionInterference: boolean;
  minFacetClearanceMm: number;
}

export interface CreaseLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type: 'mountain' | 'valley' | 'cut' | 'boundary';
  dihedralAngleDeg: number;
  restLength: number;
}

export interface WaterbombVertex {
  id: string;
  u: number; // normalized grid u
  v: number; // normalized grid v
  x: number; // 3D x
  y: number; // 3D y
  z: number; // 3D z
  isCenterNode: boolean;
  isBoundary: boolean;
  stress: number; // local von Mises stress MPa
}
