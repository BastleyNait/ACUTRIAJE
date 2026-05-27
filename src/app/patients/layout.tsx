import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pacientes — Acutriaje',
  description: 'Historial de consultas y derivaciones de pacientes',
};

export default function PatientsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
