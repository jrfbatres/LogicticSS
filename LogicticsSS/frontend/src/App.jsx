import React, { useState, useEffect } from 'react';
import './App.css';
import SidebarMenu from './components/SidebarMenu';
import MapChart from './components/MapChart';
import AgentPanel from './components/AgentPanel';
import ContainerVisualizer from './components/ContainerVisualizer';
import ApiTester from './components/ApiTester';
import { Map, Code, Terminal, Sun, Moon, Activity } from 'lucide-react';

function App() {
  const [externalSelection, setExternalSelection] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [hubLocations, setHubLocations] = useState({ ports: [], centro: null });
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [activeVehicles, setActiveVehicles] = useState([]);
  const [activeTab, setActiveTab] = useState('regional');
  const [isLightMode, setIsLightMode] = useState(false);

  useEffect(() => {
    if (isLightMode) {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
  }, [isLightMode]);

  return (
    <div className="app-container">
      <SidebarMenu onToggleFilter={() => setIsFilterPanelOpen(!isFilterPanelOpen)} isFilterActive={isFilterPanelOpen} />
      
      <div className="main-content">
        <div className="tabs-bar">
          <div className={`tab ${activeTab === 'regional' ? 'active' : ''}`} onClick={() => setActiveTab('regional')}>
            <Map size={16} /> Regional View
          </div>
          <div className={`tab ${activeTab === 'api-tester' ? 'active' : ''}`} onClick={() => setActiveTab('api-tester')}>
            <Activity size={16} /> API Tester
          </div>
          <div className="tab">
            <Code size={16} /> main.js
          </div>
          <div className="tab">
            <Terminal size={16} /> terminal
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
        ) : activeTab === 'api-tester' ? (
          <ApiTester />
        ) : null}
      </div>

      <AgentPanel 
        onViewRoute={(naviera, rutaId, category, customData) => setExternalSelection(customData || { naviera, rutaId, category })} 
        onUserLocationFound={(loc, ports, centro) => { setUserLocation(loc); setHubLocations({ ports, centro }); }}
        onHubsUpdate={(ports) => {
          setHubLocations(prev => ({
            ...prev,
            ports: ports
          }));
        }}
        onPortSelected={(selectedPort) => {
           // Filtrar el arreglo de puertos para que solo quede el seleccionado
           setHubLocations(prev => ({
              ...prev,
              ports: [selectedPort]
           }));
        }}
        onVehiclesUpdate={(list) => setActiveVehicles(list)}
      />
      <ContainerVisualizer vehicles={activeVehicles} />
    </div>
  );
}

export default App;
