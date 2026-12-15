import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect } from 'react';
import { ComposableMap, Geographies, Geography, ZoomableGroup, Line, Marker } from 'react-simple-maps';
import { Plus, Minus, RotateCcw } from 'lucide-react';
import shippingData from '../data/shippingRoutes.json';
import roroData from '../data/roroRoutes.json';

const geoUrlUS = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json";
const geoUrlWorld = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const visibleCountries = [
  "Mexico", "Belize", "Guatemala", "Honduras", 
  "El Salvador", "Nicaragua", "Costa Rica", "Panama",
  "Bahamas", "Dominican Rep.", "Cuba", "Jamaica", "Haiti"
];

const colors = ["#4285F4", "#F4B400", "#0F9D58", "#DB4437", "#673AB7", "#FF9800", "#00BCD4", "#E91E63", "#3F51B5"];

function findOriginalWaypoints(navieraNombre, rutaNombre) {
  // Buscar en shippingData
  for (const n of shippingData.navieras) {
    if (n.nombre.includes(navieraNombre) || navieraNombre.includes(n.nombre)) {
      const r = n.rutas.find(ru => ru.descripcion === rutaNombre);
      if (r && r.waypoints) return r.waypoints;
    }
  }
  // Buscar en roroData
  for (const op of roroData.operadores) {
    if (op.nombre.includes(navieraNombre) || navieraNombre.includes(op.nombre)) {
      const r = op.rutas.find(ru => ru.descripcion === rutaNombre || ru.id === rutaNombre);
      if (r && r.waypoints) return r.waypoints;
    }
  }
  return null;
}

