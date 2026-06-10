import { Consultation, DiagnosisResult, Patient, RiskLevel } from './types';

// ─── Mock patient data ──────────────────────────────────────────────────────
export const MOCK_PATIENTS: Patient[] = [
  {
    id: 'p-001',
    name: 'Carlos Mendoza',
    age: 58,
    sex: 'M',
    dni: '12345678',
    phone: '+51 987 654 321',
    email: 'carlos.mendoza@email.com',
    createdAt: '2026-05-20T10:30:00Z',
  },
  {
    id: 'p-002',
    name: 'Ana García López',
    age: 42,
    sex: 'F',
    dni: '87654321',
    phone: '+51 987 123 456',
    email: 'ana.garcia@email.com',
    createdAt: '2026-05-21T14:15:00Z',
  },
  {
    id: 'p-003',
    name: 'Roberto Silva',
    age: 67,
    sex: 'M',
    dni: '11223344',
    phone: '+51 999 876 543',
    createdAt: '2026-05-22T09:00:00Z',
  },
  {
    id: 'p-004',
    name: 'María Torres',
    age: 35,
    sex: 'F',
    dni: '44332211',
    phone: '+51 912 345 678',
    email: 'maria.torres@email.com',
    createdAt: '2026-05-23T11:45:00Z',
  },
  {
    id: 'p-005',
    name: 'Luis Fernández',
    age: 72,
    sex: 'M',
    dni: '55667788',
    phone: '+51 998 765 432',
    createdAt: '2026-05-24T16:20:00Z',
  },
];

// ─── Mock diagnosis result ──────────────────────────────────────────────────
export const MOCK_DIAGNOSIS: DiagnosisResult = {
  id: 'diag-001',
  primaryDiagnosis: 'Neumonía Bacteriana — Lóbulo Inferior Derecho',
  confidence: 87,
  differentials: [
    {
      condition: 'Neumonía Bacteriana',
      probability: 87,
      evidence: ['Opacidad en LID en radiografía', 'Fiebre >38.5°C', 'Leucocitosis', 'Crepitantes en auscultación'],
    },
    {
      condition: 'Derrame Pleural',
      probability: 34,
      evidence: ['Velamiento costodiafragmático', 'Matidez a la percusión'],
    },
    {
      condition: 'Tuberculosis Pulmonar',
      probability: 18,
      evidence: ['Patrón radiológico compatible', 'Sudoración nocturna'],
    },
  ],
  triage: {
    level: 2,
    score: 80,
    notes: 'Paciente con compromiso respiratorio agudo y riesgo de sepsis. Requiere evaluación especializada pronta.'
  },
  riskAssessment: [
    {
      condition: 'Sepsis secundaria',
      level: 'moderate' as RiskLevel,
      factors: ['Edad >55', 'Fiebre persistente', 'Taquicardia'],
      score: 62,
    },
    {
      condition: 'Insuficiencia respiratoria',
      level: 'high' as RiskLevel,
      factors: ['SpO2 92%', 'Disnea progresiva', 'Compromiso lobar'],
      score: 75,
    },
    {
      condition: 'Complicación cardiovascular',
      level: 'low' as RiskLevel,
      factors: ['Sin antecedentes cardíacos'],
      score: 20,
    },
  ],
  recommendations: [
    'Iniciar antibioticoterapia empírica con Amoxicilina-Clavulánico 875/125mg c/8h',
    'Control de saturación de oxígeno continuo (objetivo ≥95%)',
    'Hemocultivos antes de iniciar antibióticos',
    'Rx de tórax de control en 48-72 horas',
    'Considerar hospitalización si SpO2 <92% o compromiso del estado general',
    'Hidratación adecuada y antitérmicos PRN',
  ],
  referrals: [
    {
      specialty: 'neumología',
      urgency: 'dentro de 48h',
      reason: 'Evaluación de neumonía con posible compromiso pleural',
      priority: 1,
    },
    {
      specialty: 'medicina interna',
      urgency: 'esta semana',
      reason: 'Seguimiento y manejo integral del cuadro infeccioso',
      priority: 2,
    },
  ],
  analysisNotes: 'Análisis realizado por MedGemma 1.5 4b. La imagen radiológica muestra consolidación en el lóbulo inferior derecho con broncograma aéreo, compatible con proceso neumónico. Se recomienda correlación clínica exhaustiva y seguimiento estrecho.',
  analyzedAt: '2026-05-25T18:00:00Z',
};

// ─── Mock consultations ─────────────────────────────────────────────────────
export const MOCK_CONSULTATIONS: Partial<Consultation>[] = [
  {
    id: 'c-001',
    patient: MOCK_PATIENTS[0],
    status: 'completed',
    diagnosis: MOCK_DIAGNOSIS,
    createdAt: '2026-05-25T10:30:00Z',
    updatedAt: '2026-05-25T11:15:00Z',
  },
  {
    id: 'c-002',
    patient: MOCK_PATIENTS[1],
    status: 'referred',
    createdAt: '2026-05-25T09:00:00Z',
    updatedAt: '2026-05-25T09:45:00Z',
  },
  {
    id: 'c-003',
    patient: MOCK_PATIENTS[2],
    status: 'analyzing',
    createdAt: '2026-05-25T12:00:00Z',
    updatedAt: '2026-05-25T12:00:00Z',
  },
  {
    id: 'c-004',
    patient: MOCK_PATIENTS[3],
    status: 'pending',
    createdAt: '2026-05-25T13:30:00Z',
    updatedAt: '2026-05-25T13:30:00Z',
  },
  {
    id: 'c-005',
    patient: MOCK_PATIENTS[4],
    status: 'completed',
    createdAt: '2026-05-24T14:00:00Z',
    updatedAt: '2026-05-24T15:20:00Z',
  },
];

// ─── Helper functions ───────────────────────────────────────────────────────
export function getRiskColor(level: RiskLevel): string {
  const map: Record<RiskLevel, string> = {
    low: 'badge-success',
    moderate: 'badge-warning',
    high: 'badge-danger',
    critical: 'badge-danger',
  };
  return map[level];
}

export function getRiskLabel(level: RiskLevel): string {
  const map: Record<RiskLevel, string> = {
    low: 'Bajo',
    moderate: 'Moderado',
    high: 'Alto',
    critical: 'Crítico',
  };
  return map[level];
}

export function getStatusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: 'Pendiente',
    analyzing: 'Analizando',
    completed: 'Completado',
    referred: 'Derivado',
  };
  return map[status] || status;
}

export function getStatusBadgeClass(status: string): string {
  const map: Record<string, string> = {
    pending: 'badge-warning',
    analyzing: 'badge-info',
    completed: 'badge-success',
    referred: 'badge-cyan',
  };
  return map[status] || 'badge-info';
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
