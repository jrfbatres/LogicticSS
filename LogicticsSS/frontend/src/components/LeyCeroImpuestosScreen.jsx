import React, { useState, useEffect } from 'react';
import AgentPanel from './AgentPanel';
import { ArrowLeft, Bot, Sun, Moon } from 'lucide-react';

export default function LeyCeroImpuestosScreen({ onBackToLanding, isLightMode, onToggleLightMode }) {
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
  const logoSrc = isLightMode ? '/logo-tramitadora.png' : '/logo-tramitadora-oscuro.jpeg';

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: isLightMode ? '#f1f5f9' : '#0b1220',
      overflow: 'hidden'
    }}>
      {/* Barra superior */}
      <div style={{
        minHeight: '52px',
        background: isLightMode ? '#ffffff' : '#0f172a',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: isMobile ? '0.45rem 0.75rem' : '0.5rem 1.5rem',
        gap: '0.5rem',
        flexShrink: 0,
        boxShadow: isLightMode ? '0 2px 8px rgba(0,0,0,0.04)' : '0 2px 10px rgba(0,0,0,0.3)'
      }}>
        <button
          onClick={onBackToLanding}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            color: '#000000',
            fontWeight: 800,
            fontSize: isMobile ? '0.76rem' : '0.84rem',
            padding: isMobile ? '0.42rem 0.75rem' : '0.48rem 1rem',
            borderRadius: '50px',
            border: 'none',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(217,119,6,0.25)'
          }}
          title="Volver a la Página Principal"
        >
          <ArrowLeft size={15} strokeWidth={2.5} /> {isMobile ? 'Sitio' : 'Ir al Sitio Web'}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          {!isMobile && (
            <img
              src={logoSrc}
              alt="Tramitadora de Vehículos San Salvador"
              style={{
                height: '92px',
                width: 'auto',
                objectFit: 'contain',
                borderRadius: '6px'
              }}
            />
          )}
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
            <h1 style={{
              margin: 0,
              fontSize: isMobile ? '0.9rem' : '1.08rem',
              fontWeight: 800,
              color: isLightMode ? '#0f172a' : '#f8fafc'
            }}>
              Ley Cero Impuestos — El Salvador
            </h1>
            {!isMobile && (
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#b8860b' }}>
                Tramitadora de Vehículos San Salvador & Oficina Jurídica
              </span>
            )}
          </div>
        </div>

        <button
          onClick={onToggleLightMode}
          style={{
            background: isLightMode ? '#f1f5f9' : '#1e293b',
            border: '1px solid var(--border-color)',
            color: 'var(--text-color)',
            borderRadius: '50px',
            width: '34px',
            height: '34px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          title={isLightMode ? 'Modo Oscuro' : 'Modo Claro'}
        >
          {isLightMode ? <Moon size={14} /> : <Sun size={14} />}
        </button>
      </div>

      {/* Contenedor centrado del chat */}
      <div style={{
        flex: 1,
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        padding: isMobile ? '0' : '1.25rem',
        boxSizing: 'border-box',
        overflow: 'hidden'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '860px',
          height: '100%',
          background: 'var(--panel-bg)',
          borderRadius: isMobile ? '0' : '16px',
          border: isMobile ? 'none' : '1px solid var(--border-color)',
          boxShadow: isMobile ? 'none' : (isLightMode ? '0 12px 32px rgba(15, 23, 42, 0.08)' : '0 12px 32px rgba(0, 0, 0, 0.45)'),
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <AgentPanel isMobileView={isMobile} isFullPage={true} />
        </div>
      </div>
    </div>
  );
}
