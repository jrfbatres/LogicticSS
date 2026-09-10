import React, { useState, useEffect } from 'react';
import './App.css';
import MapChart from './components/MapChart';
import AgentPanel from './components/AgentPanel';
import RateEngineDashboard from './components/RateEngineDashboard';
import ContainerVisualizer from './components/ContainerVisualizer';
import ApiTester from './components/ApiTester';
import QuoteHistory from './components/QuoteHistory';
import { Map, Code, Terminal, Sun, Moon, Activity, Clock } from 'lucide-react';

function App() {
  const [externalSelection, setExternalSelection] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [hubLocations, setHubLocations] = useState({ ports: [], centro: null });
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [activeVehicles, setActiveVehicles] = useState([]);
  const [activeTab, setActiveTab] = useState('regional');
  const [isLightMode, setIsLightMode] = useState(false);
  const [leftPanelWidth, setLeftPanelWidth] = useState(250);

  // Resizer state managed inside the left panel block in render

  useEffect(() => {
    if (isLightMode) {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
  }, [isLightMode]);

  return (
    <div className="app-container">
      
      {/* LEFT EMPTY PANEL */}
      <div style={{ width: `${leftPanelWidth}px`, background: 'var(--panel-bg)', borderRight: '1px solid var(--border-color)', position: 'relative', flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
        
        {/* Renderizamos el cotizador aquí para que llene el espacio, permitiendo scroll si es necesario */}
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
            onViewRoute={(naviera, rutaId, category, customData) => setExternalSelection(customData || { naviera, rutaId, category })}
          />
        </div>

        <div 
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startWidth = leftPanelWidth;
            
            const handleMove = (ev) => {
               const newWidth = startWidth + (ev.clientX - startX); // Arrastrar a la derecha aumenta el ancho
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
            right: '-4px', // Ahora el resizer está a la derecha del panel
            width: '8px',
            cursor: 'ew-resize',
            zIndex: 100,
            backgroundColor: 'transparent'
          }}
        />
      </div>

      <div className="main-content" style={{ display: 'flex', flexDirection: 'column', flex: 1, position: 'relative', overflow: 'hidden' }}>
        <div className="tabs-bar">
          <div className={`tab ${activeTab === 'regional' ? 'active' : ''}`} onClick={() => setActiveTab('regional')}>
            <Map size={16} /> Regional View
          </div>
          <div className={`tab ${activeTab === 'historico' ? 'active' : ''}`} onClick={() => setActiveTab('historico')}>
            <Clock size={16} /> Histórico
          </div>
          <div className={`tab ${activeTab === 'api-tester' ? 'active' : ''}`} onClick={() => setActiveTab('api-tester')}>
            <Activity size={16} /> API Tester
          </div>
          <div style={{ flex: 1 }}></div>
          <div className="tab" onClick={() => setIsLightMode(!isLightMode)} style={{ cursor: 'pointer', padding: '0 1rem', borderLeft: '1px solid var(--border-color)', borderRight: 'none' }}>
            {isLightMode ? <Moon size={16} /> : <Sun size={16} />}
          </div>
        </div>
        
        {activeTab === 'regional' ? (
          <MapChart 
            externalSelection={externalSelection} 
            setExternalSelection={setExternalSelection} 
            userLocation={userLocation} 
            hubLocations={hubLocations}
            isFilterPanelOpen={isFilterPanelOpen}
            setIsFilterPanelOpen={setIsFilterPanelOpen}
          />
        ) : activeTab === 'historico' ? (
          <QuoteHistory />
        ) : activeTab === 'api-tester' ? (
          <ApiTester />
        ) : null}
      </div>

      <AgentPanel />
      <ContainerVisualizer vehicles={activeVehicles} />
    </div>
  );
}

export default App;
