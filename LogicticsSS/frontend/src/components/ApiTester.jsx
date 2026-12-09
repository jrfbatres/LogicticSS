import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect } from 'react';
import { Play, Code2, Layers, Settings2, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';

const ApiTester = () => {
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  
  const [selectedService, setSelectedService] = useState('');
  const [testMode, setTestMode] = useState('STANDARD'); // STANDARD o PROVIDER
  const [selectedProvider, setSelectedProvider] = useState('');
  
  const [requestJson, setRequestJson] = useState('{\n  \n}');
  const [responseJson, setResponseJson] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(null); // 'success', 'error', null

  // Fetch inicial (simulado por ahora hasta que el backend exista)
  useEffect(() => {
    // Aquí haremos fetch a /api/v1/system/services
    // Por ahora usamos mock data temporal para que la UI funcione
    setServices([
      { id: 1, codigo: 'SCHEDULE', nombre: 'Itinerarios de Buques' },
      { id: 2, codigo: 'RATES', nombre: 'Cotización de Fletes' },
      { id: 3, codigo: 'BOOKING', nombre: 'Reservas' },
      { id: 4, codigo: 'BRANDS', nombre: 'Catálogo de Marcas' },
      { id: 5, codigo: 'MODELS', nombre: 'Catálogo de Modelos' },
      { id: 6, codigo: 'DIMENSIONS', nombre: 'Catálogo de Medidas' },
      { id: 7, codigo: 'TRACKING', nombre: 'Tracking (Estado / Ubicación)' },
      { id: 8, codigo: 'PORTS', nombre: 'Catálogo de Puertos' },
      { id: 9, codigo: 'VESSELS', nombre: 'Catálogo de Buques' },
      { id: 10, codigo: 'ROUTING', nombre: 'Rutas Marítimas' },
      { id: 11, codigo: 'EQUIPMENT', nombre: 'Códigos de Equipo (Yardas)' },
      { id: 12, codigo: 'HS_CODES', nombre: 'Códigos Arancelarios (HS)' },
      { id: 13, codigo: 'REPORTING', nombre: 'Reportes de Uso' },
      { id: 14, codigo: 'VGM', nombre: 'VGM (Peso Bruto Verificado)' },
      { id: 15, codigo: 'INLAND', nombre: 'Transporte Terrestre (Inland)' }
    ]);
    
    setProviders([
      { id: 1, api_servicio_id: 1, codigo_proveedor: 'MSC_SCHEDULE_V3', nombre: 'MSC (Schedule)' },
      { id: 2, api_servicio_id: 1, codigo_proveedor: 'MAERSK_SCHEDULE_V2', nombre: 'Maersk (Schedule)' },
      { id: 17, api_servicio_id: 1, codigo_proveedor: 'CMA_SCHEDULE_V2', nombre: 'CMA CGM (Schedule)' },
      { id: 3, api_servicio_id: 2, codigo_proveedor: 'MSC_RATES_V1', nombre: 'MSC (Rates)' },
      { id: 4, api_servicio_id: 3, codigo_proveedor: 'MAERSK_BOOKING_V2', nombre: 'Maersk (Booking v2)' },
      { id: 4, api_servicio_id: 4, codigo_proveedor: 'CARAPI_MAKES', nombre: 'CarAPI (Marcas)' },
      { id: 5, api_servicio_id: 5, codigo_proveedor: 'VPIC_MODELS', nombre: 'vPIC (Modelos)' },
      { id: 6, api_servicio_id: 6, codigo_proveedor: 'CARAPI_DIMS', nombre: 'CarAPI (Medidas)' },
      { id: 7, api_servicio_id: 7, codigo_proveedor: 'MSC_TRACKING_V1', nombre: 'MSC (Tracking)' },
      { id: 8, api_servicio_id: 7, codigo_proveedor: 'MAERSK_TRACKING_V2', nombre: 'Maersk (Tracking)' },
      { id: 9, api_servicio_id: 8, codigo_proveedor: 'MSC_PORTS_V1', nombre: 'MSC (Puertos)' },
      { id: 10, api_servicio_id: 9, codigo_proveedor: 'MSC_VESSELS_V1', nombre: 'MSC (Buques)' },
      { id: 18, api_servicio_id: 9, codigo_proveedor: 'CMA_VESSELS_V2', nombre: 'CMA CGM (Fleet)' },
      { id: 11, api_servicio_id: 10, codigo_proveedor: 'MSC_ROUTING_V1', nombre: 'MSC (Rutas)' },
      { id: 19, api_servicio_id: 10, codigo_proveedor: 'CMA_ROUTING_V2', nombre: 'CMA CGM (Lines)' },
      { id: 12, api_servicio_id: 11, codigo_proveedor: 'MSC_EQUIPMENT_V1', nombre: 'MSC (Equipos/Yardas)' },
      { id: 13, api_servicio_id: 12, codigo_proveedor: 'MSC_HSCODES_V1', nombre: 'MSC (HS Codes)' },
      { id: 14, api_servicio_id: 13, codigo_proveedor: 'MSC_REPORTING_V1', nombre: 'MSC (Reportes)' },
      { id: 15, api_servicio_id: 14, codigo_proveedor: 'MAERSK_VGM_V1', nombre: 'Maersk (VGM)' },
      { id: 16, api_servicio_id: 15, codigo_proveedor: 'MAERSK_INLAND_V1', nombre: 'Maersk (Inland)' }
    ]);
  }, []);

  // Cargar template de ejemplo cuando cambia el servicio
  useEffect(() => {
    const templates = {
      'SCHEDULE': {
        "imo": "9342786",
        "portCode": "SVSAL",
        "startDate": "2026-09-01"
      },
      'RATES': {
        "origin": "SVSAL",
        "destination": "USMIA",
        "containerType": "40HC"
      },
      'BOOKING': {
        "origin": "SVSAL",
        "destination": "USMIA",
        "departureDate": "2026-09-01",
        "container": { "type": "40HC", "quantity": 1 }
      },
      'BRANDS': {
        "year": 2024
      },
      'MODELS': {
        "make": "TOYOTA",
        "year": 2024
      },
      'DIMENSIONS': {
        "make": "TOYOTA",
        "model": "COROLLA",
        "year": 2024
      },
      'TRACKING': {
        "bookingReference": "MEDU1234567"
      },
      'PORTS': {
        "unLocationCode": "USMIA"
      },
      'VESSELS': {
        "imoNumber": "9342786"
      },
      'ROUTING': {
        "origin": "SVSAL",
        "destination": "USMIA"
      },
      'EQUIPMENT': {
        "locationCode": "USMIA"
      },
      'HS_CODES': {
        "harmonizedSystemCode": "8703"
      },
      'REPORTING': {
        "dateEnum": "1"
      },
      'VGM': {
        "vgmSource": "Shipper",
        "vgm": 23000.56,
        "vgmUnit": "KGS",
        "vgmMethod": "CALCULATED",
        "authorizedPersonName": "Juan Perez"
      },
      'INLAND': {
        "origin": "USMIA",
        "destination": "USMIA-YARD1",
        "containerType": "40HC",
        "cargoWeight": 20000,
        "weightUnit": "KGS"
      }
    };
    
    if (selectedService && templates[selectedService]) {
      setRequestJson(JSON.stringify(templates[selectedService], null, 2));
    } else {
      setRequestJson('{\\n  \\n}');
    }
  }, [selectedService]);

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(requestJson);
      setRequestJson(JSON.stringify(parsed, null, 2));
    } catch (e) {
      alert("El JSON de entrada no es válido.");
    }
  };

  const handleTest = async () => {
    setIsLoading(true);
    setStatus(null);
    setResponseJson('');
    
    try {
      // Validar JSON
      const parsedRequest = JSON.parse(requestJson);
      
      let url = `${API_BASE_URL}/api/v1/dynamic/test`;
      if (testMode === 'STANDARD') {
        url += `/standard/${selectedService}`;
      } else {
        url += `/provider/${selectedProvider}`;
      }
      
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsedRequest)
      });
      
      const data = await res.json();
      setResponseJson(JSON.stringify(data, null, 2));
      setStatus(res.ok ? 'success' : 'error');
      
    } catch (e) {
      setResponseJson(JSON.stringify({ error: e.message }, null, 2));
      setStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  const getFilteredProviders = () => {
    const s = services.find(srv => srv.codigo === selectedService);
    if (!s) return [];
    return providers.filter(p => p.api_servicio_id === s.id);
  };

  const inputStyle = {
    padding: '0.75rem',
    borderRadius: '6px',
    border: '1px solid var(--border-color)',
    background: 'var(--bg-color)',
    color: 'var(--text-primary)',
    width: '100%',
    boxSizing: 'border-box'
  };

  return (
    <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem', height: '100%', boxSizing: 'border-box' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
        <Settings2 size={28} color="var(--accent-color)" />
        <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--text-primary)' }}>API Tester (Dynamic Engine)</h1>
      </div>

      {/* CONTROLES SUPERIORES */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', background: 'var(--panel-bg)', padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
        
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>1. Servicio Funcional (Padre)</label>
          <select style={inputStyle} value={selectedService} onChange={(e) => setSelectedService(e.target.value)}>
            <option value="">-- Seleccionar --</option>
            {services.map(s => (
              <option key={s.codigo} value={s.codigo}>{s.codigo} - {s.nombre}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>2. Modo de Prueba</label>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: 'var(--text-primary)' }}>
              <input type="radio" checked={testMode === 'STANDARD'} onChange={() => setTestMode('STANDARD')} disabled={!selectedService} />
              Estándar (Padre)
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: 'var(--text-primary)' }}>
              <input type="radio" checked={testMode === 'PROVIDER'} onChange={() => setTestMode('PROVIDER')} disabled={!selectedService} />
              Individual (Naviera)
            </label>
          </div>
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>3. Proveedor (Si es Individual)</label>
          <select style={inputStyle} value={selectedProvider} onChange={(e) => setSelectedProvider(e.target.value)} disabled={testMode !== 'PROVIDER'}>
            <option value="">-- Seleccionar --</option>
            {getFilteredProviders().map(p => (
              <option key={p.codigo_proveedor} value={p.codigo_proveedor}>{p.nombre}</option>
            ))}
          </select>
        </div>

      </div>

      {/* ÁREA DE JSON */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', flex: 1, minHeight: '400px' }}>
        
        {/* REQUEST */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
              <Code2 size={18} /> Request JSON
            </h3>
            <button onClick={handleFormatJson} style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', padding: '0.25rem 0.75rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}>
              Formatear JSON
            </button>
          </div>
          <textarea 
            value={requestJson}
            onChange={(e) => setRequestJson(e.target.value)}
            style={{ flex: 1, fontFamily: 'monospace', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#1e1e1e', color: '#d4d4d4', resize: 'none' }}
            spellCheck="false"
          />
          <button 
            onClick={handleTest}
            disabled={!selectedService || isLoading || (testMode === 'PROVIDER' && !selectedProvider)}
            style={{ 
              marginTop: '0.5rem', padding: '1rem', background: 'var(--accent-color)', color: '#fff', border: 'none', borderRadius: '8px', 
              fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', cursor: isLoading ? 'wait' : 'pointer',
              opacity: (!selectedService || (testMode === 'PROVIDER' && !selectedProvider)) ? 0.5 : 1
            }}>
            {isLoading ? <Loader2 size={18} className="lucide-spin" /> : <Play size={18} />}
            Ejecutar Prueba
          </button>
        </div>

        {/* RESPONSE */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
              <Layers size={18} /> Response JSON
            </h3>
            {status === 'success' && <span style={{ color: '#3fb950', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem' }}><CheckCircle2 size={14}/> Éxito</span>}
            {status === 'error' && <span style={{ color: '#f85149', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem' }}><AlertTriangle size={14}/> Error</span>}
          </div>
          <textarea 
            value={responseJson}
            readOnly
            style={{ flex: 1, fontFamily: 'monospace', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#1e1e1e', color: '#d4d4d4', resize: 'none' }}
          />
        </div>

      </div>
    </div>
  );
};

export default ApiTester;
