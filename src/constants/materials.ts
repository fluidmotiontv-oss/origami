import { MaterialSpec, HingeSpec } from '../types/origami';

export const MATERIALS: Record<string, MaterialSpec> = {
  cfrp: {
    id: 'cfrp',
    name: 'CFRP Quasi-Isotropic (T300/Epoxy)',
    category: 'Composite',
    youngsModulus: 135, // GPa
    yieldStrength: 1450, // MPa
    poissonsRatio: 0.32,
    density: 1.55, // g/cm3
    color: '#1e293b',
    metalness: 0.25,
    roughness: 0.45,
    maxElasticStrain: 1.1, // %
    fatigueLimit: 250000,
    description: 'Ultra-high specific stiffness with near-zero CTE. Rigid facets isolate bending strictly to engineered hinge lines.'
  },
  nitinol: {
    id: 'nitinol',
    name: 'Nitinol Superelastic (Ni-Ti 55.8%)',
    category: 'Shape Memory Alloy',
    youngsModulus: 68, // GPa
    yieldStrength: 820, // MPa
    poissonsRatio: 0.33,
    density: 6.45, // g/cm3
    color: '#94a3b8',
    metalness: 0.90,
    roughness: 0.22,
    maxElasticStrain: 8.0, // %
    fatigueLimit: 1200000,
    description: 'Stress-induced martensitic transformation allows up to 8% reversible recoverable strain with extreme fatigue life.'
  },
  titanium: {
    id: 'titanium',
    name: 'Titanium Grade 5 Foil (Ti-6Al-4V)',
    category: 'Metal Foil',
    youngsModulus: 114, // GPa
    yieldStrength: 880, // MPa
    poissonsRatio: 0.34,
    density: 4.43, // g/cm3
    color: '#cbd5e1',
    metalness: 0.85,
    roughness: 0.28,
    maxElasticStrain: 1.6, // %
    fatigueLimit: 500000,
    description: 'High strength-to-density ratio thin-film metal foil for extreme thermal operating ranges in aerospace booms.'
  },
  smp: {
    id: 'smp',
    name: 'SMP / Polyurethane Elastomer',
    category: 'Polymer',
    youngsModulus: 1.8, // GPa (glassy state)
    yieldStrength: 55, // MPa
    poissonsRatio: 0.42,
    density: 1.20, // g/cm3
    color: '#0284c7',
    metalness: 0.05,
    roughness: 0.65,
    maxElasticStrain: 25.0, // %
    fatigueLimit: 800000,
    description: 'Shape-memory polymer allowing continuous stretch-assisted folding with thermally or chemically triggered recovery.'
  },
  kapton: {
    id: 'kapton',
    name: 'Kapton Polyimide Space Film (HN)',
    category: 'Polymer',
    youngsModulus: 2.5, // GPa
    yieldStrength: 230, // MPa
    poissonsRatio: 0.34,
    density: 1.42, // g/cm3
    color: '#d97706',
    metalness: 0.15,
    roughness: 0.35,
    maxElasticStrain: 3.5, // %
    fatigueLimit: 400000,
    description: 'Radiation-hardened space-grade dielectric polyimide film stable from cryogenic -269°C to solar +400°C.'
  }
};

export const HINGE_SPECS: Record<string, HingeSpec> = {
  v_groove: {
    id: 'v_groove',
    name: 'V-Groove Machined Score',
    thicknessRatio: 0.18, // 18% remaining web thickness
    gapFactor: 1.2,
    dampingCoeff: 0.08,
    energyStorageMultiplier: 1.0,
    description: 'Precision CNC or laser-milled 90° V-trough leaving an integrated micro-web acting as a continuous flexure line.'
  },
  elastomer_film: {
    id: 'elastomer_film',
    name: 'Bonded Elastomer Film Joint',
    thicknessRatio: 0.12,
    gapFactor: 2.0,
    dampingCoeff: 0.22,
    energyStorageMultiplier: 0.6,
    description: 'Continuous flexible polymer film bonded between separated rigid facets, completely eliminating plastic yielding.'
  },
  compliant_flexure: {
    id: 'compliant_flexure',
    name: 'Monolithic Compliant Leaf Hinge',
    thicknessRatio: 0.25,
    gapFactor: 1.5,
    dampingCoeff: 0.04,
    energyStorageMultiplier: 1.4,
    description: 'Engineered compliant mechanism that stores peak strain energy during packing to power spontaneous spring deployment.'
  },
  tape_spring: {
    id: 'tape_spring',
    name: 'Curved Tape-Spring Bistable Joint',
    thicknessRatio: 0.10,
    gapFactor: 2.5,
    dampingCoeff: 0.06,
    energyStorageMultiplier: 2.1,
    description: 'Transversely curved metallic leaf that produces a non-linear moment-rotation snap, snapping and locking into full deployment.'
  }
};
