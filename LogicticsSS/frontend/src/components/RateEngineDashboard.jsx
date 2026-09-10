import React, { useState, useEffect } from 'react';
import { MapPin, Loader2, CheckCircle2, Building, Map, Car, Plus, Trash2, Box, Ship, ChevronDown, ChevronRight, Anchor, User } from 'lucide-react';
import RateCard from './RateCard';
import QuoteDocumentModal from './QuoteDocumentModal';

const RateEngineDashboard = ({ onLocationFound, onClosestPortsFound }) => {
  // === ESTADO DE REFERENCIA ===
  const [vehicleMakes, setVehicleMakes] = useState([]);
  const [fallbackDimensions, setFallbackDimensions] = useState({});

  useEffect(() => {
    // Fetch initial static data from backend
    Promise.all([
      fetch('http://localhost:5000/api/v1/catalogs/vehicles/makes').then(r => r.json()),
      fetch('http://localhost:5000/api/v1/catalogs/vehicles/fallback-dimensions').then(r => r.json())
    ])
    .then(([makes, dimensions]) => {
      if (Array.isArray(makes)) {
        setVehicleMakes(makes);
      }
      if (dimensions && typeof dimensions === 'object') {
        setFallbackDimensions(dimensions);
      }
    })
    .catch(console.error);
  }, []);

  // Buscador del Plan B (ahora lee del estado bajado de BD)
  const getFallbackDimensions = (make, model) => {
    const searchStr = `${make || ''} ${model || ''}`.toLowerCase();
    for (const [key, dims] of Object.entries(fallbackDimensions)) {
      if (searchStr.includes(key)) {
        return dims;
      }
    }
    return null;
  };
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
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [backupVehicle, setBackupVehicle] = useState(null);

  // === ESTADO DE CLIENTE ===
  const [clientName, setClientName] = useState('');
  const [telefono, setTelefono] = useState('');
  const [telefonoError, setTelefonoError] = useState('');
  const [dui, setDui] = useState('');
  const [duiError, setDuiError] = useState('');
  const [estatusMigratorio, setEstatusMigratorio] = useState('');
  const [ubicacionActual, setUbicacionActual] = useState('');
  const [contactoAlternoNombre, setContactoAlternoNombre] = useState('');
  const [contactoAlternoTelefono, setContactoAlternoTelefono] = useState('');
  const [usaTercero, setUsaTercero] = useState(false);
  const [nombreTercero, setNombreTercero] = useState('');
  const [parentescoTercero, setParentescoTercero] = useState('');
  const [usaCuarto, setUsaCuarto] = useState(false);
  const [nombreCuarto, setNombreCuarto] = useState('');
  const [parentescoCuarto, setParentescoCuarto] = useState('');
  const [fechaCotizacion, setFechaCotizacion] = useState(new Date().toISOString().split('T')[0]);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [backupClient, setBackupClient] = useState(null);

  const validateTelefono = (val) => {
    if (!val || val.trim() === '') return true; // Permitimos vacío, o validamos solo si hay texto
    const digits = val.replace(/\D/g, '');
    
    // El Salvador (8 dígitos sin código, o 11 dígitos con 503)
    if (digits.length === 8 && ['2', '6', '7', '8'].includes(digits[0])) return true;
    if (digits.length === 11 && digits.startsWith('503') && ['2', '6', '7', '8'].includes(digits[3])) return true;
    
    // USA (10 dígitos sin código, o 11 dígitos con 1)
    if (digits.length === 10) return true;
    if (digits.length === 11 && digits.startsWith('1')) return true;
    
    return false;
  };

  const validateDui = (val) => {
    if (!/(^\d{8}-\d$)/.test(val)) return false;
    const digits = val.split('-')[0];
    const digVerify = parseInt(val.split('-')[1], 10);
    let sum = 0;
    for (let i = 0; i < 8; i++) {
      sum += parseInt(digits[i], 10) * (9 - i);
    }
    return (10 - (sum % 10)) % 10 === digVerify;
  };

  const handleDuiChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 8) {
      value = value.substring(0, 8) + '-' + value.substring(8, 9);
    }
    setDui(value);
    
    if (value.length === 10) {
      const isValid = validateDui(value);
      setDuiError(isValid ? '' : 'DUI Inválido');
    } else {
      setDuiError('');
    }
  };

  // === ESTADO DE TARIFAS ===
  const [ratesResults, setRatesResults] = useState(null);
  const [isSearchingRates, setIsSearchingRates] = useState(false);
  const [ratesError, setRatesError] = useState(null);
  const [selectedRateIndex, setSelectedRateIndex] = useState(null);
  const [quoteRequirements, setQuoteRequirements] = useState(null);
  const [selectedQuoteForDocument, setSelectedQuoteForDocument] = useState(null);

  // Las marcas y dimensiones se cargan ahora desde la DB en el useEffect

  const searchVehicleDimensions = async (id, make, model, year) => {
    if (!make || !model || !year) return;
    
    setVehicles(prev => prev.map(v => v.id === id ? { ...v, loadingAPI: true, notFound: false } : v));
    
    try {
      const res = await fetch(`http://localhost:5000/api/v1/catalogs/vehicles/search?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&year=${year}`);
      const data = await res.json();
      
      setVehicles(prev => prev.map(v => {
        if (v.id === id) {
          if (data.success && data.data) {
            let largo = data.data.length_m;
            let alto = data.data.height_m;
            let finalTrim = data.data.trim || '';
            let isFallback = false;

            // PLAN B: Si CarAPI lo encontró pero no tiene medidas
            if (!largo || !alto) {
              const fallback = getFallbackDimensions(make, model);
              if (fallback) {
                largo = fallback.l;
                alto = fallback.a;
                finalTrim = 'Medidas estándar estimadas (Plan B)';
                isFallback = true;
              }
            }

            return {
              ...v,
              loadingAPI: false,
              notFound: (!largo && !alto),
              largo: largo || '',
              alto: alto || '',
              trim: finalTrim,
              isFallback: isFallback
            };
          } else {
            // PLAN B: Si CarAPI falló o no encontró el vehículo por completo
            const fallback = getFallbackDimensions(make, model);
            if (fallback) {
              return {
                ...v,
                loadingAPI: false,
                notFound: false,
                largo: fallback.l,
                alto: fallback.a,
                trim: 'Medidas estándar estimadas (Plan B)',
                isFallback: true
              };
            }
            return { ...v, loadingAPI: false, notFound: true };
          }
        }
        return v;
      }));
    } catch (e) {
      console.error(e);
      setVehicles(prev => prev.map(v => v.id === id ? { ...v, loadingAPI: false, notFound: true } : v));
    }
  };

  const handleAddVehicle = () => {
    const newId = `veh_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    setVehicles(prev => {
      const collapsedPrev = prev.map(v => ({ ...v, isExpanded: false }));
      return [...collapsedPrev, { id: newId, tipoBase: 'Vehículo', marca: '', modelo: '', anio: '', largo: '', alto: '', defensa: false, notFound: false, isExpanded: false }];
    });
    setBackupVehicle(null);
    setEditingVehicleId(newId);
  };

  const handleRemoveVehicle = (id) => {
    setVehicles(prev => prev.filter(v => v.id !== id));
  };

  const handleVehicleChange = async (id, field, value) => {
    // Ya no forzamos toUpperCase para no romper el datalist nativo
    const finalValue = value;
    
    setVehicles(prev => prev.map(v => {
      if (v.id === id) {
        let updated = { ...v, [field]: finalValue };
        
        // Removida la limpieza destructiva de modelo y medidas en cada keystroke
        if (field === 'marca' && finalValue === '') {
          // Solo limpiamos si el usuario borra por completo la marca
          updated.modelo = '';
          updated.largo = '';
          updated.alto = '';
          updated.trim = '';
          updated.notFound = false;
          updated.isFallback = false;
        }
        
        return updated;
      }
      return v;
    }));

    // Lógica asíncrona después de actualizar el estado básico
    if (field === 'marca' || field === 'anio') {
      setVehicles(prev => {
        const v = prev.find(veh => veh.id === id);
        if (!v) return prev;
        
        const currentMarca = field === 'marca' ? finalValue : v.marca;
        const currentAnio = field === 'anio' ? finalValue : v.anio;
        
        // Buscamos modelos si la marca tiene al menos 2 caracteres
        const isValidMake = currentMarca.trim().length >= 2;
        
        if (isValidMake && currentAnio) {
          let url = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${currentMarca}/modelyear/${currentAnio}`;
          
          if (v.tipoBase === 'Motocicleta') {
            url += '/vehicletype/motorcycle';
          } else if (v.tipoBase === 'ATV/UTV') {
            url += '/vehicletype/off%20road%20vehicle';
          }
          url += '?format=json';

          fetch(url)
            .then(res => res.json())
            .then(data => {
              if (data && data.Results) {
                const models = data.Results
                  .map(m => ({ id: m.Model_ID, name: m.Model_Name }))
                  .sort((a, b) => a.name.localeCompare(b.name));
                setVehicles(curr => curr.map(veh => veh.id === id ? { ...veh, modelOptions: models } : veh));
              }
            })
            .catch(console.error);
        }
        return prev;
      });
    }

    if (field === 'tipoBase' && finalValue === 'Camión') {
      setVehicles(prev => prev.map(v => v.id === id ? { ...v, largo: '', alto: '' } : v));
    }
    
    // Si cambia tipoBase a Moto o ATV, limpiamos el modelo porque las opciones serán diferentes
    if (field === 'tipoBase') {
      setVehicles(prev => prev.map(v => v.id === id ? { ...v, modelo: '', largo: '', alto: '', trim: '' } : v));
    }
    
    // Si cambia marca, modelo o año y es Vehículo, buscamos las medidas automáticamente
    if (field === 'marca' || field === 'modelo' || field === 'anio') {
      setVehicles(prev => {
        const updated = prev.find(veh => veh.id === id);
        if (updated && updated.tipoBase === 'Vehículo') {
           const currentMarca = field === 'marca' ? finalValue : updated.marca;
           const currentModelo = field === 'modelo' ? finalValue : updated.modelo;
           const currentAnio = field === 'anio' ? finalValue : updated.anio;
           
           if (currentMarca && currentModelo && currentAnio) {
             // Iniciar búsqueda automática (sin bloquear el tipeo)
             searchVehicleDimensions(id, currentMarca, currentModelo, currentAnio);
           }
        }
        return prev;
      });
    }
  };

  // Lógica de cálculo
  
  const handleSearchRates = async () => {
    setIsSearchingRates(true);
    setRatesError(null);
    setRatesResults(null);

    // Calcular requerimientos de espacio para guardar en DB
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
          if (validVehicles === 0) totalLength += 0.10;
          if (v.defensa) l += 0.30;
          if (!isNaN(a) && a > 2.35) requireHC = true;
          totalLength += (l + 0.40);
          validVehicles++;
        }
      }
    });

    const espacioSol = totalLength.toFixed(2) + 'm';
    let contenedoresReq = '';
    if (totalLength <= 5.9 && !hasCamion) {
      contenedoresReq = `1 Contenedor de 20' ${requireHC ? 'HC' : ''}`;
    } else if (totalLength <= 12.0) {
      contenedoresReq = `1 Contenedor de 40' ${requireHC ? 'HC' : 'Estándar'}`;
    } else {
      contenedoresReq = `Múltiples contenedores (${Math.ceil(totalLength / 12.0)}x 40' ${requireHC ? 'HC' : 'Estándar'})`;
    }

    setQuoteRequirements({ espacioSol, contenedoresReq });

    // Guardar en DB
    try {
      await fetch('http://localhost:5000/api/v1/quotes/menaje', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dui,
          nombre: clientName,
          telefono,
          zip: zipCode,
          ciudad: city,
          estado: state,
          vehiculos: vehicles,
          espacio_solicitado: espacioSol,
          contenedores: contenedoresReq,
          estatus_migratorio: estatusMigratorio,
          ubicacion_actual: ubicacionActual,
          contacto_alterno_nombre: contactoAlternoNombre,
          contacto_alterno_telefono: contactoAlternoTelefono,
          usa_tercero: usaTercero,
          nombre_tercero: nombreTercero,
          parentesco_tercero: parentescoTercero,
          usa_cuarto: usaCuarto,
          nombre_cuarto: nombreCuarto,
          parentesco_cuarto: parentescoCuarto,
          fecha_cotizacion: fechaCotizacion
        })
      });
    } catch (e) {
      console.error('Error guardando historial de cotización:', e);
    }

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
      <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: 'var(--panel-bg)', borderRadius: '6px', border: '1px solid var(--accent-color)' }}>
        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Box size={16} color="var(--accent-color)" /> Espacio
        </h3>
        
        {hasCamion && (
          <div style={{ padding: '0.5rem', background: 'rgba(218, 165, 32, 0.1)', borderLeft: '3px solid #daa520', color: 'var(--text-primary)', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
            <strong>Ro-Ro:</strong> {vehicles.filter(v => v.tipoBase === 'Camión').length} camión(es) viajan Ro-Ro.
          </div>
        )}

        {!isMissingLengths && validVehicles > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Largo: <strong style={{ color: 'var(--text-primary)' }}>{totalLength.toFixed(2)}m</strong>
              </p>
              
              {totalLength <= 5.9 && !hasCamion ? (
                <div style={{ color: '#3fb950', fontSize: '0.9rem', fontWeight: 'bold' }}>
                  ✓ 1 Cont. 20' {requireHC ? 'HC' : ''}
                </div>
              ) : totalLength <= 12.0 ? (
                <div style={{ color: '#3fb950', fontSize: '0.9rem', fontWeight: 'bold' }}>
                  ✓ {containerText40}
                </div>
              ) : (
                <div style={{ color: '#ffcc00', fontSize: '0.9rem', fontWeight: 'bold' }}>
                  ⚠ {multiContainerText}
                </div>
              )}
            </div>
            
            {/* Visualizador de Contenedores (Múltiples si es necesario) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {(() => {
                const containers = [];
                let currentContainerVehicles = [];
                let currentRenderLeft = 0.10;
                
                vehiclesToRender.forEach((v) => {
                  let l = parseFloat(v.largo);
                  let a = parseFloat(v.alto) || 1.6; // fallback
                  if (v.defensa) l += 0.30;

                  if (currentRenderLeft + l > containerCapacity) {
                    containers.push(currentContainerVehicles);
                    currentContainerVehicles = [];
                    currentRenderLeft = 0.10;
                  }

                  currentContainerVehicles.push({
                    ...v,
                    renderLeft: currentRenderLeft,
                    effectiveLength: l,
                    effectiveHeight: a
                  });

                  currentRenderLeft += (l + 0.40);
                });

                if (currentContainerVehicles.length > 0) {
                  containers.push(currentContainerVehicles);
                }

                return containers.map((containerVehs, cIdx) => (
                  <div key={cIdx}>
                    {containers.length > 1 && (
                      <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        Contenedor {cIdx + 1}
                      </h4>
                    )}
                    <div style={{ width: '100%', position: 'relative', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-color)', backgroundColor: '#fff' }}>
                      <img src="/contenedor.jpeg" alt={`Contenedor ${cIdx + 1}`} style={{ width: '100%', height: 'auto', display: 'block' }} />
                      
                      {containerVehs.map((v, i) => {
                        const widthPercent = (v.effectiveLength / containerCapacity) * 88;
                        const leftPercent = 6 + ((v.renderLeft / containerCapacity) * 88);
                        
                        let imgSrc = '/crossover.jpg';
                        if (v.effectiveHeight > 1.80 || v.effectiveLength > 5.2) imgSrc = '/pickup.jpg';
                        else if (v.effectiveHeight < 1.55) imgSrc = '/carro.jpg';

                        return (
                          <div 
                            key={v.id} 
                            style={{
                              position: 'absolute',
                              bottom: '12%', 
                              left: `${leftPercent}%`,
                              width: `${widthPercent}%`,
                              height: '65%', 
                              display: 'flex',
                              alignItems: 'flex-end',
                              justifyContent: 'center',
                              pointerEvents: 'none'
                            }}
                          >
                            <img 
                              src={imgSrc} 
                              alt={`Vehículo ${cIdx + 1}-${i + 1}`} 
                              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.3))' }} 
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ));
              })()}
            </div>


          </div>
        )}

        {isMissingLengths && (
          <p style={{ color: '#ef4444', fontSize: '0.85rem', margin: 0 }}>Faltan medidas de largo en algunos vehículos.</p>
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
        
        // Fetch driving routes for each port
        const portsWithRoutes = await Promise.all(data.map(async (port) => {
          try {
            const routeRes = await fetch(`http://localhost:5000/api/v1/routes/driving?originLat=${lat}&originLng=${lon}&destinationLat=${port.latitude}&destinationLng=${port.longitude}`);
            if (routeRes.ok) {
              const routeData = await routeRes.json();
              if (routeData.success) {
                return {
                  ...port,
                  distance_miles: routeData.distance_miles, // Overwrite straight-line with road distance
                  duration_minutes: routeData.duration_minutes,
                  duration_formatted: routeData.duration_formatted,
                  geometry: routeData.geometry
                };
              }
            }
          } catch(routeErr) {
            console.error(`Error fetching driving route for port ${port.unlocode}:`, routeErr);
          }
          return port; // fallback to straight-line if route fails
        }));
        
        // Sort by road distance
        portsWithRoutes.sort((a, b) => (a.distance_miles || 9999) - (b.distance_miles || 9999));

        setClosestPorts(portsWithRoutes);
        if (onClosestPortsFound) {
          onClosestPortsFound(portsWithRoutes);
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
    fontSize: '1.1rem',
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
    <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-primary)', paddingBottom: '1rem' }}>
      
      {/* LOGO FIJO */}
      <div style={{ 
        position: 'sticky', 
        top: '-0.75rem', 
        background: 'var(--panel-bg)', // coincidir con el fondo para ocultar lo que sube
        zIndex: 10,
        display: 'flex', 
        justifyContent: 'center', 
        padding: '0.5rem 0',
        marginBottom: '0.25rem',
        borderBottom: resolvedLocation ? '1px solid var(--border-color)' : 'none',
        transition: 'all 0.3s ease'
      }}>
        <img className="theme-aware-logo" alt="Tramitadora SS Logo" style={{ 
          width: '250px', 
          height: 'auto', 
          borderRadius: '8px', 
          objectFit: 'contain',
          transition: 'width 0.3s ease'
        }} />
      </div>

      {/* Sección 0: Cliente */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={20} color="var(--accent-color)" />
            <h2 style={{ fontSize: '1.1rem', margin: 0, fontWeight: 600 }}>Cliente</h2>
          </div>
          <button 
            onClick={() => {
              setBackupClient({ clientName, telefono, dui, estatusMigratorio, ubicacionActual, contactoAlternoNombre, contactoAlternoTelefono, usaTercero, nombreTercero, parentescoTercero, usaCuarto, nombreCuarto, parentescoCuarto, fechaCotizacion });
              setIsClientModalOpen(true);
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', background: 'var(--bg-color)', border: '1px solid var(--accent-color)', color: 'var(--accent-color)', padding: '0.2rem 0.5rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}>
            {clientName || dui ? 'Editar' : <><Plus size={14} /> Agregar</>}
          </button>
        </div>
        
        {clientName || dui ? (
          <div 
            onClick={() => {
              setBackupClient({ clientName, telefono, dui, estatusMigratorio, ubicacionActual, contactoAlternoNombre, contactoAlternoTelefono, usaTercero, nombreTercero, parentescoTercero, usaCuarto, nombreCuarto, parentescoCuarto, fechaCotizacion });
              setIsClientModalOpen(true);
            }}
            style={{ padding: '0.5rem 0.75rem', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {clientName && <div style={{ fontWeight: 'bold', fontSize: '0.95rem', color: 'var(--text-primary)' }}>{clientName}</div>}
            {(telefono || dui) && (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {telefono && <span>📞 {telefono}</span>}
                {telefono && dui && <span style={{ margin: '0 0.5rem' }}>|</span>}
                {dui && <span>💳 {dui}</span>}
              </div>
            )}
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            No se ha asignado un cliente.
          </p>
        )}
      </div>
      
      <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0.25rem 0' }} />

      {/* Sección 1: Ubicación */}
      {(() => {
        const isClientValid = Boolean(clientName);
        
        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={20} color="var(--accent-color)" />
                <h2 style={{ fontSize: '1.1rem', margin: 0, fontWeight: 600, color: 'inherit' }}>Origen (USA)</h2>
              </div>
              {resolvedLocation && (
                <button onClick={() => {
                  setZipCode('');
                  setCity('');
                  setState('');
                  setResolvedLocation(null);
                  if (onLocationFound) onLocationFound(null);
                }} style={{ background: 'transparent', border: 'none', color: '#3b82f6', cursor: 'pointer', textDecoration: 'underline', fontSize: '0.85rem' }}>
                  Editar
                </button>
              )}
            </div>

            {!resolvedLocation ? (
              <>
                <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: '1.5' }}>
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
                      placeholder="Ej. 77375"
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
                        placeholder="Ciudad"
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
                        placeholder="Estado"
                      />
                    </div>
                  </div>
                </div>

                {possibleStates.length > 0 && !isZipResolved && (
                  <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem', marginTop: '1rem' }}>
                    <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', margin: '0 0 10px 0' }}>Encontré esta ciudad en varios estados. ¿Cuál es?</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {possibleStates.map((loc, i) => (
                        <button 
                          key={i}
                          onClick={() => handleStateSelect(loc)}
                          style={{ background: 'var(--bg-color)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '15px', cursor: 'pointer', fontSize: '1rem' }}
                        >
                          {loc.state}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#3fb950', fontSize: '0.95rem', background: 'rgba(35, 134, 54, 0.1)', padding: '0.5rem 0.75rem', borderRadius: '6px' }}>
                <CheckCircle2 size={16} />
                <span>Detectado: <strong>{resolvedLocation}</strong></span>
              </div>
            )}
          </div>
        );
      })()}

      <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0' }} />

      {/* Puertos Cercanos */}
      {closestPorts && closestPorts.length > 0 && (
        <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Opciones Terrestres Sugeridas</h3>
          <div style={{ background: 'var(--panel-bg)', borderRadius: '6px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <thead>
                <tr style={{ background: 'rgba(255, 255, 255, 0.05)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                  <th style={{ padding: '0.5rem' }}>Puerto</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Millas</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Tiempo</th>
                </tr>
              </thead>
              <tbody>
                {closestPorts.map((port, idx) => (
                  <tr 
                    key={idx}
                    onClick={() => {
                      if (onClosestPortsFound) {
                        const updatedPorts = closestPorts.map(p => ({
                          ...p,
                          selected: p.id === port.id || p.unlocode === port.unlocode
                        }));
                        setClosestPorts(updatedPorts);
                        onClosestPortsFound(updatedPorts);
                      }
                    }}
                    style={{ 
                      borderBottom: '1px solid var(--border-color)', 
                      cursor: 'pointer', 
                      background: port.selected ? 'rgba(0, 229, 255, 0.1)' : 'transparent', 
                      transition: 'background 0.2s' 
                    }}
                    onMouseEnter={(e) => { if (!port.selected) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)' }}
                    onMouseLeave={(e) => { if (!port.selected) e.currentTarget.style.background = 'transparent' }}
                  >
                    <td style={{ padding: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{port.name}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{port.distance_miles ? port.distance_miles.toFixed(1) + ' mi' : '...'}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{port.duration_formatted || '...'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sección 2: Vehículos */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Car size={20} color="var(--accent-color)" />
            <h2 style={{ fontSize: '1.1rem', margin: 0, fontWeight: 600, color: 'inherit' }}>Vehículos</h2>
          </div>
          <button 
            onClick={handleAddVehicle}
            style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', background: 'var(--bg-color)', border: '1px solid var(--accent-color)', color: 'var(--accent-color)', padding: '0.2rem 0.5rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold', opacity: 1 }}>
            <Plus size={14} /> Agregar
          </button>
        </div>

          <>
            {vehicles.length === 0 && (
              <p style={{ margin: '0 0 0.5rem 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                No hay vehículos en la lista. Agrega al menos uno.
              </p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {vehicles.map((v, index) => (
                <div key={v.id} style={{ padding: '0.5rem 0.75rem', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '6px', position: 'relative' }}>
                  <button 
                    onClick={() => handleRemoveVehicle(v.id)}
                    style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', right: '0.5rem', background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}>
                    <Trash2 size={16} />
                  </button>
                  
                  <div 
                    onClick={() => {
                      setBackupVehicle(vehicles.find(veh => veh.id === v.id));
                      setEditingVehicleId(v.id);
                    }}
                    style={{ fontWeight: 'bold', fontSize: '0.95rem', color: 'var(--accent-color)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', paddingRight: '2rem' }}>
                    <ChevronRight size={14}/>
                    Vehículo {index + 1} {v.anio || v.marca || v.modelo ? `- ${v.anio ? v.anio + ' ' : ''}${v.marca} ${v.modelo}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </>

        {renderCalculation()}

        {clientName && (resolvedLocation || city || zipCode) && vehicles.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem', marginBottom: '1.5rem' }}>
            <button 
              onClick={handleSearchRates}
              disabled={isSearchingRates}
              style={{ background: 'var(--accent-color)', color: '#fff', border: 'none', padding: '0.75rem 3rem', borderRadius: '8px', fontSize: '1.1rem', fontWeight: 'bold', cursor: isSearchingRates ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', opacity: isSearchingRates ? 0.7 : 1 }}>
              {isSearchingRates ? 'Guardando...' : 'Siguiente'}
            </button>
          </div>
        )}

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
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.05rem' }}>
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
                      background: '#3fb950', color: '#fff', fontSize: '1rem', fontWeight: 'bold', 
                      padding: '4px 12px', borderRadius: '12px', textTransform: 'uppercase', boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}>
                      ✨ Más Económica
                    </div>
                  )}
                  
                  {/* Etiqueta de Ruta */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.05rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '1rem', marginTop: idx === 0 ? '0.5rem' : '0' }}>
                     <Anchor size={18} style={{ color: 'var(--accent-color)' }} /> 
                     <div>
                       <div style={{ color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: 'normal' }}>RUTA</div>
                       {rate.originName} → {rate.routeLabel.split('(')[0].trim()}
                     </div>
                  </div>

                  <div style={{ pointerEvents: 'none', marginBottom: '1rem' }}>
                    <RateCard rate={rate} />
                  </div>

                  {/* Acciones de la Tarjeta */}
                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: 'auto' }}>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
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
                      style={{ flex: 1, padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--accent-color)', background: 'transparent', color: 'var(--accent-color)', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                      🗺️ Ver en Mapa
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRateIndex(idx);
                        setSelectedQuoteForDocument({
                          client: { clientName, dui, telefono },
                          location: { city, state, zipCode },
                          vehicles: vehicles.filter(v => v.tipoBase === 'Vehículo' && parseFloat(v.largo) > 0),
                          requirements: quoteRequirements,
                          rate: rate
                        });
                      }}
                      style={{ flex: 1, padding: '0.75rem', borderRadius: '6px', border: 'none', background: 'var(--accent-color)', color: '#fff', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                      ✅ Seleccionar
                    </button>
                  </div>
                </div>
              )})}
            </div>
          </div>
        )}
      </div>
      
      {/* MODAL DE EDICIÓN DE VEHÍCULO */}
      {editingVehicleId && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--accent-color)', borderRadius: '12px', padding: '2rem', width: '90%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Car size={24} color="var(--accent-color)"/> Datos del Vehículo
            </h2>
            {(() => {
              const v = vehicles.find(veh => veh.id === editingVehicleId);
              if (!v) return null;
              return (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Tipo Base</label>
                      <select 
                        value={v.tipoBase} 
                        onChange={(e) => handleVehicleChange(v.id, 'tipoBase', e.target.value)}
                        style={{ ...simpleInputStyle, cursor: 'pointer' }}
                      >
                        <option value="Vehículo">Vehículo</option>
                        <option value="Camión">Camión</option>
                        <option value="Motocicleta">Motocicleta</option>
                        <option value="ATV/UTV">ATV/UTV</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Año</label>
                      <select 
                        value={v.anio} 
                        onChange={(e) => handleVehicleChange(v.id, 'anio', e.target.value)}
                        style={{ ...simpleInputStyle, cursor: 'pointer' }}
                      >
                        <option value="">Seleccione...</option>
                        {(() => {
                          const currentYear = new Date().getFullYear();
                          const maxYear = currentYear + 1;
                          const numYears = v.tipoBase === 'Camión' ? 15 : 8;
                          return Array.from({ length: numYears + 1 }, (_, i) => maxYear - i).map(y => (
                            <option key={y} value={y}>{y}</option>
                          ));
                        })()}
                      </select>
                      {(() => {
                        const currentYear = new Date().getFullYear();
                        const numYears = v.tipoBase === 'Camión' ? 15 : 8;
                        const oldestYear = currentYear + 1 - numYears;
                        if (v.anio && parseInt(v.anio) === oldestYear && new Date().getMonth() >= 8) {
                          return (
                            <div style={{ marginTop: '4px', color: '#d97706', fontSize: '0.8rem', fontWeight: 'bold' }}>
                              ⚠ Hay riesgo de no entrar a tiempo
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem', position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Marca</label>
                    <input 
                      type="text" 
                      list="makes-list"
                      value={v.marca} 
                      onChange={(e) => handleVehicleChange(v.id, 'marca', e.target.value)} 
                      style={simpleInputStyle} 
                    />
                    <datalist id="makes-list">
                      {vehicleMakes.map(m => (
                        <option key={m.id} value={m.name} />
                      ))}
                    </datalist>
                  </div>

                  <div style={{ marginBottom: '1rem', position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Modelo</label>
                    <input 
                      type="text" 
                      list={`models-list-${v.id}`}
                      value={v.modelo} 
                      onChange={(e) => handleVehicleChange(v.id, 'modelo', e.target.value)} 
                      style={{...simpleInputStyle, paddingRight: '2.5rem'}} 
                    />
                    
                    {v.modelOptions && v.modelOptions.length > 0 && (
                      <datalist id={`models-list-${v.id}`}>
                        {v.modelOptions.map(opt => (
                          <option key={opt.id} value={opt.name} />
                        ))}
                      </datalist>
                    )}

                    {v.loadingAPI && (
                      <div style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(10%)' }}>
                        <Loader2 size={18} color="var(--accent-color)" className="spin-animation" />
                      </div>
                    )}
                    
                    {v.notFound && (
                      <div style={{ marginTop: '8px', color: '#d97706', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(217, 119, 6, 0.1)', padding: '8px', borderRadius: '6px' }}>
                        <span>⚠</span> No encontramos medidas para este modelo. Por favor digítalas manualmente.
                      </div>
                    )}
                    
                    {v.trim && !v.notFound && !v.loadingAPI && (
                      <div style={{ marginTop: '8px', color: '#3fb950', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(63, 185, 80, 0.1)', padding: '8px', borderRadius: '6px' }}>
                        <CheckCircle2 size={16} /> Medidas obtenidas: {v.trim}
                      </div>
                    )}
                  </div>

                  {v.tipoBase === 'Vehículo' && (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Largo (m) <strong style={{ color: '#ef4444' }}>*</strong></label>
                          <input type="number" step="0.01" value={v.largo} onChange={(e) => handleVehicleChange(v.id, 'largo', e.target.value)} style={simpleInputStyle} />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Alto (m)</label>
                          <input type="number" step="0.01" value={v.alto} onChange={(e) => handleVehicleChange(v.id, 'alto', e.target.value)} style={simpleInputStyle} />
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-color)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.05rem', color: 'var(--text-primary)', cursor: 'pointer', userSelect: 'none' }}>
                          <input type="checkbox" checked={v.defensa} onChange={(e) => handleVehicleChange(v.id, 'defensa', e.target.checked)} style={{ cursor: 'pointer', width: '20px', height: '20px' }} />
                          ¿El vehículo tiene una defensa extra o 'tumbaburros'?
                        </label>
                      </div>
                    </>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem', gap: '1rem' }}>
                    <button 
                      onClick={() => {
                        if (!backupVehicle) {
                          setVehicles(prev => prev.filter(veh => veh.id !== editingVehicleId));
                        } else {
                          setVehicles(prev => prev.map(veh => veh.id === editingVehicleId ? backupVehicle : veh));
                        }
                        setEditingVehicleId(null);
                      }} 
                      style={{ background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '0.85rem 1.5rem', borderRadius: '8px', fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer' }}>
                      Cancelar
                    </button>
                    <button onClick={() => setEditingVehicleId(null)} style={{ background: 'var(--accent-color)', color: '#fff', border: 'none', padding: '0.85rem 2.5rem', borderRadius: '8px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                      Guardar
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
      {/* MODAL DE CLIENTE */}
      {isClientModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--accent-color)', borderRadius: '12px', padding: '2rem', width: '90%', maxWidth: '400px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={24} color="var(--accent-color)"/> Datos del Cliente
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Fecha de Cotización</label>
                <input 
                  type="date" 
                  value={fechaCotizacion} 
                  onChange={e => setFechaCotizacion(e.target.value)} 
                  style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}} 
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Nombre Completo</label>
                <input 
                  type="text" 
                  placeholder="Ej: Juan Pérez" 
                  value={clientName} 
                  onChange={e => setClientName(e.target.value)} 
                  style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}} 
                />
              </div>
              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Teléfono</label>
                <input 
                  type="text" 
                  placeholder="Ej: (555) 555-5555 o 7777-7777" 
                  value={telefono} 
                  onChange={e => {
                    setTelefono(e.target.value);
                    setTelefonoError('');
                  }} 
                  style={{
                    ...simpleInputStyle, 
                    padding: '0.5rem 0.75rem', 
                    fontSize: '0.95rem',
                    borderColor: telefonoError ? '#ef4444' : 'var(--border-color)'
                  }} 
                />
                {telefonoError && <div style={{ color: '#ef4444', fontSize: '0.8rem', position: 'absolute', bottom: '-20px', right: 0, fontWeight: 'bold' }}>{telefonoError}</div>}
              </div>
              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>DUI</label>
                <input 
                  type="text" 
                  placeholder="Ej: 12345678-9" 
                  value={dui} 
                  onChange={handleDuiChange} 
                  maxLength={10}
                  style={{
                    ...simpleInputStyle, 
                    padding: '0.5rem 0.75rem',
                    fontSize: '0.95rem',
                    borderColor: duiError ? '#ef4444' : (dui.length === 10 && !duiError ? '#3fb950' : 'var(--border-color)')
                  }} 
                />
                {duiError && <div style={{ color: '#ef4444', fontSize: '0.8rem', position: 'absolute', bottom: '-20px', right: 0, fontWeight: 'bold' }}>{duiError}</div>}
              </div>

              {/* NEW FIELDS START */}
              <div>
                <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Estatus Migratorio</label>
                <select 
                  value={estatusMigratorio} 
                  onChange={e => setEstatusMigratorio(e.target.value)} 
                  style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}}
                >
                  <option value="">Seleccione...</option>
                  <option value="TPS">TPS</option>
                  <option value="Residente">Residente</option>
                  <option value="Ciudadano">Ciudadano</option>
                  <option value="Ilegal">Ilegal</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Ubicación Actual</label>
                <select 
                  value={ubicacionActual} 
                  onChange={e => setUbicacionActual(e.target.value)} 
                  style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}}
                >
                  <option value="">Seleccione...</option>
                  <option value="USA">USA</option>
                  <option value="El Salvador">El Salvador</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Contacto Alterno (Nombre)</label>
                  <input 
                    type="text" 
                    placeholder="Ej: María Pérez" 
                    value={contactoAlternoNombre} 
                    onChange={e => setContactoAlternoNombre(e.target.value)} 
                    style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}} 
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Contacto Alterno (Tel)</label>
                  <input 
                    type="text" 
                    placeholder="Ej: (555) 555-5555" 
                    value={contactoAlternoTelefono} 
                    onChange={e => setContactoAlternoTelefono(e.target.value)} 
                    style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}} 
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={usaTercero} onChange={e => setUsaTercero(e.target.checked)} />
                  ¿Usará nombre de un tercero?
                </label>
                {usaTercero && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
                    <input 
                      type="text" 
                      placeholder="Nombre del tercero" 
                      value={nombreTercero} 
                      onChange={e => setNombreTercero(e.target.value)} 
                      style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}} 
                    />
                    <input 
                      type="text" 
                      placeholder="Parentesco" 
                      value={parentescoTercero} 
                      onChange={e => setParentescoTercero(e.target.value)} 
                      style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}} 
                    />
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={usaCuarto} onChange={e => setUsaCuarto(e.target.checked)} />
                  ¿Usará nombre de un cuarto?
                </label>
                {usaCuarto && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
                    <input 
                      type="text" 
                      placeholder="Nombre del cuarto" 
                      value={nombreCuarto} 
                      onChange={e => setNombreCuarto(e.target.value)} 
                      style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}} 
                    />
                    <input 
                      type="text" 
                      placeholder="Parentesco" 
                      value={parentescoCuarto} 
                      onChange={e => setParentescoCuarto(e.target.value)} 
                      style={{...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem'}} 
                    />
                  </div>
                )}
              </div>
              {/* NEW FIELDS END */}
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2.5rem', gap: '1rem' }}>
              <button 
                onClick={() => {
                  if (backupClient) {
                    setClientName(backupClient.clientName);
                    setTelefono(backupClient.telefono);
                    setDui(backupClient.dui);
                    setEstatusMigratorio(backupClient.estatusMigratorio);
                    setUbicacionActual(backupClient.ubicacionActual);
                    setContactoAlternoNombre(backupClient.contactoAlternoNombre);
                    setContactoAlternoTelefono(backupClient.contactoAlternoTelefono);
                    setUsaTercero(backupClient.usaTercero);
                    setNombreTercero(backupClient.nombreTercero);
                    setParentescoTercero(backupClient.parentescoTercero);
                    setUsaCuarto(backupClient.usaCuarto);
                    setNombreCuarto(backupClient.nombreCuarto);
                    setParentescoCuarto(backupClient.parentescoCuarto);
                    setFechaCotizacion(backupClient.fechaCotizacion);
                  }
                  setTelefonoError('');
                  setDuiError('');
                  setIsClientModalOpen(false);
                }} 
                style={{ background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '0.75rem 1.5rem', borderRadius: '8px', fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer' }}>
                Cancelar
              </button>
              <button 
                onClick={() => {
                  let hasError = false;

                  if (telefono && !validateTelefono(telefono)) {
                    setTelefonoError('Formato inválido (USA o SV)');
                    hasError = true;
                  }

                  if (dui.length > 0 && dui.length < 10) {
                    setDuiError('DUI Incompleto');
                    hasError = true;
                  }
                  if (dui.length === 10 && !validateDui(dui)) {
                    setDuiError('DUI Inválido (No cuadra)');
                    hasError = true;
                  }

                  if (hasError) return;

                  setIsClientModalOpen(false);
                }} 
                disabled={!clientName}
                style={{ background: 'var(--accent-color)', color: '#fff', border: 'none', padding: '0.75rem 2rem', borderRadius: '8px', fontSize: '1rem', fontWeight: 'bold', cursor: clientName ? 'pointer' : 'not-allowed', opacity: clientName ? 1 : 0.5, boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Modal de Cotización Formal */}
      <QuoteDocumentModal 
        quote={selectedQuoteForDocument} 
        onClose={() => setSelectedQuoteForDocument(null)} 
      />
    </div>
  );
};

export default RateEngineDashboard;
