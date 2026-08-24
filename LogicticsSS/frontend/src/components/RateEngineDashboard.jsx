import React, { useState, useEffect } from 'react';
import { MapPin, Loader2, CheckCircle2, Building, Map, Car, Plus, Trash2, Box, Ship, ChevronDown, ChevronRight, Anchor } from 'lucide-react';
import RateCard from './RateCard';

// Catálogo amplio de modelos del mercado USA (aprox 2018 a la fecha)
// Medidas estimadas en metros: { l: largo, a: alto }
const VEHICLE_CATALOG = {
  // === TRUCKS / PICKUPS ===
  'tacoma': { l: 5.39, a: 1.79 },
  'f-150': { l: 5.89, a: 1.96 },
  'f150': { l: 5.89, a: 1.96 },
  'f-250': { l: 6.35, a: 2.07 },
  'f250': { l: 6.35, a: 2.07 },
  'silverado': { l: 5.89, a: 1.92 },
  'silverado 2500': { l: 6.35, a: 2.03 },
  'ram 1500': { l: 5.91, a: 1.97 },
  'ram 2500': { l: 6.05, a: 1.98 },
  'tundra': { l: 5.93, a: 1.98 },
  'ranger': { l: 5.35, a: 1.81 },
  'colorado': { l: 5.40, a: 1.79 },
  'canyon': { l: 5.40, a: 1.79 },
  'maverick': { l: 5.07, a: 1.74 },
  'santa cruz': { l: 4.97, a: 1.69 },
  'sierra': { l: 5.89, a: 1.92 },

  // === SUVs / CROSSOVERS ===
  'hrv': { l: 4.33, a: 1.61 },
  'hr-v': { l: 4.33, a: 1.61 },
  'rav4': { l: 4.60, a: 1.68 },
  'cr-v': { l: 4.69, a: 1.68 },
  'crv': { l: 4.69, a: 1.68 },
  'rogue': { l: 4.65, a: 1.68 },
  'equinox': { l: 4.65, a: 1.66 },
  'explorer': { l: 5.05, a: 1.78 },
  'grand cherokee': { l: 4.91, a: 1.80 },
  'highlander': { l: 4.95, a: 1.73 },
  'wrangler': { l: 4.78, a: 1.87 },
  'cx-5': { l: 4.55, a: 1.68 },
  'cx5': { l: 4.55, a: 1.68 },
  'tucson': { l: 4.63, a: 1.67 },
  'forester': { l: 4.64, a: 1.73 },
  'escape': { l: 4.58, a: 1.68 },
  'crosstrek': { l: 4.48, a: 1.61 },
  'outback': { l: 4.86, a: 1.68 },
  'edge': { l: 4.78, a: 1.73 },
  'pilot': { l: 5.08, a: 1.80 },
  'traverse': { l: 5.23, a: 1.80 },
  '4runner': { l: 4.83, a: 1.82 },
  'tahoe': { l: 5.35, a: 1.92 },
  'suburban': { l: 5.73, a: 1.92 },
  'yukon': { l: 5.33, a: 1.92 },
  'expedition': { l: 5.33, a: 1.94 },
  'armada': { l: 5.30, a: 1.92 },
  'x5': { l: 4.92, a: 1.74 },
  'x3': { l: 4.71, a: 1.68 },
  'q5': { l: 4.68, a: 1.66 },
  'q7': { l: 5.06, a: 1.74 },
  'gle': { l: 4.92, a: 1.79 },
  'glc': { l: 4.71, a: 1.64 },

  // === SEDANS / CARS ===
  'camry': { l: 4.88, a: 1.44 },
  'corolla': { l: 4.63, a: 1.43 },
  'civic': { l: 4.65, a: 1.41 },
  'accord': { l: 4.97, a: 1.45 },
  'altima': { l: 4.90, a: 1.44 },
  'elantra': { l: 4.65, a: 1.41 },
  'sentra': { l: 4.64, a: 1.45 },
  'sonata': { l: 4.90, a: 1.44 },
  'malibu': { l: 4.93, a: 1.46 },
  'jetta': { l: 4.74, a: 1.46 },
  'forte': { l: 4.64, a: 1.43 },
  'k5': { l: 4.90, a: 1.44 },
  'charger': { l: 5.04, a: 1.47 },
  'challenger': { l: 5.02, a: 1.46 },
  'mustang': { l: 4.79, a: 1.38 },
  'camaro': { l: 4.78, a: 1.35 },
  'corvette': { l: 4.63, a: 1.23 },

  // === VANS ===
  'odyssey': { l: 5.21, a: 1.77 },
  'oddyssey': { l: 5.21, a: 1.77 },
  'sienna': { l: 5.17, a: 1.74 },
  'pacifica': { l: 5.18, a: 1.78 },
  'sprinter': { l: 5.93, a: 2.60 },
  'transit': { l: 5.53, a: 2.10 },
  'promaster': { l: 5.41, a: 2.25 }
};