export default function MapChart({ 
  externalSelection, 
  setExternalSelection, 
  userLocation, 
  hubLocations, 
  isFilterPanelOpen, 
  setIsFilterPanelOpen,
  initialCategory = 'fcl',
  onStateClick
}) {
  const [mapData, setMapData] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [category, setCategory] = useState(initialCategory); // 'fcl' or 'roro'

  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);
  const [selectedNaviera, setSelectedNaviera] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [compareElSalvador, setCompareElSalvador] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [hoverInfo, setHoverInfo] = useState({ show: false, naviera: '', ruta: '', stateName: '', x: 0, y: 0 });

  const [mapCenter, setMapCenter] = useState([-100, 30]);
  const [mapZoom, setMapZoom] = useState(1.2);

  const MIN_ZOOM = 0.8;
  const MAX_ZOOM = 8;

  const handleZoomIn = () => {
    setMapZoom((z) => Math.min(MAX_ZOOM, Number((z * 1.35).toFixed(2))));
  };

  const handleZoomOut = () => {
    setMapZoom((z) => Math.max(MIN_ZOOM, Number((z / 1.35).toFixed(2))));
  };

  const handleResetZoom = () => {
    setMapCenter([-100, 30]);
    setMapZoom(1.2);
  };

  useEffect(() => {
    let minLon = 180, maxLon = -180, minLat = 90, maxLat = -90;
    let hasPoints = false;

    // 1. Include user location
    if (userLocation && typeof userLocation.lon === 'number' && typeof userLocation.lat === 'number') {
      const lon = parseFloat(userLocation.lon);
      const lat = parseFloat(userLocation.lat);
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      hasPoints = true;
    }

    // 2. Include selected port or all ports
    if (hubLocations && hubLocations.ports && hubLocations.ports.length > 0) {
      const portsToFit = hubLocations.ports.some(p => p.selected) ? hubLocations.ports.filter(p => p.selected) : hubLocations.ports;
      portsToFit.forEach(p => {
        if (p.geometry && p.geometry.length > 0) {
          p.geometry.forEach(([lon, lat]) => {
            if (lon < minLon) minLon = lon;
            if (lon > maxLon) maxLon = lon;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
            hasPoints = true;
          });
        }
      });
    }

    // 3. Include selected route waypoints (e.g. to El Salvador)
    if (selectedRoute && selectedRoute.waypoints) {
      selectedRoute.waypoints.forEach(wp => {
        if (wp.coordinates && wp.coordinates.length === 2) {
          const [lon, lat] = wp.coordinates;
          if (lon < minLon) minLon = lon;
          if (lon > maxLon) maxLon = lon;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
          hasPoints = true;
        }
      });
    }

    if (hasPoints) {
      // Calculamos el centro para desplazar el mapa, pero forzamos el zoom a 1.2 (sin zoom)
      const centerLon = (minLon + maxLon) / 2;
      const centerLat = (minLat + maxLat) / 2;
      
      // Ya no hacemos zoom automático, lo dejamos fijo
      setMapCenter([centerLon, centerLat]);
      setMapZoom(1.2);
    } else {
      // Reset to default
      setMapCenter([-100, 30]);
      setMapZoom(1.2);
    }
  }, [userLocation, hubLocations, selectedRoute]);

  // Drag logic for detail panel
  const containerRef = React.useRef(null);
  const [panelPos, setPanelPos] = useState({ top: 20, right: 20, left: 'auto', bottom: 'auto' });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const handlePointerDown = (e) => {
    if (!containerRef.current) return;
    const panelNode = e.currentTarget.parentElement;
    const panelRect = panelNode.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();
    
    const currentLeft = panelRect.left - containerRect.left;
    const currentTop = panelRect.top - containerRect.top;
    
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - currentLeft,
      y: e.clientY - currentTop
    });
    setPanelPos({ top: currentTop, left: currentLeft, right: 'auto', bottom: 'auto' });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    setPanelPos({
      top: e.clientY - dragOffset.y,
      left: e.clientX - dragOffset.x,
      right: 'auto',
      bottom: 'auto'
    });
  };

  const handlePointerUp = (e) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/rutas-mapeo-total`)
      .then(res => res.json())
      .then(data => {
        // Transform API data to grouped map data
        const grouped = data.reduce((acc, ruta) => {
          let entidad = acc.find(e => e.nombre === ruta.naviera_nombre);
          if (!entidad) {
            entidad = { 
              nombre: ruta.naviera_nombre, 
              color: colors[acc.length % colors.length], 
              rutas: [] 
            };
            acc.push(entidad);
          }

          const escalasDB = ruta.escalas.sort((a, b) => a.orden - b.orden);
          let waypoints = findOriginalWaypoints(ruta.naviera_nombre, ruta.nombre_ruta);

          if (!waypoints) {
            // Fallback a lineas rectas si no se encuentra en el JSON
            waypoints = escalasDB
              .filter(escala => escala.latitud && escala.longitud)
              .map(escala => ({
                nodo: escala.puerto,
                coordinates: [parseFloat(escala.longitud), parseFloat(escala.latitud)],
                tipo: escala.transbordo ? 'Trasbordo' : 'Parada',
                isTransshipment: escala.transbordo,
                isPort: true
              }));
          }

          entidad.rutas.push({
            id_ruta: ruta.ruta_id,
            descripcion: ruta.nombre_ruta,
            origen: ruta.costa_origen,
            destino: escalasDB.length > 0 ? escalasDB[escalasDB.length - 1].puerto : 'Desconocido',
            region: ruta.costa_origen,
            admite_roro: ruta.admite_roro,
            estado: 'Confirmada',
            waypoints: waypoints,
            escalasDB: escalasDB,
            instalaciones: ruta.instalaciones
          });

          return acc;
        }, []);
        setMapData(grouped);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching map data:', err);
        setLoading(false);
      });
  }, []);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    setSelectedNaviera('');
    setSelectedRegion('All');
    setSelectedRouteId('');
    setSelectedRoute(null);
    setCompareElSalvador(false);
    if (setExternalSelection) setExternalSelection(null);
  };

  useEffect(() => {
    if (externalSelection && externalSelection.isCustomRoute) {
      const customRoute = {
        operadorNombre: externalSelection.carrier,
        color: '#00e5ff', // cyan
        origen: externalSelection.origin,
        destino: externalSelection.destination,
        descripcion: `Ruta Cotizada: ${externalSelection.originName} → ${externalSelection.destName}`,
        waypoints: [
          { coordinates: externalSelection.originCoords, isPort: true, tipo: 'Origen', nodo: externalSelection.originName },
          { coordinates: externalSelection.destCoords, isPort: true, tipo: 'Destino', nodo: externalSelection.destName },
          { coordinates: [-89.1086, 13.7025], isPort: true, tipo: 'Aduana', nodo: 'Aduana San Bartolo (Terrestre)', isTerrestrial: true }
        ]
      };
      setSelectedRoute(customRoute);
      return;
    }

    if (externalSelection && mapData.length > 0) {
      if (externalSelection.category) {
        setCategory(externalSelection.category);
      }
      setSelectedNaviera(externalSelection.naviera);
      setSelectedRouteId(externalSelection.rutaId.toString());
      
      const navieraObj = mapData.find(n => n.nombre === externalSelection.naviera);
      if (navieraObj) {
        const routeObj = navieraObj.rutas.find(r => r.id_ruta.toString() === externalSelection.rutaId.toString());
        if (routeObj) {
          setSelectedRoute({ ...routeObj, operadorNombre: navieraObj.nombre, color: navieraObj.color });
        }
      }
    }
  }, [externalSelection, mapData]);

  const activeData = mapData
    .map(entidad => ({
      ...entidad,
      rutas: entidad.rutas.filter(r => r.admite_roro === (category === 'roro'))
    }))
    .filter(entidad => entidad.rutas.length > 0);

  if (loading) {
    return <div style={{ color: 'white', padding: '20px', textAlign: 'center', marginTop: '50px' }}>Cargando datos del mapa desde la base de datos...</div>;
  }

  return (
    <div className="map-container" ref={containerRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Panel de Filtros */}
      {isFilterPanelOpen && (
        <div style={{ position: 'absolute', top: '10px', left: '10px', zIndex: 100, background: 'var(--panel-bg)', padding: '15px', borderRadius: '8px', backdropFilter: 'blur(5px)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '10px', maxWidth: '350px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => handleCategoryChange('fcl')} style={{ background: category === 'fcl' ? 'var(--accent-color)' : '#0d1117', color: 'white', padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--border-color)', cursor: 'pointer', fontSize: '14px', flex: 1 }}>FCL/LCL</button>
              <button onClick={() => handleCategoryChange('roro')} style={{ background: category === 'roro' ? 'var(--accent-color)' : '#0d1117', color: 'white', padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--border-color)', cursor: 'pointer', fontSize: '14px', flex: 1 }}>RO-RO VEHÍCULOS</button>
            </div>
            <button onClick={() => setIsFilterPanelOpen(false)} style={{ background: 'none', border: 'none', color: '#ff5555', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold' }}>X</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Región:</label>
            <div style={{ display: 'flex', gap: '5px' }}>
              <button onClick={() => setSelectedRegion('All')} style={{ background: selectedRegion === 'All' ? '#238636' : '#0d1117', color: 'white', padding: '6px', borderRadius: '4px', border: '1px solid var(--border-color)', cursor: 'pointer', fontSize: '12px', flex: 1 }}>Todas</button>
              <button onClick={() => setSelectedRegion('Pacífico')} style={{ background: selectedRegion === 'Pacífico' ? '#238636' : '#0d1117', color: 'white', padding: '6px', borderRadius: '4px', border: '1px solid var(--border-color)', cursor: 'pointer', fontSize: '12px', flex: 1 }}>Pacífico</button>
              <button onClick={() => setSelectedRegion('Atlántico')} style={{ background: selectedRegion === 'Atlántico' ? '#238636' : '#0d1117', color: 'white', padding: '6px', borderRadius: '4px', border: '1px solid var(--border-color)', cursor: 'pointer', fontSize: '12px', flex: 1 }}>Atlántico</button>
            </div>
          </div>

          <label style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{category === 'fcl' ? 'Naviera FCL/LCL:' : 'Operador RO-RO:'}</label>
          <select 
            value={selectedNaviera} 
            onChange={(e) => {
              setSelectedNaviera(e.target.value);
              setSelectedRouteId('');
              setSelectedRoute(null);
            }}
            style={{ background: '#0d1117', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '8px', fontSize: '14px' }}
          >
            <option value="" disabled>Seleccione Operador</option>
            {activeData.map((entidad, i) => (
              <option key={i} value={entidad.nombre}>{entidad.nombre}</option>
            ))}
          </select>

          {selectedNaviera && (
            <>
              <label style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>Ruta a Auditar:</label>
              <select 
                value={selectedRouteId} 
                onChange={(e) => {
                  const rId = e.target.value;
                  setSelectedRouteId(rId);
                  const naviera = activeData.find(n => n.nombre === selectedNaviera);
                  const route = naviera.rutas.find(r => r.id_ruta.toString() === rId);
                  if (route) {
                    setSelectedRoute({ ...route, operadorNombre: naviera.nombre, color: naviera.color });
                  } else {
                    setSelectedRoute(null);
                  }
                }}
                style={{ background: '#0d1117', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '8px', fontSize: '14px' }}
              >
                <option value="" disabled>Seleccione Ruta</option>
                {activeData.find(e => e.nombre === selectedNaviera)?.rutas
                  .filter(ruta => selectedRegion === 'All' || (ruta.region && ruta.region.includes(selectedRegion)))
                  .map((ruta, i) => (
                    <option key={i} value={ruta.id_ruta}>{ruta.descripcion} {(!ruta.waypoints || ruta.waypoints.length === 0) ? '(Sin trazado)' : ''}</option>
                ))}
              </select>
            </>
          )}

          {category === 'roro' && (
            <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
              <label style={{display: 'flex', alignItems: 'center', gap: '8px', color: '#ffcc00', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px'}}>
                <input type="checkbox" checked={compareElSalvador} onChange={(e) => setCompareElSalvador(e.target.checked)} />
                Prioridad El Salvador (Comparar)
              </label>
            </div>
          )}
        </div>
      )}

      {/* Panel de Detalles de Ruta */}
      {selectedRoute && (
        <div style={{ position: 'absolute', top: panelPos.top, left: panelPos.left, right: panelPos.right, bottom: panelPos.bottom, zIndex: 100, background: 'rgba(13, 17, 23, 0.65)', padding: '20px', borderRadius: '8px', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', border: '1px solid rgba(255, 255, 255, 0.1)', width: '350px', boxShadow: '0 4px 20px rgba(0,0,0,0.6)' }}>
          <div 
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', cursor: isDragging ? 'grabbing' : 'grab' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <h3 style={{ margin: 0, color: 'var(--text-primary)', userSelect: 'none' }}>Detalle de Ruta</h3>
            <button 
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                setSelectedRoute(null);
                setSelectedRouteId('');
                if (setExternalSelection) setExternalSelection(null);
              }} 
              style={{ background: 'none', border: 'none', color: '#ff5555', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold' }}
            >
              X
            </button>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <div><strong>Naviera / Operador:</strong> <span style={{ color: selectedRoute.color }}>{selectedRoute.operadorNombre}</span></div>
            <div><strong>Ruta:</strong> {selectedRoute.descripcion}</div>
            
            <div style={{ borderTop: '1px solid #333', margin: '5px 0' }}></div>
            
            <div><strong>Orden de Escalas (Puertos):</strong></div>
            <ol style={{ paddingLeft: '20px', margin: '5px 0', color: '#e6edf3' }}>
              {selectedRoute.escalasDB && selectedRoute.escalasDB.map((escala, i) => (
                <li key={i} style={{ marginBottom: '4px' }}>
                  {escala.puerto} {escala.transbordo && <span style={{ color: '#FF5722', fontSize: '11px' }}>(Transbordo)</span>}
                </li>
              ))}
            </ol>
            
            <div style={{ borderTop: '1px solid #333', margin: '5px 0' }}></div>
            <div><strong>Estado:</strong> <span style={{ color: '#4ade80' }}>{selectedRoute.estado}</span></div>
          </div>
        </div>
      )}

      <ComposableMap 
        projection="geoAlbers"
        projectionConfig={{ scale: 700, center: [-10, 20] }}
        style={{ width: "100%", height: "100%" }}
      >
        <ZoomableGroup 
          center={mapCenter} 
          zoom={mapZoom} 
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          onMoveEnd={({ coordinates, zoom }) => {
            setMapCenter(coordinates);
            setMapZoom(zoom);
          }}
        >
          <Geographies geography={geoUrlUS}>
            {({ geographies }) =>
              geographies.filter(geo => !["Hawaii", "Puerto Rico", "Alaska"].includes(geo.properties.name)).map((geo) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  onClick={() => {
                    if (onStateClick && geo.properties?.name) {
                      onStateClick(geo.properties.name);
                    }
                  }}
                  onMouseEnter={(e) => {
                    setHoverInfo({ show: true, naviera: '', ruta: '', stateName: geo.properties.name, x: e.clientX, y: e.clientY });
                  }}
                  onMouseMove={(e) => {
                    setHoverInfo(prev => ({ ...prev, x: e.clientX, y: e.clientY }));
                  }}
                  onMouseLeave={() => {
                    setHoverInfo({ show: false, naviera: '', ruta: '', stateName: '', x: 0, y: 0 });
                  }}
                  style={{
                    default: { fill: "var(--map-land)", outline: "none", stroke: "var(--map-border)", strokeWidth: 0.5 },
                    hover: { fill: "var(--accent-hover)", outline: "none", cursor: onStateClick ? "pointer" : "default" },
                    pressed: { fill: "var(--accent-color)", outline: "none" },
                  }}
                />
              ))
            }
          </Geographies>

          <Geographies geography={geoUrlWorld}>
            {({ geographies }) =>
              geographies.filter(geo => visibleCountries.includes(geo.properties.name)).map((geo) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  onClick={() => {
                    if (onStateClick && geo.properties?.name) {
                      onStateClick(geo.properties.name);
                    }
                  }}
                  onMouseEnter={(e) => {
                    setHoverInfo({ show: true, naviera: '', ruta: '', stateName: geo.properties.name, x: e.clientX, y: e.clientY });
                  }}
                  onMouseMove={(e) => {
                    setHoverInfo(prev => ({ ...prev, x: e.clientX, y: e.clientY }));
                  }}
                  onMouseLeave={() => {
                    setHoverInfo({ show: false, naviera: '', ruta: '', stateName: '', x: 0, y: 0 });
                  }}
                  style={{
                    default: { fill: "var(--map-land)", outline: "none", stroke: "var(--map-border)", strokeWidth: 0.5 },
                    hover: { fill: "var(--accent-hover)", outline: "none", cursor: onStateClick ? "pointer" : "default" },
                    pressed: { fill: "var(--accent-color)", outline: "none" },
                  }}
                />
              ))
            }
          </Geographies>

          {/* Renderizar Ruta Seleccionada (Incluyendo Custom Routes) */}
          {selectedRoute && (
            <g>
              {(() => {
                const lines = [];
                const waypoints = selectedRoute.waypoints || [];
                for (let i = 0; i < waypoints.length - 1; i++) {
                  const from = waypoints[i]?.coordinates;
                  const to = waypoints[i + 1]?.coordinates;
                  if (from && to && from.length === 2 && to.length === 2) {
                    lines.push({
                      from,
                      to,
                      isDashed: waypoints[i].isTransshipment,
                      isTerrestrial: waypoints[i+1].isTerrestrial
                    });
                  }
                }
                
                return (
                  <>
                    {lines.map((line, lIdx) => (
                      <Line
                        key={`custom-line-${lIdx}`}
                        from={line.from}
                        to={line.to}
                        stroke={line.isTerrestrial ? "#00E676" : (selectedRoute.color || "#00e5ff")}
                        strokeWidth={line.isTerrestrial ? 3 : 4}
                        strokeDasharray={line.isTerrestrial ? "3,3" : (line.isDashed ? "5,5" : "none")}
                        strokeLinecap="round"
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={(e) => {
                          setHoverInfo({ show: true, naviera: selectedRoute.operadorNombre, ruta: selectedRoute.descripcion, x: e.clientX, y: e.clientY });
                        }}
                        onMouseLeave={() => {
                          setHoverInfo({ show: false, naviera: '', ruta: '', x: 0, y: 0 });
                        }}
                      />
                    ))}
                    {waypoints.map((wp, wpIdx) => {
                      if (wp.isPort === false || !wp.coordinates) return null;
                      return (
                        <Marker 
                          key={`custom-marker-${wpIdx}`} 
                          coordinates={wp.coordinates}
                        >
                          <circle r={5} fill={selectedRoute.color || "#00e5ff"} stroke="#fff" strokeWidth={2} />
                          <text textAnchor="middle" y={-12} style={{ fontFamily: "Inter, sans-serif", fill: "#fff", fontSize: "12px", fontWeight: "bold", textShadow: "1px 1px 2px #000" }}>
                            {wp.nodo}
                          </text>
                        </Marker>
                      );
                    })}
                  </>
                );
              })()}
            </g>
          )}

          {activeData
            .filter(entidad => entidad.nombre === selectedNaviera && !selectedRoute)
            .map((entidad, eIdx) => {
              
              const routesToRender = entidad.rutas.filter(ruta => {
                if (ruta.id_ruta.toString() !== selectedRouteId) return false;
                if (!ruta.waypoints || ruta.waypoints.length === 0) return false;
                return true;
              });

              return (
                <React.Fragment key={`entidad-${eIdx}`}>
                  {routesToRender.map((ruta, rIdx) => {
                    const offset = (eIdx % 10) * 0.25 - 1.0; 
                    const lines = [];
                    let hasGuatePort = false;
                    let guateCoords = null;

                    for (let i = 0; i < ruta.waypoints.length - 1; i++) {
                      lines.push({
                        from: [ruta.waypoints[i].coordinates[0] + offset, ruta.waypoints[i].coordinates[1] + offset],
                        to: [ruta.waypoints[i + 1].coordinates[0] + offset, ruta.waypoints[i + 1].coordinates[1] + offset],
                        isDashed: ruta.waypoints[i].isTransshipment
                      });
                    }

                    // Identificar si la ruta toca un puerto atlántico en Guatemala
                    const guatePort = ruta.waypoints.find(w => w.nodo.includes('Santo Tomás') || w.nodo.includes('Barrios'));
                    if (guatePort) {
                      hasGuatePort = true;
                      guateCoords = guatePort.coordinates;
                      // Agregar línea terrestre hacia San Salvador
                      lines.push({
                        from: [guateCoords[0] + offset, guateCoords[1] + offset],
                        to: [-89.1872 + offset, 13.6929 + offset], // San Salvador coords
                        isDashed: true,
                        isTerrestrial: true
                      });
                    }
                    
                    const isRoro = category === 'roro';

                    return (
                      <React.Fragment key={`ruta-${rIdx}`}>
                        {lines.map((line, lIdx) => (
                          <Line
                            key={`line-${eIdx}-${rIdx}-${lIdx}`}
                            from={line.from}
                            to={line.to}
                            stroke={line.isTerrestrial ? "#00E676" : entidad.color}
                            strokeWidth={isRoro ? 3 : 2}
                            strokeDasharray={line.isDashed ? (line.isTerrestrial ? "3,3" : "5,5") : "none"}
                            strokeLinecap="round"
                            style={{ cursor: 'pointer', transition: 'stroke-width 0.2s' }}
                            onMouseEnter={(e) => {
                              setHoverInfo({ show: true, naviera: entidad.nombre, ruta: ruta.descripcion, x: e.clientX, y: e.clientY });
                            }}
                            onMouseMove={(e) => {
                              setHoverInfo(prev => ({ ...prev, x: e.clientX, y: e.clientY }));
                            }}
                            onMouseLeave={() => {
                              setHoverInfo({ show: false, naviera: '', ruta: '', x: 0, y: 0 });
                            }}
                            onClick={() => {
                              setSelectedRoute({ ...ruta, operadorNombre: entidad.nombre, color: entidad.color });
                            }}
                          />
                        ))}
                        {ruta.waypoints.map((wp, wpIdx) => {
                          if (wp.isPort === false) return null; // No dibujar marcadores para puntos de navegación
                          return (
                            <Marker 
                              key={`marker-${eIdx}-${rIdx}-${wpIdx}`} 
                              coordinates={wp.coordinates}
                              onClick={() => {
                                setSelectedRoute({ ...ruta, operadorNombre: entidad.nombre, color: entidad.color });
                              }}
                              style={{ cursor: 'pointer' }}
                            >
                              <circle r={wp.isTransshipment ? 5 : 4} fill={wp.isTransshipment ? "#FF5722" : "#0d1117"} stroke={entidad.color} strokeWidth={2} />
                              <text textAnchor="middle" style={{ fontFamily: "Inter, system-ui, sans-serif", textShadow: "1px 1px 2px #000" }}>
                                <tspan x="0" y="-10" fontSize="10px" fill="#e6edf3" fontWeight="normal">{wp.nodo}</tspan>
                              </text>
                            </Marker>
                          )
                        })}

                        {/* Marcador Terrestre San Salvador si aplica */}
                        {hasGuatePort && (
                          <Marker 
                            key={`marker-ss-${eIdx}-${rIdx}`} 
                            coordinates={[-89.1872, 13.6929]}
                            style={{ cursor: 'pointer' }}
                            onClick={() => setSelectedRoute({ ...ruta, operadorNombre: entidad.nombre, color: entidad.color })}
                          >
                            <rect x="-3" y="-3" width="6" height="6" fill="#FFC107" stroke="#000" strokeWidth={1} />
                            <text textAnchor="middle" style={{ fontFamily: "Inter, system-ui, sans-serif", textShadow: "1px 1px 2px #000" }}>
                              <tspan x="0" y="10" fontSize="9px" fill="#FFC107" fontWeight="bold">San Salvador (Destino Terrestre)</tspan>
                            </text>
                          </Marker>
                        )}

                        {/* Marcadores de Instalaciones asociadas a la ruta */}
                        {ruta.instalaciones && ruta.instalaciones.filter(i => i.latitud && i.longitud).map((inst, iIdx) => (
                          <Marker 
                            key={`inst-${eIdx}-${rIdx}-${iIdx}`} 
                            coordinates={[parseFloat(inst.longitud), parseFloat(inst.latitud)]}
                          >
                            <rect x="-4" y="-4" width="8" height="8" fill="#FFC107" stroke="#000" strokeWidth={1} />
                            <text textAnchor="middle" style={{ fontFamily: "Inter, system-ui, sans-serif", textShadow: "1px 1px 2px #000" }}>
                              <tspan x="0" y="12" fontSize="8px" fill="#FFC107" fontWeight="bold">{inst.tipo}</tspan>
                            </text>
                          </Marker>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              );
            })}

          {/* Marcador de la Ubicación del Usuario (Intake) y Líneas Terrestres */}
          {userLocation && userLocation.lat && userLocation.lon && !isNaN(parseFloat(userLocation.lon)) && !isNaN(parseFloat(userLocation.lat)) && (
            (() => {
              const uLon = parseFloat(userLocation.lon);
              const uLat = parseFloat(userLocation.lat);
              
              return (
                <>
                  {/* Líneas a los Puertos Sugeridos (Dibujamos todas las rutas, destacando la seleccionada) */}
                  {hubLocations && Array.isArray(hubLocations.ports) && hubLocations.ports.map((port, index) => {
                    if (!port || isNaN(parseFloat(port.lon)) || isNaN(parseFloat(port.lat))) return null;
                    
                    const hasSelected = hubLocations.ports.some(p => p.selected);
                    // Si hay uno seleccionado, destacamos solo ese. Si no hay seleccionado, destacamos el primero.
                    const isHighlighted = port.selected || (!hasSelected && index === 0);
                    
                    let lineColor = isHighlighted ? "#FFC107" : "rgba(255, 193, 7, 0.3)";
                    if (port.isDirectTerrestrial) {
                      lineColor = isHighlighted ? "#00E676" : "rgba(0, 230, 118, 0.3)";
                    }
                    
                    const strokeWidth = isHighlighted ? 2.5 : 1.5;
                    const pLon = parseFloat(port.lon);
                    const pLat = parseFloat(port.lat);
                    
                    // Prevenir crash si las coordenadas son exactamente idénticas (d3-geo falla)
                    if (Math.abs(uLon - pLon) < 0.01 && Math.abs(uLat - pLat) < 0.01) return null;

                    return (
                      <React.Fragment key={`port-route-${index}`}>
                        {/* Dibujar la ruta real usando la geometría si existe */}
                        {port.geometry ? (
                          (() => {
                            const lines = [];
                            const coords = port.geometry;
                            for (let i = 0; i < coords.length - 1; i++) {
                              lines.push({
                                from: coords[i],
                                to: coords[i+1]
                              });
                            }
                            return lines.map((segment, sIdx) => (
                              <Line
                                key={`segment-${sIdx}`}
                                coordinates={[segment.from, segment.to]}
                                stroke={lineColor}
                                strokeWidth={strokeWidth}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            ));
                          })()
                        ) : (
                          <Line
                            coordinates={[[uLon, uLat], [pLon, pLat]]}
                            stroke={lineColor}
                            strokeWidth={strokeWidth}
                            strokeDasharray="4 4"
                            strokeLinecap="round"
                          />
                        )}

                        {/* Marcador de distancia cerca del puerto (minimalista) */}
                        {(() => {
                            const midPoint = port.geometry ? port.geometry[Math.floor(port.geometry.length * 0.85)] : [(uLon * 0.15 + pLon * 0.85), (uLat * 0.15 + pLat * 0.85)];
                            return (
                                <Marker coordinates={midPoint}>
                                  <rect x="-20" y="-10" width="40" height="20" fill={isHighlighted ? "rgba(22, 27, 34, 0.85)" : "rgba(22, 27, 34, 0.4)"} rx="10" />
                                  <text textAnchor="middle" y="3" style={{ fontFamily: "Inter, system-ui, sans-serif", fontSize: "10px", fill: lineColor, fontWeight: "bold" }}>
                                    {Math.round(port.distance || 0)} mi
                                  </text>
                                </Marker>
                            );
                        })()}



                        {/* Marcador adicional en el propio puerto para "alumbrarlo" */}
                        <Marker coordinates={[pLon, pLat]}>
                           <circle r={isHighlighted ? 5 : 3} fill={lineColor} opacity={isHighlighted ? "0.9" : "0.5"} />
                           <text textAnchor="middle" y="14" style={{ fontFamily: "Inter, system-ui, sans-serif", fontSize: "10px", fill: isHighlighted ? "#e6edf3" : "rgba(230, 237, 243, 0.6)", textShadow: "1px 1px 2px #000" }}>
                             {port.name}
                           </text>
                        </Marker>
                      </React.Fragment>
                    );
                  })}

                  <Marker coordinates={[uLon, uLat]}>
                    <g
                      fill="none"
                      stroke="#FF5252"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      transform="translate(-12, -24)"
                    >
                      <circle cx="12" cy="10" r="3" />
                      <path d="M12 21.7C17.3 17 20 13 20 10a8 8 0 1 0-16 0c0 3 2.7 7 8 11.7z" fill="#FF5252" fillOpacity="0.2" />
                    </g>
                    <text textAnchor="middle" y="5" style={{ fontFamily: "Inter, system-ui, sans-serif", fontSize: "12px", fill: "#FF5252", fontWeight: "bold", textShadow: "1px 1px 2px #000" }}>
                      {userLocation.city}, {userLocation.state}
                    </text>
                  </Marker>
                </>
              );
            })()
          )}

        </ZoomableGroup>
      </ComposableMap>

      {/* Controles de Zoom (+ / - / Restablecer) */}
      <div
        style={{
          position: 'absolute',
          bottom: '20px',
          right: '20px',
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--panel-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '10px',
          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.2)',
          overflow: 'hidden'
        }}
      >
        <button
          type="button"
          onClick={handleZoomIn}
          disabled={mapZoom >= MAX_ZOOM}
          title="Acercar (+)"
          aria-label="Acercar mapa"
          style={{
            width: '38px',
            height: '38px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            borderBottom: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            cursor: mapZoom >= MAX_ZOOM ? 'not-allowed' : 'pointer',
            opacity: mapZoom >= MAX_ZOOM ? 0.4 : 1
          }}
        >
          <Plus size={18} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={mapZoom <= MIN_ZOOM}
          title="Alejar (-)"
          aria-label="Alejar mapa"
          style={{
            width: '38px',
            height: '38px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            borderBottom: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            cursor: mapZoom <= MIN_ZOOM ? 'not-allowed' : 'pointer',
            opacity: mapZoom <= MIN_ZOOM ? 0.4 : 1
          }}
        >
          <Minus size={18} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          onClick={handleResetZoom}
          title="Restablecer vista"
          aria-label="Restablecer vista del mapa"
          style={{
            width: '38px',
            height: '34px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer'
          }}
        >
          <RotateCcw size={15} />
        </button>
      </div>

      {hoverInfo.show && (
        <div style={{
          position: 'fixed',
          top: hoverInfo.y + 15,
          left: hoverInfo.x + 15,
          background: 'var(--panel-bg)',
          color: 'var(--text-primary)',
          padding: '8px 12px',
          borderRadius: '6px',
          border: '1px solid var(--border-color)',
          fontSize: '12px',
          pointerEvents: 'none',
          zIndex: 1000,
          boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
          backdropFilter: 'blur(5px)'
        }}>
          {hoverInfo.naviera && <strong>{hoverInfo.naviera}</strong>}
          {hoverInfo.ruta && <div style={{ color: 'var(--text-secondary)' }}>{hoverInfo.ruta}</div>}
          {hoverInfo.stateName && <strong>{hoverInfo.stateName}</strong>}
        </div>
      )}
    </div>
  );
}
