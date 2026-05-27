'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Activity, Users, Menu, X, Brain } from 'lucide-react';
import styles from './Sidebar.module.css';
import ThemeToggle from './ThemeToggle';

const NAV_LINKS = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/new-consultation', label: 'Nueva Consulta', icon: Activity },
  { href: '/patients', label: 'Historial de Pacientes', icon: Users },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ status: 'online' | 'offline'; model: string; details: string }>({
    status: 'offline',
    model: 'MedGemma 1.5 4b',
    details: 'Cargando...'
  });

  useEffect(() => {
    // Check AI server status on mount and periodically
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/status');
        if (res.ok) {
          const data = await res.json();
          setAiStatus(data);
        } else {
          setAiStatus({ status: 'offline', model: 'Simulación Médica', details: 'Usando IA Simulada' });
        }
      } catch (err) {
        setAiStatus({ status: 'offline', model: 'Simulación Médica', details: 'Usando IA Simulada' });
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 15000); // Check every 15 seconds
    return () => clearInterval(interval);
  }, []);

  // Close sidebar on path changes (mobile)
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const toggleSidebar = () => setIsOpen(!isOpen);

  return (
    <>
      {/* Mobile Top Header */}
      <header className={styles.mobileHeader}>
        <div className={styles.mobileBrand}>
          <div className={styles.mobileLogo}>
            <Brain size={18} />
          </div>
          <span className={styles.mobileBrandName}>Acutriaje</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ThemeToggle />
          <button 
            onClick={toggleSidebar} 
            className={styles.menuButton}
            aria-label="Abrir menú"
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className={`${styles.mobileOverlay} ${isOpen ? styles.mobileOverlayOpen : ''}`} 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Sidebar Container */}
      <aside className={`${styles.sidebarContainer} ${isOpen ? styles.sidebarOpen : ''}`}>
        
        {/* Brand Area */}
        <div className={styles.brand}>
          <div className={styles.logoIcon}>
            <Brain size={24} />
          </div>
          <div className={styles.brandText}>
            <span className={styles.brandName}>Acutriaje</span>
            <span className={styles.brandTagline}>Soporte IA</span>
          </div>
          
          {/* Close button for mobile */}
          <button 
            onClick={() => setIsOpen(false)} 
            className={styles.menuButton}
            style={{ display: 'none', marginLeft: 'auto', width: 32, height: 32 }}
            id="close-sidebar-mobile"
          >
            <X size={16} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className={styles.navSection}>
          {NAV_LINKS.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link 
                key={href} 
                href={href}
                className={`${styles.navLink} ${active ? styles.activeLink : ''}`}
              >
                {active && <span className={styles.activeIndicator} />}
                <Icon size={18} className={styles.linkIcon} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* AI Status Card */}
        <div className={styles.aiPanel}>
          <div className={styles.aiPanelHeader}>
            <span className={styles.aiTitle}>
              <Brain size={12} style={{ color: aiStatus.status === 'online' ? 'var(--success-500)' : 'var(--warning-500)' }} />
              Estado IA
            </span>
            <span className={aiStatus.status === 'online' ? styles.pulseDot : styles.pulseDotOffline} />
          </div>
          <div className={styles.aiModelName}>
            {aiStatus.model}
          </div>
          <div className={styles.aiDetails}>
            {aiStatus.details}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className={styles.footer}>
          <div className={styles.doctorProfile}>
            <div className={styles.avatar}>
              BZ
            </div>
            <div className={styles.doctorInfo}>
              <span className={styles.doctorName}>Dr. Bazz</span>
              <span className={styles.doctorRole}>Médico de Guardia</span>
            </div>
          </div>
          <ThemeToggle />
        </div>

      </aside>
    </>
  );
}
