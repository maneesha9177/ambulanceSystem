export type TraumaRegionId =
  | 'BRAIN'
  | 'HEART'
  | 'LUNGS'
  | 'RIB_CAGE'
  | 'VESSELS'
  | 'LIVER'
  | 'SPLEEN'
  | 'KIDNEYS'
  | 'FREE_FLUID';

export interface TraumaFindingItem {
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
  regionId: TraumaRegionId;
  organName: string;
  label: string;
  description: string;
  severity: 'CRITICAL' | 'WARNING';
  clinicalNote?: string;
}

export const VISUALIZED_ORGANS: Array<{ id: TraumaRegionId; name: string; cavity: string }> = [
  { id: 'HEART', name: 'Heart', cavity: 'Thoracic (beating)' },
  { id: 'LUNGS', name: 'Lungs', cavity: 'Thoracic (expanding)' },
  { id: 'RIB_CAGE', name: 'Rib cage', cavity: 'Thoracic frame' },
  { id: 'VESSELS', name: 'Major blood vessels', cavity: 'Aorta & Vena Cava' },
  { id: 'LIVER', name: 'Liver', cavity: 'Right upper abdomen' },
  { id: 'SPLEEN', name: 'Spleen', cavity: 'Left upper abdomen' },
  { id: 'KIDNEYS', name: 'Kidneys', cavity: 'Retroperitoneal' },
  { id: 'BRAIN', name: 'Brain', cavity: 'Cranial cavity' },
];

export const SIMULATED_TRAUMA_FINDINGS: TraumaFindingItem[] = [
  {
    code: 'A',
    regionId: 'FREE_FLUID',
    organName: 'Abdominal Cavity',
    label: 'Simulated Free Fluid Detection',
    description: 'Simulated fluid accumulation highlighted in red within the peritoneal cavity.',
    severity: 'CRITICAL',
  },
  {
    code: 'B',
    regionId: 'LIVER',
    organName: 'Liver',
    label: 'Suspected Liver Injury – Simulation',
    description: 'Highlighted hepatic parenchyma marker representing a simulated trauma zone.',
    severity: 'CRITICAL',
  },
  {
    code: 'C',
    regionId: 'SPLEEN',
    organName: 'Spleen',
    label: 'Suspected Spleen Injury – Simulation',
    description: 'Visual splenic injury indicator flagged during abdominal sweep.',
    severity: 'WARNING',
  },
  {
    code: 'D',
    regionId: 'KIDNEYS',
    organName: 'Kidneys',
    label: 'Suspected Kidney Injury – Simulation',
    description: 'Localized renal region highlighted in 3D retroperitoneal view.',
    severity: 'WARNING',
  },
  {
    code: 'E',
    regionId: 'LUNGS',
    organName: 'Lungs & Chest Cavity',
    label: 'Chest Assessment – Simulated Finding',
    description: 'Simulated abnormal pleural fluid or air pocket adjacent to expanding lung.',
    severity: 'WARNING',
  },
  {
    code: 'F',
    regionId: 'HEART',
    organName: 'Beating Heart',
    label: 'Cardiac Assessment – Simulation',
    description: 'Animated 3D heart motion & aortic blood flow with simulated cardiac indicator.',
    severity: 'CRITICAL',
  },
  {
    code: 'G',
    regionId: 'BRAIN',
    organName: 'Brain',
    label: 'Head Injury Assessment – Simulation',
    description: 'Simulated cranial marker on 3D brain visualization.',
    severity: 'CRITICAL',
    clinicalNote: 'Actual brain injury diagnosis requires appropriate clinical imaging (hospital CT/MRI).',
  },
];

export const SAFETY_SIMULATION_DISCLAIMER =
  'Conceptual Digital-Twin Simulation Only: This module does not diagnose real internal injuries. Clinician review and appropriate hospital imaging (CT, MRI, ultrasound) are required for medical evaluation.';
