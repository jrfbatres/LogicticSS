import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, Book, DollarSign } from 'lucide-react';
import Glossary from './Glossary';
import RateEngineDashboard from './RateEngineDashboard';

export default function AgentPanel({ onViewRoute, onUserLocationFound, onHubsUpdate, onPortSelected, onVehiclesUpdate }) {
  const [input, setInput] = useState('');
  const [chatState, setChatState] = useState('AWAITING_CITY');
  const [userCity, setUserCity] = useState('');
  const [userState, setUserState] = useState('');
  const [possibleLocations, setPossibleLocations] = useState([]);
  const [vehicleInfo, setVehicleInfo] = useState({ type: '', makeModel: '', year: '', title: '' });
  const [vehiclesList, setVehiclesList] = useState([]);
  const [pendingPortSelection, setPendingPortSelection] = useState(null);
  const [pendingCentro, setPendingCentro] = useState(null);
  const [activeTab, setActiveTab] = useState('rates');

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const [messages, setMessages] = useState([
    { role: 'agent', text: '¡Hola! Para empezar a buscar las mejores opciones, dime: ¿Desde qué ciudad y estado en los Estados Unidos deseas enviar tu vehículo?' }
  ]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, chatState]);

  const handleSend = (e) => {
    if (e.key === 'Enter' || e.type === 'click') {
      if (!input.trim()) return;
      const userInput = input;
      setMessages(prev => [...prev, { role: 'user', text: userInput }]);
      setInput('');

      if (chatState === 'AWAITING_CITY') {
        setUserCity(userInput);
        setChatState('FETCHING_STATES');
        setMessages(prev => [...prev, { role: 'agent', text: `Buscando "${userInput}"...` }]);
        fetchPossibleStates(userInput);
      } else if (chatState === 'AWAITING_STATE_SELECTION') {
        const typedState = userInput.toLowerCase();
        const match = possibleLocations.find(l => l.state.toLowerCase() === typedState);
        if (match) {
           handleSelectState(match);
        } else {
           setMessages(prev => [...prev, { role: 'agent', text: `Por favor selecciona uno de los estados provistos, o escribe el nombre completo.` }]);
        }
      } else if (chatState === 'VEHICLE_MAKE_MODEL') {
        setVehicleInfo(prev => ({ ...prev, makeModel: userInput }));
        setTimeout(() => {
          setMessages(prev => [...prev, { role: 'agent', text: 'Perfecto. ¿Cuál es el AÑO exacto de fabricación? (Escribe solo el número, ej. 2018).' }]);
          setChatState('VEHICLE_YEAR');
        }, 500);
      } else if (chatState === 'VEHICLE_YEAR') {
        const year = parseInt(userInput);
        if (isNaN(year) || year < 1900 || year > new Date().getFullYear() + 1) {
          setTimeout(() => {
            setMessages(prev => [...prev, { role: 'agent', text: 'Ese no parece un año válido. Por favor escribe un año de 4 dígitos (ej. 2018).' }]);
          }, 500);
          return;
        }
        setVehicleInfo(prev => ({ ...prev, year: year }));
        setTimeout(() => {
          setMessages(prev => [...prev, { 
            role: 'agent', 
            type: 'vehicle_title_selection',
            text: 'Casi listos. ¿Cuál es el estado del Título del vehículo? (Nota: Solo se aceptan Clean o Salvage sin golpes).',
            options: ['Clean', 'Salvage (Sin Golpes)', 'Otro / Tiene Golpes']
          }]);
          setChatState('VEHICLE_TITLE');
        }, 500);
      } else if (chatState === 'PROCESSING' || chatState === 'FETCHING_STATES') {
        // Do nothing, waiting for processing
      }
    }
  };

  const fetchPossibleStates = async (city) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?city=${encodeURIComponent(city)}&country=USA&format=json&addressdetails=1`);
      const data = await res.json();
      
      if (!data || data.length === 0) {
         setMessages(prev => [...prev, { role: 'agent', text: `No pude encontrar la ciudad "${city}" en EE. UU. Por favor intenta con otra.` }]);
         setChatState('AWAITING_CITY');
         return;
      }
      
      const uniqueStates = [];
      const locations = [];
      data.forEach(item => {
         const state = item.address?.state;
         if (state && !uniqueStates.includes(state)) {
            uniqueStates.push(state);
            locations.push({
               city: city,
               state: state,
               lat: parseFloat(item.lat),
               lon: parseFloat(item.lon)
            });
         }
      });

      if (locations.length === 0) {
         setMessages(prev => [...prev, { role: 'agent', text: `No pude encontrar los estados para "${city}". Escribe tu ciudad de nuevo.` }]);
         setChatState('AWAITING_CITY');
         return;
      }

      setPossibleLocations(locations);
      
      setMessages(prev => [...prev, { 
         role: 'agent', 
         type: 'state_selection', 
         text: `Encontré "${city}" en varios estados. ¿De cuál de estos me hablas?`,
         options: locations 
      }]);
      setChatState('AWAITING_STATE_SELECTION');
      
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'agent', text: 'Error de conexión. Intenta de nuevo.' }]);
      setChatState('AWAITING_CITY');
    }
  };

  const handleSelectState = (location) => {
     setUserState(location.state);
     if (input) setInput('');
     setMessages(prev => {
        const lastMsg = prev[prev.length-1];
        if (lastMsg.role === 'user' && lastMsg.text.toLowerCase() === location.state.toLowerCase()) {
           return prev;
        }
        return [...prev, { role: 'user', text: location.state }];
     });
     
     setMessages(prev => [...prev, { role: 'agent', text: `Procesando tu ubicación (${location.city}, ${location.state}) y buscando puertos cercanos...` }]);
     setChatState('PROCESSING');
     processIntakeWithCoords(location.city, location.state, location.lat, location.lon);
  };

  const handleSelectPort = (selectedPort, closestCentro) => {
     setPendingPortSelection(selectedPort);
     setPendingCentro(closestCentro);
     if (onPortSelected) onPortSelected(selectedPort);
     
     setMessages(prev => [...prev, { role: 'user', text: `${selectedPort.puerto} (${Math.round(selectedPort.distance)} mi)` }]);
     
     // Reiniciamos la lista de vehículos si empiezan un nuevo ciclo
     setVehiclesList([]);
     if (onVehiclesUpdate) onVehiclesUpdate([]);
     setVehicleInfo({ type: '', makeModel: '', year: '', title: '' });
     
     setMessages(prev => [...prev, { 
       role: 'agent', 
       type: 'vehicle_type_selection',
       text: '¡Excelente elección! Para poder darte las rutas exactas, necesito validar tu vehículo. ¿Qué tipo de vehículo deseas enviar?',
       options: ['Auto (Menaje)', 'Camión', 'Motocicleta', 'ATV/UTV']
     }]);
     setChatState('VEHICLE_TYPE');
  };

  const handleRouteSelect = (ruta) => {
    setMessages(prev => [...prev, { role: 'user', text: `Seleccioné la ruta de ${ruta.naviera} (${ruta.nombre_ruta})` }]);
    setMessages(prev => [...prev, { role: 'agent', text: '¡Perfecto! Ruta confirmada y lista para el proceso de envío. ¿En qué más puedo ayudarte?' }]);
    setChatState('IDLE');
  };

  const handleVehicleTypeSelect = (type) => {
    setVehicleInfo(prev => ({ ...prev, type }));
    setMessages(prev => [...prev, { role: 'user', text: type }]);
    setMessages(prev => [...prev, { role: 'agent', text: 'Entendido. Por favor escribe la MARCA y MODELO del vehículo (ej. Toyota Corolla).' }]);
    setChatState('VEHICLE_MAKE_MODEL');
  };

  const handleVehicleTitleSelect = (title) => {
    const vInfo = { ...vehicleInfo, title };
    setVehicleInfo(vInfo);
    setMessages(prev => [...prev, { role: 'user', text: title }]);
    
    setTimeout(() => {
      validateVehicle(vInfo);
    }, 500);
  };

  const showRouteResults = (hasCamion) => {
     if (pendingPortSelection) {
        const filteredRutas = pendingPortSelection.rutas.filter(r => hasCamion ? r.category === 'roro' : true);
        
        setMessages(prev => [...prev, { 
           role: 'agent', 
           type: 'route_results', 
           data: { ...pendingPortSelection, rutas: filteredRutas, centro: pendingCentro }
        }]);
        setChatState('IDLE');
     }
  };

  const calculateContainerSpace = (finalList) => {
      let totalLength = 0;
      let hasCamion = false;
      
      finalList.forEach(veh => {
         if (veh.type === 'Camión') hasCamion = true;
         // Sumamos el largo del vehículo + la tara de 0.40m por carro
         totalLength += (veh.length + 0.40);
      });
      
      let containerSuggestion = '';
      if (totalLength <= 5.9 && !hasCamion) {
         containerSuggestion = '1 Contenedor de 20 pies (20\')';
      } else if (totalLength <= 12.0) {
         containerSuggestion = '1 Contenedor de 40 pies (40\' HC)';
      } else {
         const qty40 = Math.ceil(totalLength / 12.0);
         containerSuggestion = `${qty40} Contenedores de 40 pies (40\' HC)`;
      }

      setMessages(prev => [...prev, { 
         role: 'agent', 
         text: `📦 **CÁLCULO DE ESPACIO:**\nTienes ${finalList.length} vehículo(s).\nLongitud total estimada requerida: **${totalLength.toFixed(2)} metros** *(incluye 40cm de separación obligatoria por cada uno)*.\n\nSugerencia Logística: Necesitarás aproximadamente **${containerSuggestion}**.` 
      }]);
      
      setTimeout(() => {
          showRouteResults(hasCamion);
      }, 1000);
  };

  const handleAddAnotherSelection = (choice) => {
     setMessages(prev => [...prev, { role: 'user', text: choice }]);
     if (choice === 'Sí, agregar otro') {
        setVehicleInfo({ type: '', makeModel: '', year: '', title: '' }); // reset local
        setMessages(prev => [...prev, { 
           role: 'agent', 
           type: 'vehicle_type_selection',
           text: '¿Qué tipo de vehículo adicional deseas enviar?',
           options: ['Auto (Menaje)', 'Camión', 'Motocicleta', 'ATV/UTV']
        }]);
        setChatState('VEHICLE_TYPE');
     } else {
        calculateContainerSpace(vehiclesList);
     }
  };

  const validateVehicle = (v) => {
    if (v.title === 'Otro / Tiene Golpes') {
      setMessages(prev => [...prev, { role: 'agent', type: 'error_msg', text: '❌ RECHAZADO: El vehículo no cumple con las políticas. Los títulos que no sean "Clean" o "Salvage" puro (sin golpes) no son aceptados para importación.' }]);
      setChatState('IDLE');
      return;
    }

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth(); 
    
    let effectiveYear = currentYear;
    if (currentMonth >= 8) {
      effectiveYear = currentYear + 1;
    }

    const age = effectiveYear - v.year;
    let success = false;
    
    if (v.type === 'Auto (Menaje)' || v.type === 'Motocicleta' || v.type === 'ATV/UTV') {
      if (age > 8) {
        let msg = `❌ RECHAZADO: El vehículo tiene ${age} años de antigüedad calculada al momento de ingreso a aduanas. El límite para Autos, Motos y ATV es de 8 años.`;
        if (currentMonth >= 8) {
           msg += `\n(Nota: Como estamos en Septiembre o posterior, se considera que ingresará en aduanas en ${effectiveYear}, por lo que se cuenta un año más de antigüedad).`;
        }
        setMessages(prev => [...prev, { role: 'agent', type: 'error_msg', text: msg }]);
      } else {
        setMessages(prev => [...prev, { role: 'agent', type: 'success_msg', text: `✅ ¡PROCEDE! El vehículo ${v.makeModel} del ${v.year} cumple con el límite de antigüedad (${age} años calculados) y el estado de título es limpio.` }]);
        success = true;
      }
    } else if (v.type === 'Camión') {
      if (age > 15) {
        let msg = `❌ RECHAZADO: El camión tiene ${age} años de antigüedad calculada al momento de ingreso. El límite para Camiones es de 15 años.`;
        if (currentMonth >= 8) {
           msg += `\n(Nota: Como estamos en Septiembre o posterior, se considera que ingresará en aduanas en ${effectiveYear}, por lo que se cuenta un año más de antigüedad).`;
        }
        setMessages(prev => [...prev, { role: 'agent', type: 'error_msg', text: msg }]);
      } else {
        setMessages(prev => [...prev, { role: 'agent', type: 'success_msg', text: `✅ ¡PROCEDE! Tu Camión ${v.makeModel} del ${v.year} cumple con todas las regulaciones aduanales de antigüedad (${age} años calculados) y estado de título.` }]);
        success = true;
      }
    }
    
    if (success) {
      // Calculate length
      let length = 4.5;
      const name = v.makeModel.toLowerCase();
      if (name.includes('suv') || name.includes('jeep') || name.includes('explorer') || name.includes('tahoe') || name.includes('suburban') || name.includes('f-150') || name.includes('silverado') || name.includes('ram') || name.includes('camioneta') || name.includes('pickup')) {
         length = 5.5;
      }
      if (v.type === 'Camión') {
         length = 6.5;
      }
      const vehicleWithDims = { ...v, length };
      
      setVehiclesList(prev => {
         const newList = [...prev, vehicleWithDims];
         if (onVehiclesUpdate) onVehiclesUpdate(newList);
         
         // Mostramos la pregunta con el timeout para asegurar que newList ya esté procesado
         setTimeout(() => {
            setMessages(m => [...m, { 
              role: 'agent', 
              type: 'add_another_selection',
              text: '¿Deseas enviar otro vehículo en este mismo embarque?',
              options: ['Sí, agregar otro', 'No, calcular espacio y ver rutas']
            }]);
            setChatState('ADD_ANOTHER_VEHICLE');
         }, 500);
         return newList;
      });
    } else {
      setChatState('IDLE');
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 3958.8; // Radius of the Earth in miles
    const rlat1 = lat1 * (Math.PI/180);
    const rlat2 = lat2 * (Math.PI/180);
    const difflat = rlat2 - rlat1;
    const difflon = (lon2 - lon1) * (Math.PI/180);
    const d = 2 * R * Math.asin(Math.sqrt(Math.sin(difflat/2)*Math.sin(difflat/2)+Math.cos(rlat1)*Math.cos(rlat2)*Math.sin(difflon/2)*Math.sin(difflon/2)));
    return d;
  };

  const processIntakeWithCoords = async (city, state, userLat, userLon) => {
    try {

      // 2. Fetch routes
      const rutasRes = await fetch('http://localhost:5000/api/rutas-mapeo-total');
      const rutasData = await rutasRes.json();

      // 3. Find unique origin ports AND unique centers (Warehouse / CFS)
      const origins = [];
      const centros = [];

      rutasData.forEach(ruta => {
         const escalas = ruta.escalas.sort((a,b) => a.orden - b.orden);
         if (escalas.length > 0) {
            const origin = escalas[0];
            if (origin.latitud && origin.longitud) {
               let existing = origins.find(o => o.puerto === origin.puerto);
               if (!existing) {
                  existing = { puerto: origin.puerto, lat: parseFloat(origin.latitud), lon: parseFloat(origin.longitud), rutas: [] };
                  origins.push(existing);
               }
               // Add route only if it's not already in the list for this port
               if (!existing.rutas.some(r => r.id === ruta.ruta_id)) {
                 existing.rutas.push({ naviera: ruta.naviera_nombre, id: ruta.ruta_id, nombre_ruta: ruta.nombre_ruta, category: ruta.admite_roro ? 'roro' : 'fcl' });
               }
            }
         }

         // Procesar Centros de Acopio (Warehouse / CFS)
         if (ruta.instalaciones && ruta.instalaciones.length > 0) {
            ruta.instalaciones.forEach(inst => {
               if (inst.latitud && inst.longitud && inst.tipo.toLowerCase().includes('warehouse')) {
                  let existing = centros.find(c => c.ciudad === inst.ciudad);
                  if (!existing) {
                     centros.push({
                        nombre: `${inst.ciudad}, ${inst.estado_usa} (${inst.tipo})`,
                        lat: parseFloat(inst.latitud),
                        lon: parseFloat(inst.longitud)
                     });
                  }
               }
            });
         }
      });

      // 4. Calculate distances
      origins.forEach(o => {
         o.distance = calculateDistance(userLat, userLon, o.lat, o.lon);
         o.distanceKm = o.distance * 1.60934;
      });

      centros.forEach(c => {
         c.distanceMiles = calculateDistance(userLat, userLon, c.lat, c.lon);
         c.distanceKm = c.distanceMiles * 1.60934;
      });

      // 5. Sort by distance and pick the closest
      origins.sort((a, b) => a.distance - b.distance);
      centros.sort((a, b) => a.distanceMiles - b.distanceMiles);

      const closest = origins[0];
      const top3Origins = origins.slice(0, 3);
      const closestCentro = centros.length > 0 ? centros[0] : null;

      if (onUserLocationFound) {
        onUserLocationFound({ city, state, lat: userLat, lon: userLon }, top3Origins, closestCentro);
      }

      if (!closest) {
         setMessages(prev => [...prev, { role: 'agent', text: "Lo siento, no pude encontrar ningún puerto de origen en la base de datos." }]);
         setChatState('IDLE');
         return;
      }

      setMessages(prev => [...prev, { 
         role: 'agent', 
         type: 'port_selection', 
         text: `Encontré estos puertos cercanos a ti en el mapa. ¿Desde cuál te gustaría enviar tu vehículo?`,
         options: top3Origins,
         centro: closestCentro
      }]);
      setChatState('AWAITING_PORT_SELECTION');

    } catch(e) {
      console.error(e);
      setMessages(prev => [...prev, { role: 'agent', text: 'Hubo un error procesando tu solicitud. Por favor revisa tu conexión y escribe una ciudad nuevamente.' }]);
      setChatState('AWAITING_CITY');
    }
  };

  return (
    <div className="agent-panel">
      <div className="agent-header" style={{ display: 'flex', padding: 0 }}>
        <div 
          onClick={() => setActiveTab('rates')} 
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', cursor: 'pointer', background: activeTab === 'rates' ? 'var(--bg-color)' : 'transparent', borderTop: activeTab === 'rates' ? '2px solid var(--accent-color)' : '2px solid transparent' }}
        >
          <DollarSign size={16} color={activeTab === 'rates' ? 'var(--accent-color)' : 'var(--text-secondary)'} />
          <span style={{ color: activeTab === 'rates' ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '0.85rem' }}>Cotizar</span>
        </div>
        <div 
          onClick={() => setActiveTab('chat')} 
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', cursor: 'pointer', background: activeTab === 'chat' ? 'var(--bg-color)' : 'transparent', borderTop: activeTab === 'chat' ? '2px solid var(--accent-color)' : '2px solid transparent' }}
        >
          <Bot size={16} color={activeTab === 'chat' ? 'var(--accent-color)' : 'var(--text-secondary)'} />
          <span style={{ color: activeTab === 'chat' ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '0.85rem' }}>Asistente</span>
        </div>
        <div 
          onClick={() => setActiveTab('glossary')} 
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', cursor: 'pointer', background: activeTab === 'glossary' ? 'var(--bg-color)' : 'transparent', borderTop: activeTab === 'glossary' ? '2px solid var(--accent-color)' : '2px solid transparent' }}
        >
          <Book size={16} color={activeTab === 'glossary' ? 'var(--accent-color)' : 'var(--text-secondary)'} />
          <span style={{ color: activeTab === 'glossary' ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '0.85rem' }}>Diccionario</span>
        </div>
      </div>
      
      <div style={{ display: activeTab === 'chat' ? 'flex' : 'none', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
        <div className="agent-chat" style={{ overflowY: 'auto' }}>
        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-message ${msg.role}`} style={{ marginBottom: '10px' }}>
            {msg.type === 'route_results' ? (
              <div style={{ background: '#161b22', padding: '12px', borderRadius: '8px', border: '1px solid #30363d', marginTop: '5px' }}>
                <h4 style={{ margin: '0 0 10px 0', color: '#58a6ff' }}>Puerto de Origen Sugerido</h4>
                <div style={{ marginBottom: '12px', fontSize: '13px', color: '#e6edf3' }}>
                  <strong>Puerto:</strong> {msg.data.puerto} <br/>
                  <strong>Distancia al Puerto:</strong> {Math.round(msg.data.distance)} millas ({Math.round(msg.data.distanceKm)} km)
                </div>
                {msg.data.centro && (
                  <div style={{ marginBottom: '12px', fontSize: '13px', color: '#e6edf3', borderTop: '1px solid #30363d', paddingTop: '8px' }}>
                    <strong>Centro de Acopio (Warehouse) Más Cercano:</strong><br/>
                    <span style={{ color: '#ffcc00' }}>{msg.data.centro.nombre}</span><br/>
                    <strong>Distancia Terrestre:</strong> {Math.round(msg.data.centro.distanceMiles)} millas ({Math.round(msg.data.centro.distanceKm)} km)
                  </div>
                )}
                <div style={{ fontSize: '13px', marginBottom: '8px', color: '#8b949e', borderTop: '1px solid #30363d', paddingTop: '8px' }}><strong>Rutas Marítimas Disponibles:</strong></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {msg.data.rutas.map((ruta, rIdx) => (
                    <div key={rIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0d1117', padding: '8px 10px', borderRadius: '6px', border: '1px solid #21262d' }}>
                      <div style={{ fontSize: '12px', color: '#c9d1d9', flex: 1, marginRight: '10px' }}>
                         <div style={{ color: '#ffcc00', fontWeight: 'bold' }}>{ruta.naviera}</div>
                         <div style={{ fontSize: '11px', opacity: 0.8 }}>{ruta.nombre_ruta}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button 
                          onClick={() => onViewRoute && onViewRoute(ruta.naviera, ruta.id, ruta.category)}
                          style={{ background: '#238636', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                        >Ver</button>
                        <button 
                          onClick={() => handleRouteSelect(ruta)}
                          style={{ background: '#1f6feb', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                        >Seleccionar</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : msg.type === 'state_selection' ? (
              <div style={{ background: '#161b22', padding: '12px', borderRadius: '8px', border: '1px solid #30363d', marginTop: '5px' }}>
                <div style={{ marginBottom: '10px', color: '#e6edf3', fontSize: '14px' }}>{msg.text}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {msg.options.map((loc, i) => (
                    <button 
                       key={i}
                       onClick={() => handleSelectState(loc)}
                       style={{ background: '#21262d', color: '#c9d1d9', border: '1px solid #30363d', padding: '6px 12px', borderRadius: '15px', cursor: 'pointer', fontSize: '12px' }}
                    >
                      {loc.state}
                    </button>
                  ))}
                </div>
              </div>
            ) : msg.type === 'port_selection' ? (
              <div style={{ background: '#161b22', padding: '12px', borderRadius: '8px', border: '1px solid #30363d', marginTop: '5px' }}>
                <div style={{ marginBottom: '10px', color: '#e6edf3', fontSize: '14px' }}>{msg.text}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {msg.options.map((port, i) => (
                    <button 
                       key={i}
                       onClick={() => handleSelectPort(port, msg.centro)}
                       style={{ 
                          background: '#21262d', 
                          color: '#c9d1d9', 
                          border: i === 0 ? '1px solid #FFCC00' : '1px solid #30363d', 
                          padding: '8px 12px', 
                          borderRadius: '8px', 
                          cursor: 'pointer', 
                          fontSize: '13px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                       }}
                    >
                      <span style={{ fontWeight: i === 0 ? 'bold' : 'normal', color: i === 0 ? '#FFCC00' : '#c9d1d9' }}>{port.puerto}</span>
                      <span style={{ fontSize: '12px', opacity: 0.8 }}>{Math.round(port.distance)} mi</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : msg.type === 'vehicle_type_selection' ? (
              <div style={{ background: '#161b22', padding: '12px', borderRadius: '8px', border: '1px solid #30363d', marginTop: '5px' }}>
                <div style={{ marginBottom: '10px', color: '#e6edf3', fontSize: '14px' }}>{msg.text}</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {msg.options.map((opt, i) => (
                    <button key={i} onClick={() => handleVehicleTypeSelect(opt)} style={{ background: '#21262d', color: '#c9d1d9', border: '1px solid #30363d', padding: '6px 12px', borderRadius: '15px', cursor: 'pointer', fontSize: '12px' }}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : msg.type === 'vehicle_title_selection' ? (
              <div style={{ background: '#161b22', padding: '12px', borderRadius: '8px', border: '1px solid #30363d', marginTop: '5px' }}>
                <div style={{ marginBottom: '10px', color: '#e6edf3', fontSize: '14px' }}>{msg.text}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {msg.options.map((opt, i) => (
                    <button key={i} onClick={() => handleVehicleTitleSelect(opt)} style={{ background: opt === 'Otro / Tiene Golpes' ? '#da3633' : '#21262d', color: opt === 'Otro / Tiene Golpes' ? 'white' : '#c9d1d9', border: '1px solid #30363d', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : msg.type === 'add_another_selection' ? (
              <div style={{ background: '#161b22', padding: '12px', borderRadius: '8px', border: '1px solid #30363d', marginTop: '5px' }}>
                <div style={{ marginBottom: '10px', color: '#e6edf3', fontSize: '14px' }}>{msg.text}</div>
                <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
                  {msg.options.map((opt, i) => (
                    <button key={i} onClick={() => handleAddAnotherSelection(opt)} style={{ background: '#21262d', color: '#c9d1d9', border: '1px solid #30363d', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : msg.type === 'error_msg' ? (
              <div style={{ background: 'rgba(218, 54, 51, 0.1)', border: '1px solid #da3633', color: '#ff7b72', padding: '12px', borderRadius: '8px', fontSize: '14px', whiteSpace: 'pre-wrap' }}>
                {msg.text}
              </div>
            ) : msg.type === 'success_msg' ? (
              <div style={{ background: 'rgba(35, 134, 54, 0.1)', border: '1px solid #238636', color: '#3fb950', padding: '12px', borderRadius: '8px', fontSize: '14px', whiteSpace: 'pre-wrap' }}>
                {msg.text}
              </div>
            ) : (
              msg.text
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div className="agent-input-container" style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
        <input 
          type="text" 
          className="agent-input" 
          placeholder={chatState === 'PROCESSING' ? 'Calculando...' : 'Escribe aquí...'} 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleSend}
          disabled={chatState === 'PROCESSING'}
        />
        <button 
          onClick={handleSend}
          disabled={chatState === 'PROCESSING'}
          style={{ 
            background: chatState === 'PROCESSING' ? '#555' : 'var(--accent-color)', 
            border: 'none', 
            borderRadius: '6px', 
            padding: '0 0.75rem', 
            cursor: chatState === 'PROCESSING' ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
          <Send size={18} color="#fff" />
        </button>
      </div>
      </div>
      
      {activeTab === 'glossary' && (
        <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-color)' }}>
          <Glossary />
        </div>
      )}

      {activeTab === 'rates' && (
        <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-color)' }}>
          <RateEngineDashboard 
            onLocationFound={(loc) => {
              if (onUserLocationFound) {
                  onUserLocationFound(loc, [], null);
              }
            }}
            onClosestPortsFound={(ports) => {
              const mapPorts = ports.map(p => ({
                id: p.unlocode,
                name: p.name,
                lon: parseFloat(p.longitude),
                lat: parseFloat(p.latitude),
                distance: parseFloat(p.distance_miles),
                coordinates: [parseFloat(p.longitude), parseFloat(p.latitude)]
              }));
              if (onHubsUpdate) {
                 onHubsUpdate(mapPorts);
              }
            }}
            onViewRoute={onViewRoute}
          />
        </div>
      )}
    </div>
  );
}
