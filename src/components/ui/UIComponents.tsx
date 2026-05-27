'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface StatCardProps {
  value: string | number;
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  trend?: { value: string; positive: boolean };
  accentColor?: string;
  index?: number;
}

export function StatCard({ value, label, sublabel, icon, trend, accentColor = 'var(--cyan-500)', index = 0 }: StatCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (valueRef.current && typeof value === 'number') {
      const obj = { val: 0 };
      gsap.to(obj, {
        val: value,
        duration: 1.4,
        delay: 0.2 + index * 0.1,
        ease: 'power2.out',
        onUpdate: () => {
          if (valueRef.current) {
            valueRef.current.textContent = Math.round(obj.val).toString();
          }
        },
      });
    }
  }, [value, index]);

  return (
    <div ref={cardRef} className="glass-card stat-card" style={{ '--accent': accentColor } as React.CSSProperties}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div style={{
          width: 42,
          height: 42,
          borderRadius: 10,
          background: `${accentColor}18`,
          border: `1px solid ${accentColor}30`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: accentColor,
        }}>
          {icon}
        </div>
        {trend && (
          <span style={{
            fontSize: 12,
            fontFamily: 'var(--font-mono)',
            color: trend.positive ? 'var(--success-500)' : 'var(--danger-500)',
            background: trend.positive ? 'var(--success-glow)' : 'var(--danger-glow)',
            padding: '2px 8px',
            borderRadius: 100,
            border: `1px solid ${trend.positive ? 'rgba(16,217,138,0.2)' : 'rgba(244,63,94,0.2)'}`,
          }}>
            {trend.positive ? '↑' : '↓'} {trend.value}
          </span>
        )}
      </div>
      <div
        ref={valueRef}
        style={{
          fontSize: 32,
          fontWeight: 700,
          color: 'var(--white-100)',
          letterSpacing: '-0.04em',
          lineHeight: 1,
          marginBottom: 6,
          fontFamily: 'var(--font-mono)',
        }}
      >
        {typeof value === 'number' ? '0' : value}
      </div>
      <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--white-300)', marginBottom: sublabel ? 2 : 0 }}>
        {label}
      </div>
      {sublabel && (
        <div style={{ fontSize: 12, color: 'var(--white-500)', fontFamily: 'var(--font-mono)' }}>
          {sublabel}
        </div>
      )}
    </div>
  );
}

interface StatusBadgeProps {
  status: string;
  badgeClass: string;
}

export function StatusBadge({ status, badgeClass }: StatusBadgeProps) {
  return (
    <span className={`badge ${badgeClass}`}>
      <span className="badge-dot" />
      {status}
    </span>
  );
}

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--white-100)', marginBottom: subtitle ? 4 : 0 }}>
          {title}
        </h2>
        {subtitle && <p style={{ fontSize: 14, color: 'var(--white-400)' }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

interface ProgressBarProps {
  value: number;
  max?: number;
  color?: string;
  animated?: boolean;
}

export function ProgressBar({ value, max = 100, color = 'var(--cyan-500)', animated = true }: ProgressBarProps) {
  const fillRef = useRef<HTMLDivElement>(null);
  const percent = Math.min((value / max) * 100, 100);

  useEffect(() => {
    if (fillRef.current && animated) {
      gsap.fromTo(fillRef.current,
        { width: '0%' },
        { width: `${percent}%`, duration: 1.2, ease: 'power2.out', delay: 0.3 }
      );
    }
  }, [percent, animated]);

  return (
    <div className="progress-track">
      <div
        ref={fillRef}
        className="progress-fill"
        style={{
          width: animated ? '0%' : `${percent}%`,
          background: `linear-gradient(90deg, ${color}, ${color}cc)`,
          boxShadow: `0 0 12px ${color}60`,
        }}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemax={max}
      />
    </div>
  );
}
