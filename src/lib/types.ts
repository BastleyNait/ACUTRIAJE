// Types for the Acutriaje medical system

export type PatientSex = 'M' | 'F' | 'O';
export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical';
export type ConsultationStatus = 'pending' | 'analyzing' | 'completed' | 'referred';
export type Specialty =
  | 'cardiología'
  | 'neumología'
  | 'neurología'
  | 'traumatología'
  | 'gastroenterología'
  | 'endocrinología'
  | 'oncología'
  | 'nefrología'
  | 'dermatología'
  | 'oftalmología'
  | 'medicina interna'
  | 'urgencias';

export interface Patient {
  id: string;
  name: string;
  age: number;
  sex: PatientSex;
  dni?: string;
  phone?: string;
  email?: string;
  createdAt: string;
}

export interface ClinicalHistory {
  chiefComplaint: string;
  symptoms: string[];
  symptomDuration: string;
  currentMedications: string;
  allergies: string;
  pastConditions: string;
  familyHistory: string;
  smoker: boolean;
  alcoholUse: string;
  vitalSigns?: {
    bloodPressure?: string;
    heartRate?: number;
    temperature?: number;
    oxygenSaturation?: number;
    weight?: number;
    height?: number;
  };
}

export interface MedicalImage {
  id: string;
  file?: File;
  previewUrl: string;
  type: 'radiografía' | 'ecografía' | 'tomografía' | 'resonancia' | 'otro';
  region: string;
  notes?: string;
}

export interface TriageMetric {
  level: 1 | 2 | 3 | 4 | 5;
  score: number;
  notes: string;
}

export interface DiagnosisResult {
  id: string;
  primaryDiagnosis: string;
  confidence: number;
  differentials: DifferentialDiagnosis[];
  riskAssessment: RiskAssessment[];
  referrals: ReferralRecommendation[];
  triage?: TriageMetric;
  analysisNotes: string;
  analyzedAt: string;
}

export interface DifferentialDiagnosis {
  condition: string;
  probability: number;
  evidence: string[];
}

export interface RiskAssessment {
  condition: string;
  level: RiskLevel;
  factors: string[];
  score: number;
}

export interface ReferralRecommendation {
  specialty: Specialty;
  urgency: 'inmediata' | 'dentro de 48h' | 'esta semana' | 'rutina';
  reason: string;
  priority: number;
}

export interface Consultation {
  id: string;
  patient: Patient;
  clinicalHistory: ClinicalHistory;
  images: MedicalImage[];
  diagnosis?: DiagnosisResult;
  status: ConsultationStatus;
  createdAt: string;
  updatedAt: string;
  doctorNotes?: string;
}

// Mock data helpers
export const SPECIALTY_ICONS: Record<Specialty, string> = {
  'cardiología': '❤️',
  'neumología': '🫁',
  'neurología': '🧠',
  'traumatología': '🦴',
  'gastroenterología': '🫀',
  'endocrinología': '⚗️',
  'oncología': '🔬',
  'nefrología': '💧',
  'dermatología': '🩺',
  'oftalmología': '👁️',
  'medicina interna': '🏥',
  'urgencias': '🚨',
};

export const COMMON_SYMPTOMS = [
  'Dolor torácico', 'Disnea', 'Fiebre', 'Tos', 'Cefalea',
  'Mareos', 'Náuseas', 'Vómitos', 'Dolor abdominal', 'Fatiga',
  'Edema', 'Palpitaciones', 'Dolor lumbar', 'Artralgia', 'Pérdida de peso',
  'Sudoración nocturna', 'Disfagia', 'Hematuria', 'Diuresis alterada', 'Confusión',
];
