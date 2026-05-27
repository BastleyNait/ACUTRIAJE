'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Activity,
  Brain,
  Clock,
  Users,
  CheckCircle,
  ArrowRight,
  Stethoscope,
  FileImage,
  TrendingUp,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { StatCard, StatusBadge, SectionHeader } from '@/components/ui/UIComponents';
import { MOCK_CONSULTATIONS, getStatusBadgeClass, getStatusLabel, formatDate } from '@/lib/mockData';

export default function DashboardPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const [consultations, setConsultations] = useState<any[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('acutriaje_consultations');
      if (stored) {
        const custom = JSON.parse(stored);
        const merged = [...custom, ...MOCK_CONSULTATIONS.filter(mc => !custom.some((cc: any) => cc.id === mc.id))];
        setConsultations(merged);
      } else {
        setConsultations(MOCK_CONSULTATIONS);
      }
    }
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero entrance
      gsap.from('.hero-badge', { y: -20, opacity: 0, duration: 0.5, ease: 'power2.out' });
      gsap.from('.hero-title', { y: 30, opacity: 0, duration: 0.6, delay: 0.1, ease: 'power3.out' });
      gsap.from('.hero-sub', { y: 20, opacity: 0, duration: 0.5, delay: 0.25, ease: 'power2.out' });
      gsap.from('.hero-actions', { y: 20, opacity: 0, duration: 0.5, delay: 0.35, ease: 'power2.out' });

      // Stats stagger
      gsap.from('.stat-card', {
        y: 40,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        delay: 0.5,
        ease: 'power3.out',
      });

      // Consultation rows
      gsap.from('.consult-row', {
        x: -20,
        opacity: 0,
        duration: 0.45,
        stagger: 0.08,
        delay: 0.8,
        ease: 'power2.out',
      });

      // Feature cards
      gsap.from('.feature-card', {
        scale: 0.92,
        opacity: 0,
        duration: 0.5,
        stagger: 0.1,
        delay: 0.6,
        ease: 'back.out(1.4)',
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className="page-wrapper">
      <div className="container">

        {/* ─── Hero ──────────────────────────────────────── */}
        <div ref={heroRef} style={{ marginBottom: 48, paddingTop: 8 }}>
          <div className="hero-badge badge badge-cyan" style={{ marginBottom: 16 }}>
            <Brain size={12} />
            Sistema Médico IA · MedGemma 1.5 4b
          </div>
          <h1 className="hero-title" style={{ fontSize: 'clamp(28px, 5vw, 44px)', fontWeight: 700, letterSpacing: '-0.04em', marginBottom: 12, lineHeight: 1.1 }}>
            Diagnóstico asistido por{' '}
            <span className="text-gradient">Inteligencia Artificial</span>
          </h1>
          <p className="hero-sub" style={{ fontSize: 16, color: 'var(--white-400)', maxWidth: 560, marginBottom: 28, lineHeight: 1.7 }}>
            Apoyo clínico avanzado para diagnóstico diferencial, análisis de imágenes médicas y derivación óptima de pacientes a especialidades.
          </p>
          <div className="hero-actions flex gap-3" style={{ flexWrap: 'wrap' }}>
            <Link href="/new-consultation" className="btn btn-primary btn-lg" id="dashboard-cta-primary">
              <Stethoscope size={18} />
              Nueva Consulta
              <ArrowRight size={16} />
            </Link>
            <Link href="/patients" className="btn btn-secondary btn-lg" id="dashboard-cta-patients">
              <Users size={18} />
              Ver Pacientes
            </Link>
          </div>
        </div>

        {/* ─── Stats Grid ────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 48 }}>
          <StatCard
            value={consultations.length}
            label="Consultas Totales"
            sublabel="Registro histórico"
            icon={<Activity size={18} />}
            trend={{ value: '100%', positive: true }}
            index={0}
          />
          <StatCard
            value={consultations.filter(c => c.status === 'referred').length}
            label="Derivaciones Activas"
            sublabel="Especialidades"
            icon={<AlertTriangle size={18} />}
            trend={{ value: `${consultations.filter(c => c.status === 'referred').length}`, positive: true }}
            accentColor="var(--warning-500)"
            index={1}
          />
          <StatCard
            value={87}
            label="Precisión Diagnóstica"
            sublabel="MedGemma 1.5 4b"
            icon={<TrendingUp size={18} />}
            trend={{ value: '3%', positive: true }}
            accentColor="var(--success-500)"
            index={2}
          />
          <StatCard
            value={Array.from(new Set(consultations.map(c => c.patient?.name || ''))).filter(Boolean).length}
            label="Pacientes Únicos"
            sublabel="Base de datos"
            icon={<Users size={18} />}
            trend={{ value: 'Activos', positive: true }}
            accentColor="var(--info-500)"
            index={3}
          />
        </div>

        {/* ─── Main Content Grid ─────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 340px', gap: 24 }}>

          {/* Recent Consultations */}
          <div>
            <SectionHeader
              title="Consultas Recientes"
              subtitle="Historial de las últimas atenciones"
              action={
                <Link href="/patients" className="btn btn-ghost btn-sm" id="dashboard-view-all">
                  Ver todas <ArrowRight size={14} />
                </Link>
              }
            />
            <div className="glass-card-elevated" style={{ overflow: 'hidden' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Paciente</th>
                    <th>Estado</th>
                    <th>Fecha</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {consultations.slice(0, 5).map((c) => (
                    <tr key={c.id} className="consult-row">
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 34,
                            height: 34,
                            borderRadius: 8,
                            background: 'var(--glass-bg)',
                            border: '1px solid var(--glass-border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--cyan-400)',
                            flexShrink: 0,
                          }}>
                            {c.patient?.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 500, color: 'var(--white-100)', fontSize: 14 }}>
                              {c.patient?.name}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--white-500)', fontFamily: 'var(--font-mono)' }}>
                              {c.patient?.age}a · {c.patient?.sex === 'M' ? 'Masculino' : 'Femenino'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <StatusBadge
                          status={getStatusLabel(c.status ?? '')}
                          badgeClass={getStatusBadgeClass(c.status ?? '')}
                        />
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--white-500)' }}>
                        {c.createdAt ? formatDate(c.createdAt) : '—'}
                      </td>
                      <td>
                        {(c.status === 'completed' || c.status === 'referred') && (
                          <Link
                            href={`/diagnosis/${c.id}`}
                            className="btn btn-secondary btn-sm"
                            id={`dashboard-view-${c.id}`}
                          >
                            Ver <ArrowRight size={12} />
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Quick Actions */}
            <div>
              <SectionHeader title="Acciones Rápidas" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { icon: <Stethoscope size={16} />, label: 'Nueva Consulta', sub: 'Iniciar diagnóstico IA', href: '/new-consultation', color: 'var(--cyan-500)', id: 'quick-new' },
                  { icon: <FileImage size={16} />, label: 'Analizar Imagen', sub: 'Radiografía / Ecografía', href: '/new-consultation', color: 'var(--info-500)', id: 'quick-image' },
                  { icon: <Users size={16} />, label: 'Ver Pacientes', sub: 'Historial clínico', href: '/patients', color: 'var(--success-500)', id: 'quick-patients' },
                ].map(({ icon, label, sub, href, color, id }) => (
                  <Link key={id} href={href} id={id} className="glass-card feature-card" style={{
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    textDecoration: 'none',
                  }}>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      background: `${color}18`,
                      border: `1px solid ${color}30`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color,
                      flexShrink: 0,
                    }}>
                      {icon}
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--white-100)' }}>{label}</div>
                      <div style={{ fontSize: 12, color: 'var(--white-500)' }}>{sub}</div>
                    </div>
                    <ArrowRight size={14} style={{ marginLeft: 'auto', color: 'var(--white-600)' }} />
                  </Link>
                ))}
              </div>
            </div>

            {/* AI Status Card */}
            <div className="glass-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, var(--cyan-500), #0099cc)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--navy-900)',
                }}>
                  <Brain size={18} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--white-100)' }}>MedGemma 1.5 4b</div>
                  <div style={{ fontSize: 12, color: 'var(--success-500)', fontFamily: 'var(--font-mono)' }}>● Online · 142ms latencia</div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Análisis de imagen', value: 94 },
                  { label: 'Diagnóstico diferencial', value: 87 },
                  { label: 'Sugerencia de derivación', value: 91 },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                      <span style={{ color: 'var(--white-400)' }}>{label}</span>
                      <span style={{ color: 'var(--cyan-400)', fontFamily: 'var(--font-mono)' }}>{value}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--glass-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--white-500)' }}>
                  <Zap size={13} style={{ color: 'var(--cyan-500)' }} />
                  Modelo optimizado para diagnóstico médico multimodal
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
