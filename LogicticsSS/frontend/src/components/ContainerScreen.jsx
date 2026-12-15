import React, { useState, useEffect } from 'react';
import MapChart from './MapChart';
import RateEngineDashboard from './RateEngineDashboard';
import ContainerVisualizer from './ContainerVisualizer';
import { 
  ArrowLeft, Container, Car, Sun, Moon, Ship, Map, FileText, Bot
} from 'lucide-react';

export default function ContainerScreen({ onNavigate, onBackToLanding, isLightMode, onToggleLightMode }) {
  const [externalSelection, setExternalSelection] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [hubLocations, setHubLocations] = useState({ ports: [], centro: null });
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [activeVehicles, setActiveVehicles] = useState([]);
  const [leftPanelWidth, setLeftPanelWidth] = useState(360);
  const [mapSelectedState, setMapSelectedState] = useState(null);

  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
  const [mobileTab, setMobileTab] = useState('form'); // 'form' | 'map'

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="app-container" style={{ 
      width: '100vw', 
      height: '100vh', 
      display: 'flex', 
      flexDirection: isMobile ? 'column' : 'row',
      overflow: 'hidden' 
    }}>
      
      {/* =========================================================================
          BARRA DE NAVEGACIÓN MÓVIL (SOLO EN PANTALLAS PEQUEÑAS / CELULARES)
         ========================================================================= */}
      {isMobile && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: isLightMode ? '#ffffff' : '#0f172a',
          borderBottom: '1px solid var(--border-color)',
          padding: '0.45rem 0.65rem',
          zIndex: 100,
          flexShrink: 0,
          gap: '0.35rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
        }}>
          {/* Botón Volver al Sitio Web */}
          <button
            onClick={onBackToLanding}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: '#000000',
              fontWeight: 800,
              fontSize: '0.74rem',
              padding: '0.42rem 0.65rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              flexShrink: 0
            }}
            title="Volver a la Página Principal"
          >
            <ArrowLeft size={13} strokeWidth={2.5} /> Sitio
          </button>

          {/* Switcher Móvil: Cotizador vs Mapa vs Asistente */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: isLightMode ? '#f1f5f9' : '#1e293b',
            borderRadius: '8px',
            padding: '2px',
            flex: 1,
            justifyContent: 'center'
          }}>
            <button
              onClick={() => setMobileTab('form')}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.3rem',
                padding: '0.42rem 0.35rem',
                borderRadius: '6px',
                border: 'none',
                background: mobileTab === 'form' ? (isLightMode ? '#ffffff' : '#334155') : 'transparent',
                color: mobileTab === 'form' ? '#2563eb' : 'var(--text-secondary)',
                fontWeight: mobileTab === 'form' ? 800 : 600,
                fontSize: '0.74rem',
                cursor: 'pointer',
                boxShadow: mobileTab === 'form' ? '0 1px 4px rgba(0,0,0,0.1)' : 'none'
              }}
            >
              <FileText size={13} /> Cotizador
            </button>

            <button
              onClick={() => setMobileTab('map')}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.3rem',
                padding: '0.42rem 0.35rem',
                borderRadius: '6px',
                border: 'none',
                background: mobileTab === 'map' ? (isLightMode ? '#ffffff' : '#334155') : 'transparent',
                color: mobileTab === 'map' ? '#2563eb' : 'var(--text-secondary)',
                fontWeight: mobileTab === 'map' ? 800 : 600,
                fontSize: '0.74rem',
                cursor: 'pointer',
                boxShadow: mobileTab === 'map' ? '0 1px 4px rgba(0,0,0,0.1)' : 'none'
              }}
            >
              <Map size={13} /> Ver Mapa
            </button>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={onToggleLightMode}
            style={{
              background: isLightMode ? '#f1f5f9' : '#1e293b',
              border: '1px solid var(--border-color)',
              color: 'var(--text-color)',
              borderRadius: '6px',
              width: '30px',
              height: '30px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            {isLightMode ? <Moon size={13} /> : <Sun size={13} />}
          </button>
        </div>
      )}

      {/* PANEL IZQUIERDO: FORMULARIO Y COTIZADOR DE CONTENEDORES */}
      <div style={{ 
        width: isMobile ? '100%' : `${leftPanelWidth}px`, 
        height: isMobile ? '100%' : '100vh',
        background: 'var(--panel-bg)', 
        borderRight: isMobile ? 'none' : '1px solid var(--border-color)', 
        position: 'relative', 
        flexShrink: 0, 
        flexGrow: isMobile ? 1 : 0,
        display: (!isMobile || mobileTab === 'form') ? 'flex' : 'none', 
        flexDirection: 'column'
      }}>
        {/* Formulario y Tarifario */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <RateEngineDashboard 
            mode="contenedor"
            mapSelectedState={mapSelectedState}
            onLocationFound={(loc) => {
              setUserLocation(loc);
              setHubLocations({ ports: [], centro: null });
            }}
            onClosestPortsFound={(ports) => {
              const mapPorts = ports.map(p => ({
                id: p.unlocode || p.id,
                name: p.name,
                lon: parseFloat(p.longitude || p.lon),
                lat: parseFloat(p.latitude || p.lat),
                distance: parseFloat(p.distance_miles),
                coordinates: [parseFloat(p.longitude || p.lon), parseFloat(p.latitude || p.lat)],
                geometry: p.geometry,
                selected: p.selected,
                duration_formatted: p.duration_formatted
              }));
              setHubLocations(prev => ({
                ...prev,
                ports: mapPorts
              }));
            }}
            onViewRoute={(naviera, rutaId, category, customData) => {
              setExternalSelection(customData || { naviera, rutaId, category: 'fcl' });
              if (isMobile) setMobileTab('map');
            }}
          />
        </div>

        {/* Resizer lateral (solo desktop) */}
        {!isMobile && (
          <div 
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = leftPanelWidth;
              
              const handleMove = (ev) => {
                const newWidth = startWidth + (ev.clientX - startX);
                if (newWidth >= 280 && newWidth <= 800) {
                  setLeftPanelWidth(newWidth);
                }
              };
              
              const handleUp = () => {
                document.removeEventListener('mousemove', handleMove);
                document.removeEventListener('mouseup', handleUp);
              };
              
              document.addEventListener('mousemove', handleMove);
              document.addEventListener('mouseup', handleUp);
            }}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: '-4px',
              width: '8px',
              cursor: 'ew-resize',
              zIndex: 100,
              backgroundColor: 'transparent'
            }}
          />
        )}
      </div>

      {/* CONTENIDO PRINCIPAL: BARRA SUPERIOR SOBRE EL MAPA + MAPA */}
      <div 
        className="main-content" 
        style={{ 
          display: (!isMobile || mobileTab === 'map') ? 'flex' : 'none', 
          flexDirection: 'column', 
          flex: 1, 
          width: isMobile ? '100%' : 'auto',
          height: isMobile ? '100%' : '100vh',
          position: 'relative', 
          overflow: 'hidden' 
        }}
      >
        
        {/* =========================================================================
            BARRA ARRIBA DEL MAPA: IDENTIFICADOR CLARO DE QUÉ SE ESTÁ COTIZANDO
           ========================================================================= */}
        <div style={{
          minHeight: '48px',
          background: isLightMode ? '#ffffff' : '#0f172a',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: isMobile ? '0.4rem 0.65rem' : '0 1.25rem',
          flexWrap: 'wrap',
          gap: '0.5rem',
          flexShrink: 0,
          zIndex: 30,
          boxShadow: isLightMode ? '0 2px 8px rgba(0,0,0,0.04)' : '0 2px 10px rgba(0,0,0,0.3)'
        }}>
          {/* Lado izquierdo: Botón Volver al Sitio Web (solo desktop) */}
          {!isMobile && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <button
                onClick={onBackToLanding}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#000000',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  padding: '0.45rem 0.95rem',
                  borderRadius: '50px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(217,119,6,0.25)',
                  transition: 'transform 0.15s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                title="Volver a la Página Principal"
              >
                <ArrowLeft size={15} strokeWidth={2.5} /> Ir al Sitio Web
              </button>
            </div>
          )}

          {/* Centro: Título limpio */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            flex: isMobile ? 1 : 'none'
          }}>
            <Container size={18} color="#2563eb" />
            <h1 style={{
              margin: 0,
              fontSize: isMobile ? '0.95rem' : '1.1rem',
              fontWeight: 800,
              color: isLightMode ? '#0f172a' : '#f8fafc',
              letterSpacing: '0.2px'
            }}>
              Cotización de Contenedor
            </h1>
          </div>

          {/* Lado derecho: Simulador + Selector de Tema (solo desktop) */}
          {!isMobile && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={() => (onNavigate ? onNavigate('simulador') : (window.location.hash = '#/simulador'))}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  border: '1px solid #93c5fd',
                  borderRadius: '50px',
                  padding: '0.38rem 0.85rem',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
                title="Simula qué objetos caben en 10', 20' o 40'"
              >
                📦 Simulador de Llenado
              </button>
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
                  justifyContent: 'center',
                  transition: 'all 0.15s ease'
                }}
                title={isLightMode ? 'Modo Oscuro' : 'Modo Claro'}
              >
                {isLightMode ? <Moon size={14} /> : <Sun size={14} />}
              </button>
            </div>
          )}
        </div>

        {/* MAPA DE CONTENEDORES A PANTALLA COMPLETA */}
        <div style={{ flex: 1, width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
          <MapChart 
            externalSelection={externalSelection} 
            setExternalSelection={setExternalSelection} 
            userLocation={userLocation} 
            hubLocations={hubLocations}
            isFilterPanelOpen={isFilterPanelOpen}
            setIsFilterPanelOpen={setIsFilterPanelOpen}
            initialCategory="fcl"
            onStateClick={(stateName) => {
              setMapSelectedState({ name: stateName, ts: Date.now() });
              if (isMobile) setMobileTab('form');
            }}
          />
        </div>
      </div>

      <ContainerVisualizer vehicles={activeVehicles} />
    </div>
  );
}