const RateEngineDashboard = ({ onLocationFound, onClosestPortsFound }) => {
  // === ESTADO DE UBICACIÓN ===
  const [zipCode, setZipCode] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [loadingZip, setLoadingZip] = useState(false);
  const [loadingCity, setLoadingCity] = useState(false);
  const [isZipResolved, setIsZipResolved] = useState(false);
  const [resolvedLocation, setResolvedLocation] = useState(null);
  const [possibleStates, setPossibleStates] = useState([]);
  const [closestPorts, setClosestPorts] = useState([]);
  const [loadingPorts, setLoadingPorts] = useState(false);

  // === ESTADO DE VEHÍCULOS ===
  const [vehicles, setVehicles] = useState([]);

  // === ESTADO DE TARIFAS ===
  const [ratesResults, setRatesResults] = useState(null);
  const [isSearchingRates, setIsSearchingRates] = useState(false);
  const [ratesError, setRatesError] = useState(null);
  const [selectedRateIndex, setSelectedRateIndex] = useState(null);

  // Función para adivinar medidas
  const guessDimensions = (make, model) => {
    const searchStr = `${make || ''} ${model || ''}`.toLowerCase();
    for (const [key, dims] of Object.entries(VEHICLE_CATALOG)) {
      if (searchStr.includes(key)) {
        return dims;
      }
    }
    return null;
  };

  const handleAddVehicle = () => {
    const newId = `veh_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    setVehicles(prev => {
      const collapsedPrev = prev.map(v => ({ ...v, isExpanded: false }));
      return [...collapsedPrev, { id: newId, tipoBase: 'Vehículo', marca: '', modelo: '', anio: '', largo: '', alto: '', defensa: false, notFound: false, isExpanded: true }];
    });
  };

  const handleRemoveVehicle = (id) => {
    setVehicles(prev => prev.filter(v => v.id !== id));
  };

  const handleVehicleChange = (id, field, value) => {
    const finalValue = (field === 'marca' || field === 'modelo') ? value.toUpperCase() : value;
    setVehicles(prev => prev.map(v => {
      if (v.id === id) {
        const updated = { ...v, [field]: finalValue };
        
        // Si cambia el tipo a camión, borramos medidas porque se va en ro-ro
        if (field === 'tipoBase' && finalValue === 'Camión') {
          updated.largo = '';
          updated.alto = '';
        }
        
        // Si cambia marca, modelo o año y es Vehículo, intentamos adivinar medidas
        if ((field === 'marca' || field === 'modelo' || field === 'anio') && updated.tipoBase === 'Vehículo') {
           const currentMarca = field === 'marca' ? finalValue : updated.marca;
           const currentModelo = field === 'modelo' ? finalValue : updated.modelo;
           
           if (currentMarca || currentModelo) {
             const guessed = guessDimensions(currentMarca, currentModelo);
             if (guessed) {
               updated.largo = guessed.l;
               updated.alto = guessed.a;
               updated.notFound = false;
             } else if (currentMarca.length > 2 || currentModelo.length > 2) {
               updated.notFound = true;
             } else {
               updated.notFound = false;
             }
           }
        }
        
        return updated;
      }
      return v;
    }));
  };

  // Lógica de cálculo
  
  const handleSearchRates = async () => {
    setIsSearchingRates(true);
    setRatesError(null);
    setRatesResults(null);

    try {
      const allRates = [];
      const destinations = [
        { unlocode: 'SVAQJ', label: 'Vía Acajutla (SVAQJ) + Inland a Aduana' },
        { unlocode: 'GTSTC', label: 'Vía Guatemala Atlántico (GTSTC) + Inland a Aduana' }
      ];

      for (const port of closestPorts) {
        for (const dest of destinations) {
          try {
            const response = await fetch(`http://localhost:5000/api/v1/rates/offer?origin=${port.unlocode}&destination=${dest.unlocode}&carrier=MSC`);
            const data = await response.json();
            
            if (data.success && data.data && data.data.length > 0) {
              data.data.forEach(offer => {
                // Add route label for UI
                offer.routeLabel = dest.label;
                offer.originName = port.name;
                
                // Sort by total price
                const totalOcean = offer.freightAmountConverted?.amount || 0;
                let totalAccessorial = 0;
                
                if (offer.accessorialCharges) {
                  offer.accessorialCharges.forEach(ch => {
                    if (!ch.isInvoicedAsAllIn && ch.rates) {
                      ch.rates.forEach(r => {
                        if (r.fixedAmount && r.fixedAmount._converted) {
                          totalAccessorial += r.fixedAmount._converted.amount;
                        } else if (r.fixedAmount) {
                          totalAccessorial += r.fixedAmount.amount; // Assume USD fallback
                        }
                      });
                    }
                  });
                }
                
                offer.calculatedTotalUSD = totalOcean + totalAccessorial;
                offer.originDistance = port.distance_miles || 0;
                
                const pacificPorts = ['USLAX', 'USOAK', 'USSEA'];
                const originCoast = pacificPorts.includes(port.unlocode) ? 'PACIFIC' : 'ATLANTIC';
                const destCoast = dest.unlocode === 'SVAQJ' ? 'PACIFIC' : 'ATLANTIC';
                offer.coastMatch = originCoast === destCoast;
                
                offer.originCoords = [parseFloat(port.longitude), parseFloat(port.latitude)];
                offer.originUnlocode = port.unlocode;
                offer.destUnlocode = dest.unlocode;
                offer.destName = dest.unlocode === 'SVAQJ' ? 'Acajutla' : 'Santo Tomás de Castilla';
                offer.destCoords = dest.unlocode === 'SVAQJ' ? [-89.8333, 13.5833] : [-88.6167, 15.6833];

                allRates.push(offer);
              });
            }
          } catch (e) {
            console.error(`Error fetching rates for ${port.unlocode} to ${dest.unlocode}:`, e);
          }
        }
      }

      if (allRates.length === 0) {
        setRatesError("No se encontraron tarifas para ninguna de las rutas hacia El Salvador.");
      } else {
        // Criterios de ordenamiento: 1. Precio, 2. Distancia, 3. Coincidencia de Costa
        allRates.sort((a, b) => {
          if (a.calculatedTotalUSD !== b.calculatedTotalUSD) {
            return a.calculatedTotalUSD - b.calculatedTotalUSD; // 1. Opcion mas barata
          }
          if (a.originDistance !== b.originDistance) {
            return a.originDistance - b.originDistance; // 2. Puerto mas cercano
          }
          const aMatch = a.coastMatch ? 1 : 0;
          const bMatch = b.coastMatch ? 1 : 0;
          return bMatch - aMatch; // 3. Puerto de llegada mas cercano / de la misma costa
        });

        setRatesResults(allRates);
        setSelectedRateIndex(0);
        try {
          if (onViewRoute && allRates[0]) {
            const firstRate = allRates[0];
            onViewRoute(firstRate.carrier, null, null, {
              isCustomRoute: true,
              origin: firstRate.originUnlocode,
              destination: firstRate.destUnlocode,
              originName: firstRate.originName,
              destName: firstRate.destName,
              originCoords: firstRate.originCoords,
              destCoords: firstRate.destCoords,
              carrier: firstRate.carrier
            });
          }
        } catch (mapErr) {
          console.error("Error setting map route:", mapErr);
        }
      }
    } catch (err) {
      console.error(err);
      setRatesError("Ocurrió un error al buscar las tarifas.");
    } finally {
      setIsSearchingRates(false);
    }
  };

  const renderCalculation = () => {
    if (vehicles.length === 0) return null;

    let hasCamion = false;
    let totalLength = 0;
    let validVehicles = 0;
    let requireHC = false;

    vehicles.forEach(v => {
      if (v.tipoBase === 'Camión') {
        hasCamion = true;
      } else {
        let l = parseFloat(v.largo);
        let a = parseFloat(v.alto);
        
        if (!isNaN(l) && l > 0) {
          if (validVehicles === 0) {
            totalLength += 0.10; // 10cm de separación con la pared frontal
          }
          if (v.defensa) {
            l += 0.30; // Se agregan 30cm por la defensa extra
          }
          if (!isNaN(a) && a > 2.35) {
            requireHC = true;
          }
          totalLength += (l + 0.40); // 40cm de separación trasera
          validVehicles++;
        }
      }
    });

    const isMissingLengths = vehicles.some(v => v.tipoBase === 'Vehículo' && (isNaN(parseFloat(v.largo)) || parseFloat(v.largo) <= 0));
    
    const containerText40 = requireHC ? "1 Contenedor de 40' HC" : "1 Contenedor de 40' Estándar";
    const multiContainerText = requireHC ? `Múltiples contenedores (${Math.ceil(totalLength / 12.0)}x 40' HC)` : `Múltiples contenedores (${Math.ceil(totalLength / 12.0)}x 40' Estándar)`;

    // Lista de vehículos válidos para visualizar
    const vehiclesToRender = vehicles.filter(v => v.tipoBase === 'Vehículo' && !isNaN(parseFloat(v.largo)) && parseFloat(v.largo) > 0);
    const containerCapacity = (totalLength <= 5.9 && !hasCamion) ? 5.9 : 12.0;
    
    let currentRenderLeft = 0.10; // Metros acumulados, iniciando con 10cm de pared

    return (
      <div style={{ marginTop: '1.5rem', padding: '1.5rem', background: 'var(--panel-bg)', borderRadius: '8px', border: '1px solid var(--accent-color)' }}>
        <h3 style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Box size={20} color="var(--accent-color)" /> Resultados del Espacio
        </h3>
        
        {hasCamion && (
          <div style={{ padding: '0.75rem', background: 'rgba(218, 165, 32, 0.1)', borderLeft: '3px solid #daa520', color: 'var(--text-primary)', marginBottom: '1rem', fontSize: '0.95rem' }}>
            <strong>Aviso Ro-Ro:</strong> Tienes {vehicles.filter(v => v.tipoBase === 'Camión').length} camión(es) en la lista. Por sus dimensiones, no pueden viajar en contenedor cerrado y serán enviados vía buque Ro-Ro (Roll-on/Roll-off).
          </div>
        )}

        {!isMissingLengths && validVehicles > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <p style={{ margin: '0 0 0.5rem 0', color: 'var(--text-secondary)', fontSize: '1rem' }}>
                Longitud estimada: <strong style={{ color: 'var(--text-primary)' }}>{totalLength.toFixed(2)}m</strong>
              </p>
              
              {totalLength <= 5.9 && !hasCamion ? (
                <div style={{ color: '#3fb950', fontSize: '1.1rem', fontWeight: 'bold' }}>
                  ✓ 1 Contenedor de 20' {requireHC ? 'HC' : ''}
                </div>
              ) : totalLength <= 12.0 ? (
                <div style={{ color: '#3fb950', fontSize: '1.1rem', fontWeight: 'bold' }}>
                  ✓ {containerText40}
                </div>
              ) : (
                <div style={{ color: '#ffcc00', fontSize: '1.1rem', fontWeight: 'bold' }}>
                  ⚠ {multiContainerText}
                </div>
              )}
            </div>
            
            {/* Visualizador de Contenedor */}
            <div style={{ width: '100%', position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)', backgroundColor: '#fff' }}>
              <img src="/contenedor.jpeg" alt="Contenedor" style={{ width: '100%', height: 'auto', display: 'block' }} />
              
              {vehiclesToRender.map((v, i) => {
                let l = parseFloat(v.largo);
                let a = parseFloat(v.alto) || 1.6; // fallback
                if (v.defensa) l += 0.30;

                // Solo renderizamos los que caben en el primer contenedor visualmente
                if (currentRenderLeft + l > containerCapacity) return null;

                const widthPercent = (l / containerCapacity) * 88; // 88% del ancho de la imagen (márgenes de las puertas)
                const leftPercent = 6 + ((currentRenderLeft / containerCapacity) * 88);
                
                currentRenderLeft += (l + 0.40); // Sumar vehículo + separación para el próximo
                
                // Determinar tipo de imagen
                let imgSrc = '/crossover.jpg';
                if (a > 1.80 || l > 5.2) imgSrc = '/pickup.jpg';
                else if (a < 1.55) imgSrc = '/carro.jpg';

                return (
                  <div 
                    key={v.id} 
                    style={{
                      position: 'absolute',
                      bottom: '12%', // Piso del contenedor
                      left: `${leftPercent}%`,
                      width: `${widthPercent}%`,
                      height: '65%', // Máxima altura relativa
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      pointerEvents: 'none'
                    }}
                  >
                    <img 
                      src={imgSrc} 
                      alt={`Vehículo ${i+1}`} 
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.3))' }} 
                    />
                  </div>
                );
              })}
            </div>

            {/* Botón Siguiente / Cotizar */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem' }}>
              <button 
                onClick={handleSearchRates}
                disabled={isSearchingRates}
                style={{ background: 'var(--accent-color)', color: '#fff', border: 'none', padding: '0.75rem 2.5rem', borderRadius: '8px', fontSize: '1rem', fontWeight: 'bold', cursor: isSearchingRates ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', opacity: isSearchingRates ? 0.7 : 1 }}>
                {isSearchingRates ? 'Cotizando...' : 'Cotizar'}
              </button>
            </div>
          </div>
        )}

        {isMissingLengths && (
          <p style={{ color: '#ef4444', fontSize: '0.9rem', margin: 0 }}>Faltan medidas de largo en algunos vehículos para calcular el contenedor.</p>
        )}
      </div>
    );
  };


  // === EVENTOS DE UBICACIÓN (MANTENIDOS) ===
  const fetchClosestPorts = async (lat, lon) => {
    setLoadingPorts(true);
    setClosestPorts([]);
    try {
      const res = await fetch(`http://localhost:5000/api/v1/referential/closest-ports?lat=${lat}&lng=${lon}&carrierId=5&limit=3`);
      if (res.ok) {
        const data = await res.json();
        setClosestPorts(data);
        if (onClosestPortsFound) {
          onClosestPortsFound(data);
        }
      }
    } catch(e) {
      console.error("Error fetching closest ports:", e);
    } finally {
      setLoadingPorts(false);
    }
  };

  const handleZipChange = async (e) => {
    const value = e.target.value.toUpperCase();
    setZipCode(value);
    
    if (/^\d{5}$/.test(value.trim())) {
      setLoadingZip(true);
      setResolvedLocation(null);
      setPossibleStates([]);
      try {
        const response = await fetch(`https://api.zippopotam.us/us/${value.trim()}`);
        if (response.ok) {
          const data = await response.json();
          const place = data.places[0];
          const cityName = place['place name'];
          const stateAbbr = place['state abbreviation'];
          
          setCity(cityName);
          setState(stateAbbr);
          setIsZipResolved(true);
          setResolvedLocation(`${cityName}, ${stateAbbr}`);
          
          fetchClosestPorts(parseFloat(place['latitude']), parseFloat(place['longitude']));

          if (onLocationFound) {
            onLocationFound({
              city: cityName,
              state: stateAbbr,
              lat: parseFloat(place['latitude']),
              lon: parseFloat(place['longitude'])
            });
          }
        } else {
          setIsZipResolved(false);
        }
      } catch (error) {
        console.error("Error al buscar el ZIP:", error);
        setIsZipResolved(false);
      } finally {
        setLoadingZip(false);
      }
    } else {
      setIsZipResolved(false);
      setResolvedLocation(null);
      if (value.trim().length === 0) {
        setCity('');
        setState('');
        setPossibleStates([]);
      }
    }
  };

  useEffect(() => {
    if (isZipResolved || city.trim().length < 3) {
      setPossibleStates([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingCity(true);
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?city=${encodeURIComponent(city)}&country=USA&format=json&addressdetails=1`);
        const data = await res.json();
        
        const uniqueStates = [];
        const locations = [];
        
        data.forEach(item => {
          const st = item.address?.state;
          if (st && !uniqueStates.includes(st)) {
             uniqueStates.push(st);
             locations.push({
                state: st,
                lat: parseFloat(item.lat),
                lon: parseFloat(item.lon)
             });
          }
        });
        
        setPossibleStates(locations);
        setState('');
        setResolvedLocation(null);
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingCity(false);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [city, isZipResolved]);

  const handleStateSelect = (loc) => {
    setState(loc.state);
    setResolvedLocation(`${city}, ${loc.state}`);
    setPossibleStates([]);
    
    if (onLocationFound) {
      onLocationFound({
        city: city,
        state: loc.state,
        lat: loc.lat,
        lon: loc.lon
      });
    }
    fetchClosestPorts(loc.lat, loc.lon);
  };

  const inputStyle = {
    width: '100%',
    padding: '0.85rem 1rem 0.85rem 2.8rem',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    background: 'var(--bg-color)',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const simpleInputStyle = {
    ...inputStyle,
    padding: '0.65rem 0.85rem',
  };

  const disabledStyle = {
    ...inputStyle,
    opacity: 0.6,
    cursor: 'not-allowed'
  };


  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.2rem', color: 'var(--text-primary)', paddingBottom: '3rem' }}>
      
      {/* Sección 1: Ubicación */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <MapPin size={24} color="var(--accent-color)" />
          <h2 style={{ fontSize: '1.25rem', margin: 0, fontWeight: 600 }}>Origen (USA)</h2>
        </div>
        
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: '1.5' }}>
          Ingresa el <strong>Código ZIP (5 dígitos)</strong> o si no lo tienes, ingresa la <strong>Ciudad</strong>.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* ZIP Code */}
          <div style={{ position: 'relative' }}>
            <MapPin size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              maxLength={5}
              value={zipCode}
              onChange={handleZipChange}
              style={inputStyle}
            />
            {loadingZip && (
              <div style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)' }}>
                <Loader2 size={18} color="var(--accent-color)" className="spin-animation" />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            {/* City */}
            <div style={{ position: 'relative', flex: 1 }}>
              <Building size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <input 
                type="text" 
                value={city}
                onChange={(e) => setCity(e.target.value.toUpperCase())}
                disabled={isZipResolved}
                style={isZipResolved ? disabledStyle : inputStyle}
              />
              {loadingCity && !isZipResolved && (
                <div style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)' }}>
                  <Loader2 size={18} color="var(--accent-color)" className="spin-animation" />
                </div>
              )}
            </div>

            {/* State */}
            <div style={{ position: 'relative', flex: 1 }}>
              <Map size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <input 
                type="text" 
                value={state}
                readOnly
                style={disabledStyle}
              />
            </div>
          </div>
        </div>

        {possibleStates.length > 0 && !isZipResolved && (
          <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem', marginTop: '1rem' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 10px 0' }}>Encontré esta ciudad en varios estados. ¿Cuál es?</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {possibleStates.map((loc, i) => (
                <button 
                  key={i}
                  onClick={() => handleStateSelect(loc)}
                  style={{ background: 'var(--bg-color)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '15px', cursor: 'pointer', fontSize: '0.85rem' }}
                >
                  {loc.state}
                </button>
              ))}
            </div>
          </div>
        )}

        {resolvedLocation && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#3fb950', fontSize: '0.9rem', marginTop: '1rem', background: 'rgba(35, 134, 54, 0.1)', padding: '0.5rem 0.75rem', borderRadius: '6px' }}>
            <CheckCircle2 size={16} />
            <span>Ubicación detectada: <strong>{resolvedLocation}</strong></span>
          </div>
        )}
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0.5rem 0' }} />

      {/* Sección 2: Vehículos */}
      <div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Car size={24} color="var(--accent-color)" />
            <h2 style={{ fontSize: '1.25rem', margin: 0, fontWeight: 600 }}>Vehículos a enviar</h2>
          </div>
          <button 
            onClick={handleAddVehicle}
            style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'var(--bg-color)', border: '1px solid var(--accent-color)', color: 'var(--accent-color)', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}>
            <Plus size={16} /> Agregar Vehículo
          </button>
        </div>

        {vehicles.length === 0 && (
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textAlign: 'center', padding: '1rem', border: '1px dashed var(--border-color)', borderRadius: '8px' }}>
            Haz clic en "Agregar Vehículo" para comenzar.
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {vehicles.map((v, index) => (
            <div key={v.id} style={{ padding: '1rem', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', position: 'relative' }}>
              <button 
                onClick={() => handleRemoveVehicle(v.id)}
                style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}>
                <Trash2 size={16} />
              </button>
              
              <div 
                onClick={() => handleVehicleChange(v.id, 'isExpanded', !v.isExpanded)}
                style={{ fontWeight: 'bold', marginBottom: v.isExpanded ? '0.75rem' : '0', fontSize: '0.9rem', color: 'var(--accent-color)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', paddingRight: '2rem' }}>
                {v.isExpanded ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}
                Vehículo {index + 1} {v.marca || v.modelo ? `- ${v.marca} ${v.modelo}` : ''}
              </div>

              {v.isExpanded && (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Tipo Base</label>
                      <select 
                        value={v.tipoBase} 
                        onChange={(e) => handleVehicleChange(v.id, 'tipoBase', e.target.value)}
                        style={{ ...simpleInputStyle, cursor: 'pointer' }}
                      >
                        <option value="Vehículo">Vehículo</option>
                        <option value="Camión">Camión</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Año</label>
                      <select 
                        value={v.anio} 
                        onChange={(e) => handleVehicleChange(v.id, 'anio', e.target.value)}
                        style={{ ...simpleInputStyle, cursor: 'pointer' }}
                      >
                        <option value="">Seleccione...</option>
                        {Array.from(
                          { length: (v.tipoBase === 'Camión' ? 12 : 8) + 2 }, 
                          (_, i) => new Date().getFullYear() + 1 - i
                        ).map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ marginBottom: '0.75rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Marca</label>
                    <input type="text" value={v.marca} onChange={(e) => handleVehicleChange(v.id, 'marca', e.target.value)} style={simpleInputStyle} />
                  </div>

                  <div style={{ marginBottom: '0.75rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Modelo</label>
                    <input type="text" value={v.modelo} onChange={(e) => handleVehicleChange(v.id, 'modelo', e.target.value)} style={simpleInputStyle} />
                    
                    {v.notFound && (
                      <div style={{ marginTop: '6px', color: '#d97706', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span>⚠</span> No encontramos este modelo en la base de datos. Por favor digita las medidas manualmente.
                      </div>
                    )}
                  </div>

                  {v.tipoBase === 'Vehículo' && (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Largo (m) <strong style={{ color: '#ef4444' }}>*</strong></label>
                          <input type="number" step="0.01" value={v.largo} onChange={(e) => handleVehicleChange(v.id, 'largo', e.target.value)} style={simpleInputStyle} />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Alto (m)</label>
                          <input type="number" step="0.01" value={v.alto} onChange={(e) => handleVehicleChange(v.id, 'alto', e.target.value)} style={simpleInputStyle} />
                        </div>
                      </div>
                      <div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-primary)', cursor: 'pointer', userSelect: 'none' }}>
                          <input type="checkbox" checked={v.defensa} onChange={(e) => handleVehicleChange(v.id, 'defensa', e.target.checked)} style={{ cursor: 'pointer', width: '16px', height: '16px' }} />
                          ¿El vehículo tiene una defensa extra o 'tumbaburros'?
                        </label>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {renderCalculation()}

        {/* Sección de Resultados de Tarifas */}
        {ratesError && !ratesResults && (
          <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', color: '#ef4444', textAlign: 'center' }}>
            <p>{ratesError}</p>
          </div>
        )}

        {isSearchingRates && !ratesResults && (
          <div style={{ marginTop: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
            <Loader2 size={32} className="lucide-spin" style={{ marginBottom: '1rem' }} />
            <p>Cotizando contenedores vía marítima y terrestre...</p>
          </div>
        )}

        {ratesResults && (
          <div style={{ marginTop: '3rem' }}>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Ship size={24} style={{ color: 'var(--accent-color)' }} /> 
              Resultados de Cotización
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              Mostrando las alternativas más económicas desde los puertos más cercanos hacia El Salvador (incluye flete marítimo base y recargos aplicables).
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {ratesResults.map((rate, idx) => {
                const isSelected = selectedRateIndex === idx;
                return (
                <div 
                  key={idx} 
                  onClick={() => {
                    setSelectedRateIndex(idx);
                    if (onViewRoute) {
                      onViewRoute(rate.carrier, null, null, {
                        isCustomRoute: true,
                        origin: rate.originUnlocode,
                        destination: rate.destUnlocode,
                        originName: rate.originName,
                        destName: rate.destName,
                        originCoords: rate.originCoords,
                        destCoords: rate.destCoords,
                        carrier: rate.carrier
                      });
                    }
                  }}
                  style={{ 
                    cursor: 'pointer',
                    position: 'relative',
                    border: isSelected ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                    boxShadow: isSelected ? '0 0 0 4px rgba(0, 229, 255, 0.1), 0 8px 16px rgba(0,0,0,0.4)' : '0 2px 4px rgba(0,0,0,0.1)',
                    borderRadius: '12px',
                    padding: '1.5rem',
                    background: isSelected ? 'rgba(0, 229, 255, 0.03)' : 'var(--bg-secondary)',
                    transition: 'all 0.2s ease-in-out',
                    transform: isSelected ? 'translateY(-2px)' : 'none',
                    display: 'flex',
                    flexDirection: 'column'
                  }}>
                  
                  {/* Radio button indicator */}
                  <div style={{ position: 'absolute', top: '1.25rem', right: '1.25rem' }}>
                    <div style={{ 
                      width: '20px', height: '20px', borderRadius: '50%', 
                      border: isSelected ? '6px solid var(--accent-color)' : '2px solid var(--text-secondary)',
                      background: 'transparent',
                      transition: 'all 0.2s ease'
                    }} />
                  </div>

                  {idx === 0 && (
                    <div style={{ 
                      position: 'absolute', top: '-12px', left: '1rem',
                      background: '#3fb950', color: '#fff', fontSize: '0.75rem', fontWeight: 'bold', 
                      padding: '4px 12px', borderRadius: '12px', textTransform: 'uppercase', boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}>
                      ✨ Más Económica
                    </div>
                  )}
                  
                  {/* Etiqueta de Ruta */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '1rem', marginTop: idx === 0 ? '0.5rem' : '0' }}>
                     <Anchor size={18} style={{ color: 'var(--accent-color)' }} /> 
                     <div>
                       <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 'normal' }}>RUTA</div>
                       {rate.originName} → {rate.routeLabel.split('(')[0].trim()}
                     </div>
                  </div>

                  <div style={{ pointerEvents: 'none' /* Evitamos clicks internos en la card si no son botones, o lo manejamos desde aca */ }}>
                    <RateCard rate={rate} />
                  </div>
                </div>
              )})}
            </div>
          </div>
        )}
      </div>
      
    </div>
  );
};

export default RateEngineDashboard;
