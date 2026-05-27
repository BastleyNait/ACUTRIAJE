'use client';

import { Sun, Moon } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import gsap from 'gsap';
import { useRef } from 'react';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleClick = () => {
    // Micro-animation: spin + scale on toggle
    if (btnRef.current) {
      gsap.fromTo(btnRef.current,
        { rotation: 0, scale: 1 },
        { rotation: theme === 'light' ? -30 : 30, scale: 0.85, duration: 0.15, ease: 'power2.in',
          onComplete: () => {
            toggleTheme();
            gsap.to(btnRef.current, { rotation: 0, scale: 1, duration: 0.25, ease: 'back.out(2)' });
          }
        }
      );
    } else {
      toggleTheme();
    }
  };

  const isDark = theme === 'dark';

  return (
    <button
      ref={btnRef}
      id="theme-toggle"
      onClick={handleClick}
      aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={isDark ? 'Modo claro' : 'Modo oscuro'}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 36,
        height: 36,
        borderRadius: 9,
        border: '1px solid var(--border-base)',
        background: 'var(--bg-subtle)',
        color: 'var(--text-tertiary)',
        cursor: 'pointer',
        transition: 'background 0.2s ease, border-color 0.2s ease, color 0.2s ease',
        flexShrink: 0,
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLButtonElement).style.background = 'var(--glass-active)';
        (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--cyan-500)';
        (e.currentTarget as HTMLButtonElement).style.color = 'var(--cyan-500)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-subtle)';
        (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-base)';
        (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-tertiary)';
      }}
    >
      {isDark
        ? <Sun size={15} strokeWidth={1.8} />
        : <Moon size={15} strokeWidth={1.8} />
      }
    </button>
  );
}
