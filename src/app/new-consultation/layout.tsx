import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Nueva Consulta — Acutriaje',
  description: 'Ingrese los datos del paciente y su historial clínico para iniciar el análisis diagnóstico con MedGemma',
};

export default function NewConsultationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
