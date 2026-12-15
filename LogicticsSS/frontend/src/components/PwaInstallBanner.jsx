import React, { useEffect, useState } from 'react';
import { Download, X, Share } from 'lucide-react';

const DISMISS_KEY = 'tss_pwa_install_dismissed_v1';

export default function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsStandalone(standalone);
    if (standalone) return;

    const ua = window.navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (isIos && isSafari) {
      setIsIosSafari(true);
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (isStandalone || dismissed) return null;
  if (!deferredPrompt && !isIosSafari) return null;

  const handleDismiss = () => {
    setDismissed(true);
    setShowIosGuide(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {}
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setDeferredPrompt(null);
        }
      } catch {}
    } else if (isIosSafari) {
      setShowIosGuide(true);
    }
  };

  return (
    <>
      <div
        style={{
          position: 'fixed',
          bottom: 'max(16px, env(safe-area-inset-bottom))',
          left: '16px',
          zIndex: 9500,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          background: 'linear-gradient(135deg, #022054 0%, #1d4ed8 100%)',
          color: '#ffffff',
          padding: '0.48rem 0.65rem 0.48rem 0.85rem',
          borderRadius: '999px',
          boxShadow: '0 10px 28px rgba(2, 32, 84, 0.35)',
          border: '1px solid rgba(255,255,255,0.22)',
          fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif"
        }}
      >
        <button
          type="button"
          onClick={handleInstallClick}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.42rem',
            background: 'transparent',
            border: 'none',
            color: '#ffffff',
            fontWeight: 800,
            fontSize: '0.8rem',
            cursor: 'pointer',
            padding: 0
          }}
        >
          <Download size={15} />
          Instalar App en inicio
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Cerrar"
          style={{
            background: 'rgba(255,255,255,0.16)',
            border: 'none',
            color: '#ffffff',
            width: '22px',
            height: '22px',
            borderRadius: '999px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <X size={13} />
        </button>
      </div>

      {showIosGuide && (
        <div
          onClick={() => setShowIosGuide(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 23, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '400px',
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: '18px',
              padding: '1.15rem 1.2rem',
              boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
              fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif"
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.7rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <img src="/pwa-192x192.png" alt="Tramitadora SS" style={{ width: '36px', height: '36px', borderRadius: '9px' }} />
                <div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 900, color: '#022054' }}>Instalar Tramitadora SS</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Úsala como App desde tu pantalla de inicio</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '999px', width: '28px', height: '28px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={15} />
              </button>
            </div>

            <ol style={{ margin: '0.4rem 0 0.85rem 1.15rem', padding: 0, fontSize: '0.84rem', lineHeight: 1.55, color: '#334155' }}>
              <li style={{ marginBottom: '0.35rem' }}>
                Toca el botón <strong>Compartir</strong> <Share size={14} style={{ verticalAlign: 'middle', color: '#2563eb' }} /> en la barra inferior de Safari.
              </li>
              <li>
                Desliza hacia abajo y selecciona <strong>&quot;Agregar a inicio&quot;</strong> (<em>Add to Home Screen</em>).
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              style={{
                width: '100%',
                padding: '0.62rem',
                borderRadius: '10px',
                border: 'none',
                background: '#022054',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.86rem',
                cursor: 'pointer'
              }}
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
