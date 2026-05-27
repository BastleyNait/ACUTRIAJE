'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import {
  Users, Search, Filter, Plus, ArrowRight,
  User, ChevronDown, Eye
} from 'lucide-react';
import { MOCK_CONSULTATIONS, getStatusBadgeClass, getStatusLabel, formatDate } from '@/lib/mockData';
import { StatusBadge } from '@/components/ui/UIComponents';

export default function PatientsPage() {
  const [consultations, setConsultations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const tableRef = useRef<HTMLDivElement>(null);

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

  const filtered = consultations.filter(c => {
    const matchSearch = !search || c.patient?.name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || c.status === filter;
    return matchSearch && matchFilter;
  });

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.page-header', { y: -20, opacity: 0, duration: 0.5, ease: 'power2.out' });
      gsap.from('.filters-bar', { y: 20, opacity: 0, duration: 0.4, delay: 0.15, ease: 'power2.out' });
      gsap.from('.patient-card', {
        y: 24,
        opacity: 0,
        duration: 0.4,
        stagger: 0.08,
        delay: 0.3,
        ease: 'power2.out',
      });
    }, tableRef);
    return () => ctx.revert();
  }, []);

  const FILTERS = [
    { value: 'all', label: 'Todos' },
    { value: 'pending', label: 'Pendiente' },
    { value: 'analyzing', label: 'Analizando' },
    { value: 'completed', label: 'Completado' },
    { value: 'referred', label: 'Derivado' },
  ];

  return (
    <div className="page-wrapper">
      <div className="container" ref={tableRef}>

        {/* Header */}
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', marginBottom: 6 }}>
              Pacientes
            </h1>
            <p style={{ color: 'var(--white-400)', fontSize: 15 }}>
              Historial de consultas y derivaciones
            </p>
          </div>
          <Link href="/new-consultation" className="btn btn-primary" id="patients-new-consultation">
            <Plus size={16} />
            Nueva Consulta
          </Link>
        </div>

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 32 }}>
          {[
            { label: 'Total', value: consultations.length, color: 'var(--white-300)' },
            { label: 'Pendientes', value: consultations.filter(c => c.status === 'pending').length, color: 'var(--warning-500)' },
            { label: 'Completados', value: consultations.filter(c => c.status === 'completed').length, color: 'var(--success-500)' },
            { label: 'Derivados', value: consultations.filter(c => c.status === 'referred').length, color: 'var(--cyan-500)' },
          ].map(({ label, value, color }) => (
            <div key={label} className="glass-card" style={{ padding: '16px 20px', display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color, fontFamily: 'var(--font-mono)', lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: 13, color: 'var(--white-400)' }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Filters Bar */}
        <div className="filters-bar" style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1', minWidth: 200 }}>
            <Search size={15} style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--white-500)',
              pointerEvents: 'none',
            }} />
            <input
              id="patient-search"
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Buscar paciente por nombre..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                id={`filter-${value}`}
                onClick={() => setFilter(value)}
                className={`btn btn-sm ${filter === value ? 'btn-primary' : 'btn-secondary'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Patient Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--white-500)' }}>
              <Users size={40} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p style={{ fontSize: 16 }}>No se encontraron pacientes</p>
            </div>
          ) : (
            filtered.map((c) => (
              <div key={c.id} className="glass-card patient-card" style={{ padding: '16px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>

                  {/* Avatar */}
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: 10,
                    background: 'var(--cyan-glow)',
                    border: '1px solid rgba(0,212,255,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                    fontWeight: 700,
                    color: 'var(--cyan-400)',
                    flexShrink: 0,
                  }}>
                    {c.patient?.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--white-100)', marginBottom: 2 }}>
                      {c.patient?.name}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--white-500)', fontFamily: 'var(--font-mono)' }}>
                      {c.patient?.age}a · {c.patient?.sex === 'M' ? 'Masculino' : 'Femenino'}
                      {c.patient?.dni && ` · DNI: ${c.patient.dni}`}
                    </div>
                  </div>

                  {/* Status */}
                  <StatusBadge
                    status={getStatusLabel(c.status ?? '')}
                    badgeClass={getStatusBadgeClass(c.status ?? '')}
                  />

                  {/* Date */}
                  <div style={{ fontSize: 12, color: 'var(--white-600)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                    {c.createdAt ? formatDate(c.createdAt) : '—'}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
                    {c.status === 'completed' && (
                      <Link
                        href={`/diagnosis/${c.id}`}
                        className="btn btn-primary btn-sm"
                        id={`patients-view-${c.id}`}
                      >
                        <Eye size={13} /> Ver Diagnóstico
                      </Link>
                    )}
                    {(c.status === 'pending' || c.status === 'referred') && (
                      <Link
                        href="/new-consultation"
                        className="btn btn-secondary btn-sm"
                        id={`patients-consult-${c.id}`}
                      >
                        <Plus size={13} /> Consulta
                      </Link>
                    )}
                    {c.status === 'analyzing' && (
                      <span style={{ fontSize: 13, color: 'var(--info-500)', fontFamily: 'var(--font-mono)', padding: '4px 10px' }}>
                        ⟳ Procesando...
                      </span>
                    )}
                  </div>
                </div>

                {/* Diagnosis preview if completed */}
                {c.status === 'completed' && c.diagnosis && (
                  <div style={{
                    marginTop: 12,
                    paddingTop: 12,
                    borderTop: '1px solid var(--glass-border)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    fontSize: 13,
                  }}>
                    <div style={{ color: 'var(--white-400)' }}>Dx:</div>
                    <div style={{ fontWeight: 500, color: 'var(--white-200)', flex: 1 }}>
                      {c.diagnosis.primaryDiagnosis}
                    </div>
                    <div style={{
                      fontSize: 13,
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      color: 'var(--cyan-400)',
                      background: 'var(--cyan-glow)',
                      padding: '2px 10px',
                      borderRadius: 100,
                      border: '1px solid rgba(0,212,255,0.2)',
                    }}>
                      {c.diagnosis.confidence}% confianza
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}
