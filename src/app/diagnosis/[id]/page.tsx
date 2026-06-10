'use client';

import { useEffect, useRef, useState, use } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import {
  Brain, ArrowLeft, CheckCircle2, AlertTriangle,
  ArrowRight, User, Calendar, Stethoscope, ChevronDown,
  Download, Share2, RefreshCw, Activity
} from 'lucide-react';
import { MOCK_DIAGNOSIS, MOCK_CONSULTATIONS, getRiskColor, getRiskLabel } from '@/lib/mockData';
import { ProgressBar, StatusBadge } from '@/components/ui/UIComponents';
import { SPECIALTY_ICONS, DiagnosisResult } from '@/lib/types';

const URGENCY_COLORS: Record<string, string> = {
  'inmediata': 'var(--danger-500)',
  'dentro de 48h': 'var(--warning-500)',
  'esta semana': 'var(--cyan-500)',
  'rutina': 'var(--success-500)',
};

const URGENCY_BADGE: Record<string, string> = {
  'inmediata': 'badge-danger',
  'dentro de 48h': 'badge-warning',
  'esta semana': 'badge-cyan',
  'rutina': 'badge-success',
};

export default function DiagnosisPage({ params }: { params: Promise<{ id: string }> }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [consultation, setConsultation] = useState<any>(null);
  const { id } = use(params);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('acutriaje_consultations');
      let found = null;
      if (stored) {
        const list = JSON.parse(stored);
        found = list.find((c: any) => c.id === id);
      }
      if (!found) {
        found = MOCK_CONSULTATIONS.find(c => c.id === id) ?? MOCK_CONSULTATIONS[0];
      }
      setConsultation(found);
    }
  }, [id]);

  const diagnosis: DiagnosisResult = consultation?.diagnosis ?? MOCK_DIAGNOSIS;

  useEffect(() => {
    if (!consultation) return;

    const ctx = gsap.context(() => {
      // Header entrance
      gsap.from('.diag-header', { y: -20, opacity: 0, duration: 0.5, ease: 'power2.out' });

      // Primary diagnosis card
      gsap.from('.primary-diag-card', { scale: 0.95, opacity: 0, duration: 0.6, delay: 0.1, ease: 'back.out(1.4)' });

      // Differential items stagger
      gsap.from('.diagnosis-item', {
        scale: 0.92,
        opacity: 0,
        duration: 0.45,
        stagger: 0.12,
        delay: 0.3,
        ease: 'back.out(1.4)',
      });

      // Risk items
      gsap.from('.risk-item', {
        x: -24,
        opacity: 0,
        duration: 0.4,
        stagger: 0.1,
        delay: 0.5,
        ease: 'power2.out',
      });

      // Referral cards
      gsap.from('.referral-card', {
        y: 24,
        opacity: 0,
        duration: 0.45,
        stagger: 0.12,
        delay: 0.6,
        ease: 'power2.out',
      });

      // Recommendation items
      gsap.from('.recommendation-item', {
        x: 24,
        opacity: 0,
        duration: 0.4,
        stagger: 0.08,
        delay: 0.7,
        ease: 'power2.out',
      });
    }, containerRef);

    return () => ctx.revert();
  }, [consultation]);

  if (!consultation) {
    return (
      <div className="page-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <Brain size={48} style={{ color: 'var(--cyan-500)', opacity: 0.8, animation: 'pulse 1.5s infinite' }} />
          <p style={{ color: 'var(--text-tertiary)', fontSize: 15, fontFamily: 'var(--font-heading)', fontWeight: 600 }}>Cargando diagnóstico clínico...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="container" ref={containerRef}>

        {/* ─── Header ──────────────────────────────────── */}
        <div className="diag-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <Link href="/" className="btn btn-ghost btn-sm" id="back-to-dashboard" style={{ marginBottom: 12, paddingLeft: 0 }}>
              <ArrowLeft size={14} /> Dashboard
            </Link>
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', marginBottom: 6 }}>
              Resultado del Diagnóstico
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: 'var(--white-400)' }}>
                <User size={13} />
                {consultation?.patient?.name ?? 'Carlos Mendoza'} · {consultation?.patient?.age ?? 58}a · {consultation?.patient?.sex === 'M' ? 'Masculino' : 'Femenino'}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--white-500)', fontFamily: 'var(--font-mono)' }}>
                <Calendar size={12} />
                {new Date(diagnosis.analyzedAt).toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </div>
              <StatusBadge status="Completado" badgeClass="badge-success" />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button id="download-report" className="btn btn-secondary btn-sm">
              <Download size={14} /> Exportar
            </button>
            <button id="share-report" className="btn btn-secondary btn-sm">
              <Share2 size={14} /> Compartir
            </button>
            <Link href="/new-consultation" className="btn btn-primary btn-sm" id="new-consultation-btn">
              <RefreshCw size={14} /> Nueva Consulta
            </Link>
          </div>
        </div>

        {/* ─── Layout Grid ─────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', gap: 24 }}>

          {/* ── Left Column ────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Triage Metric Panel */}
            {diagnosis.triage && (
              <div className="glass-card-elevated" style={{ padding: 24, display: 'flex', gap: 20, alignItems: 'center' }}>
                <div style={{
                  width: 64, height: 64, borderRadius: 32,
                  background: diagnosis.triage.level <= 2 ? 'var(--danger-500)' : diagnosis.triage.level === 3 ? 'var(--warning-500)' : 'var(--success-500)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: 28, fontWeight: 700, fontFamily: 'var(--font-mono)',
                  boxShadow: `0 0 20px ${diagnosis.triage.level <= 2 ? 'rgba(239,68,68,0.4)' : diagnosis.triage.level === 3 ? 'rgba(245,158,11,0.4)' : 'rgba(34,197,94,0.4)'}`
                }}>
                  L{diagnosis.triage.level}
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: 18, fontWeight: 600, color: 'var(--white-100)', marginBottom: 4 }}>Nivel de Triage</h3>
                  <p style={{ fontSize: 13, color: 'var(--white-400)', lineHeight: 1.5 }}>{diagnosis.triage.notes}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--white-200)', fontFamily: 'var(--font-mono)' }}>{diagnosis.triage.score}<span style={{fontSize: 14, color: 'var(--white-500)'}}>/100</span></div>
                  <div style={{ fontSize: 11, color: 'var(--white-500)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Severidad</div>
                </div>
              </div>
            )}

            {/* Primary Diagnosis */}
            <div className="glass-card-elevated primary-diag-card" style={{ padding: 28, position: 'relative', overflow: 'hidden' }}>
              {/* Top accent line */}
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(90deg, var(--cyan-500), var(--cyan-300), transparent)' }} />

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
                <div style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, var(--cyan-500), #0099cc)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--navy-900)',
                  flexShrink: 0,
                  boxShadow: '0 4px 20px rgba(0,212,255,0.3)',
                }}>
                  <Brain size={22} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', color: 'var(--cyan-500)', fontFamily: 'var(--font-mono)', marginBottom: 6, textTransform: 'uppercase' }}>
                    Diagnóstico Principal — MedGemma 1.5 4b
                  </div>
                  <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--white-100)', letterSpacing: '-0.02em', lineHeight: 1.3 }}>
                    {diagnosis.primaryDiagnosis}
                  </h2>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: 36, fontWeight: 700, color: 'var(--cyan-400)', fontFamily: 'var(--font-mono)', lineHeight: 1 }}>
                    {diagnosis.confidence}%
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--white-500)', fontFamily: 'var(--font-mono)' }}>confianza IA</div>
                </div>
              </div>

              <ProgressBar value={diagnosis.confidence} animated={true} />

              <div style={{ marginTop: 16, padding: 14, borderRadius: 10, background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', fontSize: 13, color: 'var(--white-400)', lineHeight: 1.7, fontStyle: 'italic' }}>
                {diagnosis.analysisNotes}
              </div>
            </div>

            {/* Differentials */}
            <div>
              <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Stethoscope size={16} style={{ color: 'var(--cyan-500)' }} />
                <h3 style={{ fontSize: 16, fontWeight: 600 }}>Diagnósticos Diferenciales</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {diagnosis.differentials.map((d, i) => (
                  <div key={d.condition} className="glass-card diagnosis-item" style={{ padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 26,
                          height: 26,
                          borderRadius: 6,
                          background: i === 0 ? 'var(--cyan-glow)' : 'var(--glass-bg)',
                          border: `1px solid ${i === 0 ? 'rgba(0,212,255,0.3)' : 'var(--glass-border)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          fontWeight: 700,
                          color: i === 0 ? 'var(--cyan-400)' : 'var(--white-500)',
                          fontFamily: 'var(--font-mono)',
                        }}>
                          {i + 1}
                        </div>
                        <div>
                          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--white-100)' }}>{d.condition}</div>
                        </div>
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: i === 0 ? 'var(--cyan-400)' : 'var(--white-400)' }}>
                        {d.probability}%
                      </div>
                    </div>
                    <ProgressBar
                      value={d.probability}
                      color={i === 0 ? 'var(--cyan-500)' : i === 1 ? 'var(--warning-500)' : 'var(--white-600)'}
                      animated={true}
                    />
                    <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {d.evidence.map(ev => (
                        <span key={ev} style={{
                          fontSize: 12,
                          padding: '3px 8px',
                          borderRadius: 100,
                          background: 'var(--glass-bg)',
                          border: '1px solid var(--glass-border)',
                          color: 'var(--white-400)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}>
                          <CheckCircle2 size={10} style={{ color: 'var(--success-500)' }} />
                          {ev}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* ── Right Column ───────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Risk Assessment */}
            <div className="glass-card-elevated" style={{ padding: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                <AlertTriangle size={16} style={{ color: 'var(--warning-500)' }} />
                <h3 style={{ fontSize: 15, fontWeight: 600 }}>Evaluación de Riesgo</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {diagnosis.riskAssessment.map((r) => (
                  <div key={r.condition} className="risk-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--white-200)' }}>{r.condition}</span>
                      <span className={`badge ${getRiskColor(r.level)}`} style={{ fontSize: 10 }}>
                        <span className="badge-dot" />
                        {getRiskLabel(r.level)}
                      </span>
                    </div>
                    <ProgressBar
                      value={r.score}
                      color={
                        r.level === 'critical' || r.level === 'high' ? 'var(--danger-500)'
                        : r.level === 'moderate' ? 'var(--warning-500)'
                        : 'var(--success-500)'
                      }
                      animated={true}
                    />
                    <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {r.factors.map(f => (
                        <span key={f} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: 'var(--glass-bg)', color: 'var(--white-500)' }}>
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Referrals */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <ArrowRight size={16} style={{ color: 'var(--cyan-500)' }} />
                <h3 style={{ fontSize: 15, fontWeight: 600 }}>Derivaciones Sugeridas</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {diagnosis.referrals.map((ref, i) => (
                  <div key={ref.specialty} className="glass-card referral-card" style={{
                    padding: 16,
                    borderLeft: `3px solid ${URGENCY_COLORS[ref.urgency] ?? 'var(--cyan-500)'}`,
                    borderRadius: '8px 12px 12px 8px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 20 }}>{SPECIALTY_ICONS[ref.specialty]}</span>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--white-100)', textTransform: 'capitalize' }}>
                            {ref.specialty}
                          </div>
                          <span className={`badge ${URGENCY_BADGE[ref.urgency] ?? 'badge-cyan'}`} style={{ fontSize: 10, marginTop: 2 }}>
                            <span className="badge-dot" />
                            {ref.urgency}
                          </span>
                        </div>
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--white-600)', background: 'var(--glass-bg)', padding: '2px 6px', borderRadius: 4 }}>
                        P{i + 1}
                      </div>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--white-400)', lineHeight: 1.5 }}>{ref.reason}</p>
                    <button
                      id={`generate-referral-${ref.specialty.replace(/\s+/g, '-')}`}
                      className="btn btn-secondary btn-sm"
                      style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
                    >
                      Generar orden de derivación
                    </button>
                  </div>
                ))}
              </div>
            </div>



          </div>
        </div>

        {/* Disclaimer */}
        <div style={{ marginTop: 40, padding: '16px 20px', borderRadius: 12, background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <AlertTriangle size={16} style={{ color: '#818cf8', flexShrink: 0, marginTop: 2 }} />
          <p style={{ fontSize: 13, color: 'var(--white-500)', lineHeight: 1.6 }}>
            <strong style={{ color: '#818cf8' }}>Aviso importante:</strong> Este análisis fue generado por MedGemma 1.5 4b como herramienta de apoyo diagnóstico.
            No reemplaza el juicio clínico del médico tratante ni debe usarse como único criterio para el diagnóstico.
            Siempre correlacione con la evaluación clínica completa del paciente.
          </p>
        </div>

      </div>
    </div>
  );
}
