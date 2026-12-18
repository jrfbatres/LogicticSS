import React, { useState, useEffect } from 'react';
import './App.css';
import LandingPage from './components/LandingPage';
import ContainerScreen from './components/ContainerScreen';
import VehiclesScreen from './components/VehiclesScreen';
import LeyCeroImpuestosScreen from './components/LeyCeroImpuestosScreen';
import ConfiguracionAdminScreen from './components/ConfiguracionAdminScreen';
import ContainerSimulatorScreen from './components/ContainerSimulatorScreen';
import MapChart from './components/MapChart';
import AgentPanel from './components/AgentPanel';
import RateEngineDashboard from './components/RateEngineDashboard';
import ContainerVisualizer from './components/ContainerVisualizer';
import ApiTester from './components/ApiTester';
import QuoteHistory from './components/QuoteHistory';
import TasksDashboard from './components/TasksDashboard';
import CalendarView from './components/CalendarView';
import ExpedientesDashboard from './components/ExpedientesDashboard';
import { Map, Code, Terminal, Sun, Moon, Activity, Clock, Calendar as CalendarIcon, CheckSquare, FolderOpen, ArrowLeft, Container, Car } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '3rem', color: '#ef4444', background: '#0f172a', minHeight: '100vh', fontFamily: 'sans-serif' }}>
          <h2>Ha ocurrido un error inesperado al renderizar</h2>
          <pre style={{ background: '#1e293b', color: '#f8fafc', padding: '1rem', borderRadius: '8px', overflowX: 'auto' }}>
            {this.state.error?.toString()}
          </pre>
          <button 
            onClick={() => window.location.reload()} 
            style={{ marginTop: '1rem', padding: '0.75rem 1.5rem', background: '#b8860b', color: '#000', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            Recargar Página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  // Cada cotizador es una página distinta con su propia URL:
  //   #/contenedores       -> Cotización de Contenedores
  //   #/vehiculos          -> Cotización de Vehículos
  //   #/ley-cero-impuestos -> Asistente Ley Cero Impuestos (El Salvador)
  const HASH_TO_VIEW = {
    contenedores: 'contenedor',
    vehiculos: 'vehiculos',
    'ley-cero-impuestos': 'ley_cero_impuestos',
    configuracion: 'configuracion',
    simulador: 'simulador'
  };
  const VIEW_TO_HASH = {
    contenedor: 'contenedores',
    vehiculos: 'vehiculos',
    ley_cero_impuestos: 'ley-cero-impuestos',
    configuracion: 'configuracion',
    simulador: 'simulador'
  };
  const viewFromHash = () => HASH_TO_VIEW[window.location.hash.replace(/^#\/?/, '')] || 'landing';

  const [currentView, setCurrentView] = useState(viewFromHash);

  useEffect(() => {
    const target = VIEW_TO_HASH[currentView] ? `#/${VIEW_TO_HASH[currentView]}` : '';
    if (window.location.hash !== target) {
      window.history.pushState(null, '', target || window.location.pathname + window.location.search);
    }
  }, [currentView]);

  useEffect(() => {
    const onPop = () => setCurrentView(viewFromHash());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [externalSelection, setExternalSelection] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [hubLocations, setHubLocations] = useState({ ports: [], centro: null });
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [activeVehicles, setActiveVehicles] = useState([]);
  const [activeTab, setActiveTab] = useState('regional');
  const [isLightMode, setIsLightMode] = useState(true);
  const [leftPanelWidth, setLeftPanelWidth] = useState(340);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
  const [mobileTab, setMobileTab] = useState('form'); // 'form' | 'map' | 'agent'

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Resizer state managed inside the left panel block in render

  useEffect(() => {
    if (isLightMode) {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
  }, [isLightMode]);

  useEffect(() => {
    if (currentView === 'landing' || currentView === 'configuracion' || currentView === 'simulador' || isMobile) {
      document.body.classList.add('landing-view');
      document.body.classList.remove('map-view');
      document.documentElement.style.overflowY = 'auto';
      document.documentElement.style.height = 'auto';
      document.body.style.overflowY = 'auto';
      document.body.style.height = 'auto';
    } else {
      document.body.classList.add('map-view');
      document.body.classList.remove('landing-view');
      document.documentElement.style.overflowY = 'hidden';
      document.documentElement.style.height = '100%';
      document.body.style.overflowY = 'hidden';
      document.body.style.height = '100vh';
    }
  }, [currentView, isMobile]);

  // Vistas del sistema
  if (currentView === 'landing') {
    return (
      <ErrorBoundary>
        <LandingPage 
          onNavigate={(view) => setCurrentView(view)}
          onNavigateToMap={() => setCurrentView('map')}
          onNavigateToContenedor={() => setCurrentView('contenedor')}
          onNavigateToVehiculos={() => setCurrentView('vehiculos')}
          onNavigateToLeyCero={() => setCurrentView('ley_cero_impuestos')}
          onNavigateToConfig={() => setCurrentView('configuracion')}
          onNavigateToSimulador={() => setCurrentView('simulador')}
          isLightMode={isLightMode}
          onToggleLightMode={() => setIsLightMode(!isLightMode)}
        />
      </ErrorBoundary>
    );
  }

  if (currentView === 'contenedor') {
    return (
      <ErrorBoundary>
        <ContainerScreen 
          onNavigate={(view) => setCurrentView(view)}
          onBackToLanding={() => setCurrentView('landing')}
          isLightMode={isLightMode}
          onToggleLightMode={() => setIsLightMode(!isLightMode)}
        />
      </ErrorBoundary>
    );
  }

  if (currentView === 'vehiculos') {
    return (
      <ErrorBoundary>
        <VehiclesScreen 
          onNavigate={(view) => setCurrentView(view)}
          onBackToLanding={() => setCurrentView('landing')}
          isLightMode={isLightMode}
          onToggleLightMode={() => setIsLightMode(!isLightMode)}
        />
      </ErrorBoundary>
    );
  }

  if (currentView === 'ley_cero_impuestos') {
    return (
      <ErrorBoundary>
        <LeyCeroImpuestosScreen
          onBackToLanding={() => setCurrentView('landing')}
          isLightMode={isLightMode}
          onToggleLightMode={() => setIsLightMode(!isLightMode)}
        />
      </ErrorBoundary>
    );
  }

  if (currentView === 'configuracion') {
    return (
      <ErrorBoundary>
        <ConfiguracionAdminScreen
          onBackToLanding={() => setCurrentView('landing')}
        />
      </ErrorBoundary>
    );
  }

  if (currentView === 'simulador') {
    return (
      <ErrorBoundary>
        <ContainerSimulatorScreen
          onBackToLanding={() => setCurrentView('landing')}
          onNavigateToContenedor={() => setCurrentView('contenedor')}
          isLightMode={isLightMode}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="app-container" style={{ 
        width: '100vw', 
        height: '100vh', 
        display: 'flex', 
        flexDirection: isMobile ? 'column' : 'row',
        overflow: 'hidden' 
      }}>

      {/* Switcher Móvil en vista genérica */}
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
          gap: '0.35rem'
        }}>
          <button
            onClick={() => setCurrentView('landing')}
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
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={13} strokeWidth={2.5} /> Sitio
          </button>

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
                padding: '0.42rem 0.35rem',
                borderRadius: '6px',
                border: 'none',
                background: mobileTab === 'form' ? (isLightMode ? '#ffffff' : '#334155') : 'transparent',
                color: mobileTab === 'form' ? '#16a34a' : 'var(--text-secondary)',
                fontWeight: mobileTab === 'form' ? 800 : 600,
                fontSize: '0.74rem',
                cursor: 'pointer'
              }}
            >
              Cotizador
            </button>
            <button
              onClick={() => setMobileTab('map')}
              style={{
                flex: 1,
                padding: '0.42rem 0.35rem',
                borderRadius: '6px',
                border: 'none',
                background: mobileTab === 'map' ? (isLightMode ? '#ffffff' : '#334155') : 'transparent',
                color: mobileTab === 'map' ? '#2563eb' : 'var(--text-secondary)',
                fontWeight: mobileTab === 'map' ? 800 : 600,
                fontSize: '0.74rem',
                cursor: 'pointer'
              }}
            >
              Ver Mapa
            </button>
            <button
              onClick={() => setMobileTab('agent')}
              style={{
                flex: 1,
                padding: '0.42rem 0.35rem',
                borderRadius: '6px',
                border: 'none',
                background: mobileTab === 'agent' ? (isLightMode ? '#ffffff' : '#334155') : 'transparent',
                color: mobileTab === 'agent' ? '#d97706' : 'var(--text-secondary)',
                fontWeight: mobileTab === 'agent' ? 800 : 600,
                fontSize: '0.74rem',
                cursor: 'pointer'
              }}
            >
              Asistente
            </button>
          </div>
        </div>
      )}
      
      {/* LEFT EMPTY PANEL */}
      <div style={{ 
        width: isMobile ? '100%' : `${leftPanelWidth}px`, 
        height: isMobile ? '100%' : '100vh',
        background: 'var(--panel-bg)', 
        borderRight: isMobile ? 'none' : '1px solid var(--border-color)', 
        position: 'relative', 
        flexShrink: 0, 
        display: (!isMobile || mobileTab === 'form') ? 'flex' : 'none', 
        flexDirection: 'column',
        flex: isMobile ? 1 : 'none'
      }}>
        
        {/* Barra superior de navegación compacta (desktop) */}
        {!isMobile && (
          <div style={{
            padding: '0.65rem 0.85rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: isLightMode ? '#f8fafc' : '#0f172a'
          }}>
            <button
              onClick={() => setCurrentView('landing')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: '#000',
                fontWeight: 800,
                fontSize: '0.8rem',
                padding: '0.45rem 0.85rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer'
              }}
              title="Volver a la Página Principal"
            >
              <ArrowLeft size={14} strokeWidth={2.5} /> Ir al Sitio Web
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <button
                onClick={() => setCurrentView('contenedor')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'transparent',
                  color: 'var(--text-color)',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  padding: '0.4rem 0.65rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  cursor: 'pointer'
                }}
                title="Ir a Contenedores"
              >
                <Container size={13} color="#3b82f6" /> Contenedores
              </button>

              <button
                onClick={() => setCurrentView('vehiculos')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'transparent',
                  color: 'var(--text-color)',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  padding: '0.4rem 0.65rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  cursor: 'pointer'
                }}
                title="Ir a Vehículos"
              >
                <Car size={13} color="#16a34a" /> Vehículos
              </button>

              <button
                onClick={() => setIsLightMode(!isLightMode)}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-color)',
                  borderRadius: '6px',
                  padding: '0.4rem 0.55rem',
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
          </div>
        )}

        {/* Renderizamos el cotizador aquí */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <RateEngineDashboard 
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
              setExternalSelection(customData || { naviera, rutaId, category });
              if (isMobile) setMobileTab('map');
            }}
          />
        </div>

        {/* Resizer solo desktop */}
        {!isMobile && (
          <div 
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = leftPanelWidth;
              
              const handleMove = (ev) => {
                 const newWidth = startWidth + (ev.clientX - startX);
                 if (newWidth >= 50 && newWidth <= 800) {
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
        <MapChart 
          externalSelection={externalSelection} 
          setExternalSelection={setExternalSelection} 
          userLocation={userLocation} 
          hubLocations={hubLocations}
          isFilterPanelOpen={isFilterPanelOpen}
          setIsFilterPanelOpen={setIsFilterPanelOpen}
        />
      </div>

      <div style={{ 
        display: (!isMobile || mobileTab === 'agent') ? 'flex' : 'none',
        flexDirection: 'column',
        width: isMobile ? '100%' : 'auto',
        height: isMobile ? '100%' : '100vh',
        flex: isMobile ? 1 : 'none'
      }}>
        <AgentPanel isMobileView={isMobile} />
      </div>

      <ContainerVisualizer vehicles={activeVehicles} />
    </div>
    </ErrorBoundary>
  );
}

export default App;
