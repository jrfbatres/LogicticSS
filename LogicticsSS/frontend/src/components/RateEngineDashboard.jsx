import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Loader2, CheckCircle2, Building, Map, Car, Plus, Trash2, Box, Ship, ChevronDown, ChevronRight, Anchor, User, Sparkles, Navigation, Maximize2, X, Copy, Check, Save } from 'lucide-react';
import { createPortal } from 'react-dom';
import RateCard from './RateCard';
import QuoteDocumentModal from './QuoteDocumentModal';
import { EL_SALVADOR_GEO, EL_SALVADOR_DEPARTAMENTOS } from '../data/elSalvadorGeo';

// Sección "Cliente" oculta por ahora. Cambiar a true para volver a mostrarla.
const SHOW_CLIENT_SECTION = false;
// Consultas al webservice de MSC deshabilitadas temporalmente al cotizar.
const ENABLE_MSC_RATES = false;
// Búsqueda y visualización de puertos deshabilitadas temporalmente (se habilitarán yardas).
const ENABLE_PORTS = false;
// Recargo estándar de grúa cuando el vehículo lleva mercadería/carga adentro (USD).
const GRUA_RECARGO_CON_CARGA_USD = 50;

const RateEngineDashboard = ({ onLocationFound, onClosestPortsFound, onViewRoute, onDestinationChange, mode = 'contenedor', mapSelectedState = null }) => {
  // Página de Vehículos: sin selector de espacio ni visualizador de contenedor/menaje
  const isVehicleMode = mode === 'vehiculos';
  // El porcentaje de margen sobre flete marítimo se administra desde Configuración (default 0%)
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  // === ESTADO DE REFERENCIA ===
  const [vehicleMakes, setVehicleMakes] = useState([]);
  const [fallbackDimensions, setFallbackDimensions] = useState({});
  const [destinationCountries, setDestinationCountries] = useState([
    { id: 1, codigo: 'SV', nombre: 'El Salvador', bandera: '🇸🇻', puerto_principal: 'Acajutla (SVAQJ)', latitud: 13.7025, longitud: -89.1086 },
    { id: 2, codigo: 'GT', nombre: 'Guatemala', bandera: '🇬🇹', puerto_principal: 'Santo Tomás de Castilla (GTSTC)', latitud: 14.6349, longitud: -90.5069 }
  ]);
  const [selectedDestCountry, setSelectedDestCountry] = useState(null); // Sin selección por defecto en Vehículos

  // === DESTINO PARA CONTENEDORES (El Salvador, Ciudad de Guatemala, Puerto Barrios) ===
  const CONTAINER_DESTINATIONS = [
    { codigo: 'SV', nombre: 'El Salvador', corto: 'El Salvador' },
    { codigo: 'GT_CITY', nombre: 'Ciudad de Guatemala', corto: 'Ciudad de Guatemala' },
    { codigo: 'GT_PB', nombre: 'Puerto Barrios, Guatemala', corto: 'Puerto Barrios, GT' }
  ];
  const [containerDestCode, setContainerDestCode] = useState(''); // '', 'SV', 'GT_CITY', 'GT_PB'
  const selectedContainerDestObj = CONTAINER_DESTINATIONS.find((d) => d.codigo === containerDestCode) || null;

  useEffect(() => {
    if (typeof onDestinationChange === 'function') {
      const activeDest = isVehicleMode ? (selectedDestCountry?.codigo || '') : containerDestCode;
      onDestinationChange(activeDest);
    }
  }, [isVehicleMode, selectedDestCountry, containerDestCode, onDestinationChange]);
  const [svDepartamento, setSvDepartamento] = useState('');
  const [svMunicipio, setSvMunicipio] = useState('');
  const [svDistrito, setSvDistrito] = useState('');
  const [svAduanaRoute, setSvAduanaRoute] = useState(null);
  const [loadingSvRoute, setLoadingSvRoute] = useState(false);
  const [fleteTerrestreSv, setFleteTerrestreSv] = useState([
    { km_min: 0, km_max: null, tarifa_base_usd: 110, precio_por_km_usd: 2, margen_porcentaje: 20, tarifa_minima_usd: 120 }
  ]);

  useEffect(() => {
    if (isVehicleMode || containerDestCode !== 'SV' || !svDepartamento || !svMunicipio || !svDistrito) {
      setSvAduanaRoute(null);
      return;
    }
    let cancelled = false;
    setLoadingSvRoute(true);
    setSvAduanaRoute(null);
    const params = new URLSearchParams({
      departamento: svDepartamento,
      municipio: svMunicipio,
      distrito: svDistrito
    });
    fetch(`${API_BASE_URL}/api/v1/routes/aduana-san-bartolo?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data && data.success) {
          setSvAduanaRoute(data);
        }
      })
      .catch((err) => console.error('Error calculando ruta desde Aduana San Bartolo:', err))
      .finally(() => {
        if (!cancelled) setLoadingSvRoute(false);
      });
    return () => { cancelled = true; };
  }, [isVehicleMode, containerDestCode, svDepartamento, svMunicipio, svDistrito]);

  // === ESTADO DE ESPACIO DE CONTENEDOR (pallet, 10 pies, 20 pies, 40 pies) ===
  const [containerSize, setContainerSize] = useState(null); // Sin selección por defecto
  const [palletCount, setPalletCount] = useState(1); // Cantidad de pallets cuando se elige 'pallet'
  const [containerStep, setContainerStep] = useState(1); // Pasos en Contenedores: 1=Ubicación, 2=Espacio, 3=Vehículo, 4=Cotizar
  const [isAutoAssigned40, setIsAutoAssigned40] = useState(false);
  const [yardQuoteResults, setYardQuoteResults] = useState(null);
  const [selectedYardQuote, setSelectedYardQuote] = useState(null);
  const [quotePopupTab, setQuotePopupTab] = useState('resumen'); // 'resumen' | 'detalle'
  const [copyImageStatus, setCopyImageStatus] = useState('idle'); // 'idle' | 'copying' | 'copied' | 'downloaded'
  // Datos de contacto del cliente solicitados antes de mostrar la cotización (guarda histórico múltiple por cliente)
  const [leadContact, setLeadContact] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('tss_quote_client_contact') || 'null');
      if (stored && stored.nombre && stored.telefono) return stored;
    } catch {}
    return { nombre: '', telefono: '' };
  });
  const [leadConfirmedThisSession, setLeadConfirmedThisSession] = useState(false);
  const [showPreQuoteLeadModal, setShowPreQuoteLeadModal] = useState(false);
  const [leadNameInput, setLeadNameInput] = useState('');
  const [leadPhoneInput, setLeadPhoneInput] = useState('');
  const [leadError, setLeadError] = useState('');
  const supportsContactPicker = typeof navigator !== 'undefined' && 'contacts' in navigator && typeof window !== 'undefined' && 'ContactsManager' in window;

  const handlePickMobileContact = async () => {
    try {
      if (!supportsContactPicker) return;
      const picked = await navigator.contacts.select(['name', 'tel'], { multiple: false });
      if (Array.isArray(picked) && picked.length > 0) {
        const c = picked[0];
        if (Array.isArray(c.name) && c.name[0] && !leadNameInput.trim()) {
          setLeadNameInput(String(c.name[0]).trim());
        }
        if (Array.isArray(c.tel) && c.tel[0]) {
          setLeadPhoneInput(String(c.tel[0]).trim());
        }
      }
    } catch {}
  };
  const [lastAutoSavedId, setLastAutoSavedId] = useState(null);
  const autoSavedFingerprintsRef = useRef(new Set());

  const [showSaveQuoteModal, setShowSaveQuoteModal] = useState(false);
  const [saveQuoteName, setSaveQuoteName] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tss_quote_client_contact') || 'null')?.nombre || '';
    } catch { return ''; }
  });
  const [saveQuotePhone, setSaveQuotePhone] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tss_quote_client_contact') || 'null')?.telefono || '';
    } catch { return ''; }
  });
  const [saveQuoteStatus, setSaveQuoteStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [saveQuoteError, setSaveQuoteError] = useState('');
  const [savedQuoteId, setSavedQuoteId] = useState(null);

  const openPreQuoteLeadPopup = () => {
    setLeadNameInput(leadContact.nombre || '');
    setLeadPhoneInput(leadContact.telefono || '');
    setLeadError('');
    setShowPreQuoteLeadModal(true);
  };

  const handleGoToCotizarStep = () => {
    if (leadConfirmedThisSession && leadContact.nombre && leadContact.telefono) {
      setContainerStep(4);
    } else {
      openPreQuoteLeadPopup();
    }
  };

  const handlePreQuoteLeadSubmit = (e) => {
    e.preventDefault();
    const nombre = leadNameInput.trim();
    const telefono = leadPhoneInput.trim();
    const digits = telefono.replace(/\D/g, '');
    if (!nombre) {
      setLeadError('Por favor ingresa tu nombre.');
      return;
    }
    if (digits.length < 7) {
      setLeadError('Por favor ingresa un número de teléfono válido (al menos 7 dígitos).');
      return;
    }
    const nextContact = { nombre, telefono };
    setLeadContact(nextContact);
    setSaveQuoteName(nombre);
    setSaveQuotePhone(telefono);
    try {
      localStorage.setItem('tss_quote_client_contact', JSON.stringify(nextContact));
    } catch {}
    setLeadConfirmedThisSession(true);
    setShowPreQuoteLeadModal(false);
    setContainerStep(4);
  };

  const buildQuoteSavePayload = (yardQuote, nombre, telefono) => {
    const liveGrua = parseFloat(gruaAYardaUsd);
    const gruaUsd = !isNaN(liveGrua) && liveGrua > 0
      ? Number(liveGrua.toFixed(2))
      : Number(yardQuote.grua_usd || 0);
    const esVeh = Boolean(yardQuote.esSoloVehiculos);
    const esPallet = !esVeh && (String(yardQuote.tipo || containerSize || '').toLowerCase().includes('pallet'));
    const tipoCot = esVeh ? 'VEHICULO' : (esPallet ? 'PALLET' : 'CONTENEDOR');

    return {
      cliente_nombre: nombre,
      cliente_telefono: telefono,
      tipo_cotizacion: tipoCot,
      origen_zip: zipCode || null,
      origen_ciudad: city || null,
      origen_estado: state || null,
      origen_completo: resolvedLocation || (city && state ? `${city}, ${state}` : (zipCode || null)),
      proveedor_nombre: yardQuote.proveedor || null,
      yarda_nombre: yardQuote.yarda || null,
      yarda_ubicacion: yardQuote.ubicacion || null,
      distancia_millas: yardQuote.distance_miles ?? null,
      duracion_estimada: yardQuote.duration_formatted || null,
      destino_pais: yardQuote.destinoPais || (esVeh ? (selectedDestCountry?.nombre || 'El Salvador') : 'El Salvador'),
      destino_codigo: esVeh ? (selectedDestCountry?.codigo || 'SV') : (containerDestCode || 'SV'),
      destino_departamento: !esVeh && containerDestCode === 'SV' ? (svDepartamento || null) : null,
      destino_distrito: !esVeh && containerDestCode === 'SV' ? (svDistrito || null) : null,
      destino_municipio: !esVeh && containerDestCode === 'SV' ? (svMunicipio || null) : null,
      distancia_aduana_km: !esVeh && containerDestCode === 'SV' && svAduanaRoute?.distance_km != null
        ? Number(svAduanaRoute.distance_km)
        : null,
      contenedor_tamano: esVeh ? null : (yardQuote.tipo || containerSize || null),
      cantidad_pallets: esPallet ? palletCount : null,
      incluye_vehiculo: Boolean(esVeh || yardQuote.conVehiculo || vehicles.length > 0),
      vehiculos: (vehicles || []).map((v) => ({
        marca: v.marca || '',
        modelo: v.modelo || '',
        anio: v.anio || '',
        tipoBase: v.tipoBase || 'Vehículo',
        largo: v.largo || null,
        alto: v.alto || null,
        defensa: Boolean(v.defensa),
        llevaMercaderia: Boolean(v.llevaMercaderia)
      })),
      total_usd: yardQuote.precio_total_usd ?? (yardQuote.sinCarga ? yardQuote.sinCarga.total : null),
      total_sin_carga_usd: yardQuote.sinCarga ? Number(yardQuote.sinCarga.total) : null,
      total_con_carga_usd: yardQuote.conCarga ? Number(yardQuote.conCarga.total) : null,
      grua_usd: gruaUsd,
      margen_maritimo_pct: Number(cargosConfig.margen_flete_maritimo_pct ?? 0),
      detalle_costos: {
        secciones: yardQuote.desglose || [],
        sinCarga: yardQuote.sinCarga || null,
        conCarga: yardQuote.conCarga || null
      }
    };
  };

  // Guardado automático en histórico cada vez que se genera una cotización distinta para el cliente
  useEffect(() => {
    if (containerStep !== 4) return;
    if (!leadContact.nombre || !leadContact.telefono) return;
    if (!yardQuoteResults || !Array.isArray(yardQuoteResults.yardas) || yardQuoteResults.yardas.length === 0) return;

    const primaryYard = yardQuoteResults.yardas.find((y) => y.selected && (y.desglose || y.sinCarga))
      || yardQuoteResults.yardas.find((y) => y.desglose || y.sinCarga);
    if (!primaryYard) return;

    const payload = buildQuoteSavePayload(primaryYard, leadContact.nombre, leadContact.telefono);
    const vehKey = payload.vehiculos.map((v) => `${v.anio}-${v.marca}-${v.modelo}`).join(',');
    const fingerprint = [
      payload.cliente_telefono.replace(/\D/g, ''),
      payload.tipo_cotizacion,
      primaryYard.id,
      payload.destino_codigo,
      payload.destino_distrito || '',
      payload.contenedor_tamano || '',
      payload.cantidad_pallets || '',
      vehKey,
      payload.total_usd,
      payload.total_sin_carga_usd,
      payload.grua_usd
    ].join('|');

    if (autoSavedFingerprintsRef.current.has(fingerprint)) return;
    autoSavedFingerprintsRef.current.add(fingerprint);

    fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/cotizaciones`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then((r) => r.json())
      .then((json) => {
        if (json && json.success && json.data?.id) {
          setLastAutoSavedId(json.data.id);
        }
      })
      .catch((err) => {
        autoSavedFingerprintsRef.current.delete(fingerprint);
        console.warn('Error auto-guardando cotización:', err);
      });
  }, [containerStep, yardQuoteResults, leadContact]);

  const handleSaveQuoteSubmit = async (e) => {
    e.preventDefault();
    if (!selectedYardQuote) return;
    const nombre = saveQuoteName.trim();
    const telefono = saveQuotePhone.trim();
    if (!nombre || !telefono) {
      setSaveQuoteError('Ingresa tu nombre y número de teléfono.');
      return;
    }
    setSaveQuoteStatus('saving');
    setSaveQuoteError('');
    try {
      const liveGrua = parseFloat(gruaAYardaUsd);
      const gruaUsd = !isNaN(liveGrua) && liveGrua > 0
        ? Number(liveGrua.toFixed(2))
        : Number(selectedYardQuote.grua_usd || 0);
      const esVeh = Boolean(selectedYardQuote.esSoloVehiculos);
      const esPallet = !esVeh && (String(selectedYardQuote.tipo || containerSize || '').toLowerCase().includes('pallet'));
      const tipoCot = esVeh ? 'VEHICULO' : (esPallet ? 'PALLET' : 'CONTENEDOR');

      const payload = {
        cliente_nombre: nombre,
        cliente_telefono: telefono,
        tipo_cotizacion: tipoCot,
        origen_zip: zipCode || null,
        origen_ciudad: city || null,
        origen_estado: state || null,
        origen_completo: resolvedLocation || (city && state ? `${city}, ${state}` : (zipCode || null)),
        proveedor_nombre: selectedYardQuote.proveedor || null,
        yarda_nombre: selectedYardQuote.yarda || null,
        yarda_ubicacion: selectedYardQuote.ubicacion || null,
        distancia_millas: selectedYardQuote.distance_miles ?? null,
        duracion_estimada: selectedYardQuote.duration_formatted || null,
        destino_pais: selectedYardQuote.destinoPais || (esVeh ? (selectedDestCountry?.nombre || 'El Salvador') : 'El Salvador'),
        destino_codigo: esVeh ? (selectedDestCountry?.codigo || 'SV') : (containerDestCode || 'SV'),
        destino_departamento: !esVeh && containerDestCode === 'SV' ? (svDepartamento || null) : null,
        destino_distrito: !esVeh && containerDestCode === 'SV' ? (svDistrito || null) : null,
        destino_municipio: !esVeh && containerDestCode === 'SV' ? (svMunicipio || null) : null,
        distancia_aduana_km: !esVeh && containerDestCode === 'SV' && svAduanaRoute?.distance_km != null
          ? Number(svAduanaRoute.distance_km)
          : null,
        contenedor_tamano: esVeh ? null : (selectedYardQuote.tipo || containerSize || null),
        cantidad_pallets: esPallet ? palletCount : null,
        incluye_vehiculo: Boolean(esVeh || selectedYardQuote.conVehiculo || vehicles.length > 0),
        vehiculos: (vehicles || []).map((v) => ({
          marca: v.marca || '',
          modelo: v.modelo || '',
          anio: v.anio || '',
          tipoBase: v.tipoBase || 'Vehículo',
          largo: v.largo || null,
          alto: v.alto || null,
          defensa: Boolean(v.defensa),
          llevaMercaderia: Boolean(v.llevaMercaderia)
        })),
        total_usd: selectedYardQuote.precio_total_usd ?? (selectedYardQuote.sinCarga ? selectedYardQuote.sinCarga.total : null),
        total_sin_carga_usd: selectedYardQuote.sinCarga ? Number(selectedYardQuote.sinCarga.total) : null,
        total_con_carga_usd: selectedYardQuote.conCarga ? Number(selectedYardQuote.conCarga.total) : null,
        grua_usd: gruaUsd,
        margen_maritimo_pct: Number(cargosConfig.margen_flete_maritimo_pct ?? 0),
        detalle_costos: {
          secciones: selectedYardQuote.desglose || [],
          sinCarga: selectedYardQuote.sinCarga || null,
          conCarga: selectedYardQuote.conCarga || null
        }
      };

      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/cotizaciones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'No se pudo guardar la cotización.');
      }
      setSavedQuoteId(json.data?.id || null);
      setSaveQuoteStatus('saved');
    } catch (err) {
      setSaveQuoteStatus('error');
      setSaveQuoteError(err.message || 'Error de conexión al guardar la cotización.');
    }
  };

  // Helper compartido para alinear rubros en tabla comparativa (Sin carga vs Con carga)
  const buildComparativeSections = (sinSecciones = [], conSecciones = []) => {
    const sinMapBySec = Object.create(null);
    for (const s of sinSecciones) {
      const m = Object.create(null);
      for (const r of (s.rubros || [])) {
        m[r.concepto] = r.monto;
      }
      sinMapBySec[s.titulo] = { map: m, sub: (s.rubros || []).reduce((a, r) => a + r.monto, 0) };
    }
    return conSecciones
      .map((sec) => {
        const sinInfo = sinMapBySec[sec.titulo] || { map: Object.create(null), sub: 0 };
        const rubros = (sec.rubros || [])
          .map((r) => ({
            concepto: r.concepto,
            nota: r.nota,
            montoSin: Object.prototype.hasOwnProperty.call(sinInfo.map, r.concepto) ? sinInfo.map[r.concepto] : null,
            montoCon: r.monto
          }))
          .filter((r) => Math.abs(Number(r.montoSin || 0)) > 0.0001 || Math.abs(Number(r.montoCon || 0)) > 0.0001);
        const subSin = rubros.reduce((a, r) => a + Number(r.montoSin || 0), 0);
        const subCon = rubros.reduce((a, r) => a + Number(r.montoCon || 0), 0);
        return {
          titulo: sec.titulo,
          subSin,
          subCon,
          rubros
        };
      })
      .filter((sec) => sec.rubros.length > 0 && (Math.abs(sec.subSin) > 0.0001 || Math.abs(sec.subCon) > 0.0001));
  };

  // Genera una imagen PNG nítida (2x) del detalle de cotización y la copia al portapapeles para pegar en WhatsApp
  const handleCopyQuoteImage = async (quote) => {
    if (!quote || !quote.desglose) return;
    setCopyImageStatus('copying');
    try {
      const isComparative = Boolean(quote.esSoloVehiculos && quote.sinCarga && quote.conCarga);
      const W = isComparative ? 700 : 640;
      const PAD = 28;
      const INNER_W = W - PAD * 2;
      const FONT = 'Segoe UI, Inter, system-ui, -apple-system, sans-serif';

      // Helper para dividir texto largo en varias líneas
      const measureCanvas = document.createElement('canvas');
      const mCtx = measureCanvas.getContext('2d');
      const wrapLines = (text, maxW, font) => {
        mCtx.font = font;
        const words = String(text).split(' ');
        const lines = [];
        let line = '';
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (mCtx.measureText(test).width > maxW && line) {
            lines.push(line);
            line = w;
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);
        return lines;
      };

      const fmt = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

      // Cargar logo de San Salvador Logistics (opcional si existe)
      let logoImg = null;
      try {
        logoImg = await new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = '/logo-sansalvador-logistics.jpg';
        });
      } catch {
        logoImg = null;
      }

      // Calcular altura total dinámicamente
      let totalH = PAD;
      const logoH = logoImg ? 78 : 0;
      if (logoImg) totalH += logoH + 16;
      totalH += isComparative ? 94 : 68; // título + subtítulo + operado por + divisor (+ cabecera de columnas)

      const compSections = isComparative
        ? buildComparativeSections(quote.sinCarga.secciones, quote.conCarga.secciones)
        : null;

      const textColMaxW = isComparative ? INNER_W - 235 : INNER_W - 140;
      const sectionLayouts = (isComparative ? compSections : quote.desglose).map((sec) => {
        let secH = 44; // header de sección
        const rubroLayouts = sec.rubros.map((r) => {
          const conceptoLines = wrapLines(r.concepto, textColMaxW, `400 13.5px ${FONT}`);
          const notaLines = r.nota ? wrapLines(`* ${r.nota}`, textColMaxW, `italic 11.5px ${FONT}`) : [];
          const h = conceptoLines.length * 19 + (notaLines.length ? notaLines.length * 15 + 3 : 0) + 10;
          secH += h;
          return { ...r, conceptoLines, notaLines, h };
        });
        secH += 10;
        totalH += secH + 14;
        return { ...sec, rubroLayouts, secH };
      });

      const gruaUsd = Number(quote.grua_usd || 0);
      const hasGrua = isComparative && gruaUsd > 0;
      const totalBoxH = hasGrua ? 132 : 74;
      totalH += totalBoxH + PAD; // bloque TOTAL ESTIMADO + margen inferior
      const hasVehDisclaimer = Boolean(quote.esSoloVehiculos || quote.conVehiculo);
      const disclaimerItems = hasVehDisclaimer
        ? [
            '• No incluye grúa a la yarda (se cotiza por aparte).',
            '• Medidas estimadas (defensas o accesorios pueden variar el precio).',
            '• Contrato requiere título y 4 fotos (frente, ambos lados y atrás).'
          ]
        : ['• No incluye transporte ni grúa a la yarda (se cotiza por aparte).'];
      const disclaimerLines = disclaimerItems.flatMap((t) => wrapLines(t, INNER_W - 24, `400 11.5px ${FONT}`));
      const disclaimerBoxH = disclaimerLines.length * 16 + 20;
      totalH += disclaimerBoxH + 12;

      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = W * scale;
      canvas.height = totalH * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);

      const roundRect = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      };

      // Fondo general limpio
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, W, totalH);

      let y = PAD;

      // Logo superior
      if (logoImg) {
        const aspect = logoImg.width / logoImg.height;
        const drawH = logoH;
        const drawW = Math.min(INNER_W, drawH * aspect);
        const drawX = (W - drawW) / 2;
        ctx.save();
        roundRect(drawX, y, drawW, drawH, 10);
        ctx.clip();
        ctx.drawImage(logoImg, drawX, y, drawW, drawH);
        ctx.restore();
        y += logoH + 16;
      }

      // Encabezado
      ctx.fillStyle = '#0f172a';
      ctx.font = `800 20px ${FONT}`;
      ctx.fillText('Detalle de Cotización', PAD, y + 18);

      const tipoLabel = quote.esSoloVehiculos
        ? `${quote.cantidadVehiculos} Vehículo${quote.cantidadVehiculos === 1 ? '' : 's'} en Contenedor`
        : `${quote.tipo === 'pallet' ? 'Pallet' : (quote.tipo === '40_nor' ? "Contenedor 40' NOR" : `Contenedor ${quote.tipo} Pies`)}${quote.conVehiculo ? ' + Vehículo' : ''}`;
      ctx.fillStyle = '#475569';
      ctx.font = `600 13.5px ${FONT}`;
      ctx.fillText(`Salida desde ${quote.ubicacion}${quote.destinoPais ? ` → ${quote.destinoPais}` : ''} · ${tipoLabel}`, PAD, y + 38);

      // Proveedor oculto para el cliente final (solo se muestra yarda de salida)

      y += 66;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, y);
      ctx.lineTo(W - PAD, y);
      ctx.stroke();
      y += 14;

      const colConX = W - PAD - 16;
      const colSinX = W - PAD - 126;

      if (isComparative) {
        ctx.fillStyle = '#475569';
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText('CONCEPTO', PAD + 16, y + 12);
        ctx.textAlign = 'right';
        ctx.fillText('SIN CARGA', colSinX, y + 12);
        ctx.fillStyle = '#15803d';
        ctx.fillText('CON CARGA', colConX, y + 12);
        ctx.textAlign = 'left';
        y += 26;
      }

      // Secciones
      for (const sec of sectionLayouts) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        roundRect(PAD, y, INNER_W, sec.secH, 10);
        ctx.fill();
        ctx.stroke();

        // Header de sección
        ctx.fillStyle = '#2563eb';
        ctx.font = `800 12.5px ${FONT}`;
        ctx.fillText(sec.titulo.toUpperCase(), PAD + 16, y + 24);

        ctx.fillStyle = '#0f172a';
        ctx.font = `800 13.5px ${FONT}`;
        ctx.textAlign = 'right';
        if (isComparative) {
          ctx.fillText(fmt(sec.subSin), colSinX, y + 24);
          ctx.fillText(fmt(sec.subCon), colConX, y + 24);
        } else {
          const sub = sec.rubros.reduce((acc, r) => acc + r.monto, 0);
          ctx.fillText(fmt(sub), colConX, y + 24);
        }
        ctx.textAlign = 'left';

        ctx.strokeStyle = '#e2e8f0';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(PAD + 16, y + 34);
        ctx.lineTo(W - PAD - 16, y + 34);
        ctx.stroke();
        ctx.setLineDash([]);

        let ry = y + 52;
        for (const r of sec.rubroLayouts) {
          ctx.fillStyle = '#1e293b';
          ctx.font = `400 13.5px ${FONT}`;
          r.conceptoLines.forEach((ln, idx) => {
            ctx.fillText(ln, PAD + 16, ry + idx * 19);
          });

          ctx.textAlign = 'right';
          ctx.font = `400 13.5px ${FONT}`;
          if (isComparative) {
            ctx.fillStyle = r.montoSin !== null ? '#1e293b' : '#94a3b8';
            ctx.fillText(r.montoSin !== null ? fmt(r.montoSin) : '—', colSinX, ry);
            ctx.fillStyle = '#1e293b';
            ctx.fillText(fmt(r.montoCon), colConX, ry);
          } else {
            ctx.fillStyle = '#1e293b';
            ctx.fillText(fmt(r.monto), colConX, ry);
          }
          ctx.textAlign = 'left';

          let nextY = ry + r.conceptoLines.length * 19;
          if (r.notaLines.length > 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = `italic 11.5px ${FONT}`;
            r.notaLines.forEach((ln, idx) => {
              ctx.fillText(ln, PAD + 16, nextY + idx * 15);
            });
            nextY += r.notaLines.length * 15 + 3;
          }
          ry = nextY + 10;
        }

        y += sec.secH + 14;
      }

      // Divisor y TOTAL ESTIMADO
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD, y + 4);
      ctx.lineTo(W - PAD, y + 4);
      ctx.stroke();

      if (hasGrua) {
        const gruaConCargaUsd = gruaUsd + GRUA_RECARGO_CON_CARGA_USD;
        const distKm = quote.distance_miles != null ? Math.round(Number(quote.distance_miles) * 1.60934) : null;
        const origenTxt = quote.origenCliente || 'tu dirección';

        // Opción 1 (arriba, la más económica): Cliente entregando en yarda
        ctx.fillStyle = '#0f172a';
        ctx.font = `800 13.5px ${FONT}`;
        ctx.fillText('OPCIÓN 1 — CLIENTE ENTREGANDO EN YARDA', PAD, y + 30);
        ctx.fillStyle = '#64748b';
        ctx.font = `400 11px ${FONT}`;
        ctx.fillText(`Entregas tu vehículo en yarda (${quote.ubicacion})`, PAD, y + 46);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#64748b';
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText('SIN CARGA', colSinX, y + 22);
        ctx.fillStyle = '#15803d';
        ctx.fillText('CON CARGA', colConX, y + 22);

        ctx.fillStyle = '#0f172a';
        ctx.font = `900 17px ${FONT}`;
        ctx.fillText(fmt(quote.sinCarga.total), colSinX, y + 44);
        ctx.fillStyle = '#16a34a';
        ctx.fillText(fmt(quote.conCarga.total), colConX, y + 44);
        ctx.textAlign = 'left';

        // Separador suave
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(PAD, y + 60);
        ctx.lineTo(W - PAD, y + 60);
        ctx.stroke();
        ctx.setLineDash([]);

        // Opción 2 (abajo): Servicio completo recogiendo en casa
        ctx.fillStyle = '#0f172a';
        ctx.font = `800 13.5px ${FONT}`;
        ctx.fillText('OPCIÓN 2 — SERVICIO COMPLETO', PAD, y + 82);
        ctx.fillStyle = '#64748b';
        ctx.font = `400 11px ${FONT}`;
        ctx.fillText(`Recogemos tu vehículo en tu casa (${origenTxt})`, PAD, y + 98);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#0f172a';
        ctx.font = `800 16px ${FONT}`;
        ctx.fillText(fmt(quote.sinCarga.total + gruaUsd), colSinX, y + 88);
        ctx.fillStyle = '#15803d';
        ctx.fillText(fmt(quote.conCarga.total + gruaConCargaUsd), colConX, y + 88);
        ctx.textAlign = 'left';

        if (distKm !== null) {
          ctx.fillStyle = '#1d4ed8';
          ctx.font = `600 11.5px ${FONT}`;
          ctx.fillText(
            `Distancia hasta yarda (${quote.ubicacion}): ${distKm.toLocaleString('en-US')} km${quote.duration_formatted ? ` · ${quote.duration_formatted}` : ''}`,
            PAD,
            y + 118
          );
        }
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.font = `800 16px ${FONT}`;
        ctx.fillText('TOTAL ESTIMADO', PAD, y + 34);

        ctx.fillStyle = '#64748b';
        ctx.font = `400 12px ${FONT}`;
        ctx.fillText('Todos los cargos incluidos (USD)', PAD, y + 52);

        ctx.textAlign = 'right';
        if (isComparative) {
          ctx.fillStyle = '#64748b';
          ctx.font = `700 11px ${FONT}`;
          ctx.fillText('SIN CARGA', colSinX, y + 24);
          ctx.fillStyle = '#15803d';
          ctx.fillText('CON CARGA', colConX, y + 24);

          ctx.fillStyle = '#0f172a';
          ctx.font = `900 19px ${FONT}`;
          ctx.fillText(fmt(quote.sinCarga.total), colSinX, y + 48);
          ctx.fillStyle = '#16a34a';
          ctx.fillText(fmt(quote.conCarga.total), colConX, y + 48);
        } else {
          ctx.fillStyle = '#16a34a';
          ctx.font = `900 26px ${FONT}`;
          ctx.fillText(fmt(quote.precio_total_usd), W - PAD, y + 44);
        }
        ctx.textAlign = 'left';
      }

      if (disclaimerLines.length > 0) {
        const dy = y + totalBoxH - 4;
        ctx.fillStyle = '#fffbeb';
        ctx.strokeStyle = '#fcd34d';
        ctx.lineWidth = 1;
        roundRect(PAD, dy, INNER_W, disclaimerBoxH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#92400e';
        ctx.font = `400 11.5px ${FONT}`;
        disclaimerLines.forEach((ln, idx) => {
          ctx.fillText(ln, PAD + 12, dy + 20 + idx * 16);
        });
      }

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('No se pudo generar la imagen');

      // Intentar copiar al portapapeles (listo para Ctrl+V en WhatsApp)
      if (navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
          setCopyImageStatus('copied');
          setTimeout(() => setCopyImageStatus('idle'), 3000);
          return;
        } catch (clipErr) {
          console.warn('Clipboard image write failed, falling back to download:', clipErr);
        }
      }

      // Fallback: descargar PNG automáticamente
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cotizacion-${(quote.yarda || 'contenedor').toLowerCase().replace(/\s+/g, '-')}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setCopyImageStatus('downloaded');
      setTimeout(() => setCopyImageStatus('idle'), 3000);
    } catch (err) {
      console.error('Error copiando imagen de cotización:', err);
      setCopyImageStatus('idle');
    }
  };

  // Genera una imagen PNG comercial (2x) estilo flyer "Importa tu Vehículo desde USA" para WhatsApp
  const handleCopyCommercialImage = async (quote) => {
    if (!quote || !quote.sinCarga || !quote.conCarga) return;
    setCopyImageStatus('copying');
    try {
      const W = 760;
      const H = 945;
      const PAD = 34;
      const FONT = 'Segoe UI, Inter, system-ui, -apple-system, sans-serif';
      const fmt = (n) => `${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

      const precioFrio = Number(quote.sinCarga.total);
      const menajeExtra = Number((Number(quote.conCarga.total) - precioFrio).toFixed(2));
      const gruaUsd = Number(quote.grua_usd || 0);
      const esSV = !quote.destinoPais || String(quote.destinoPais).toLowerCase().includes('salvador');
      const vehiculosTexto = (Array.isArray(vehicles) && vehicles.length > 0)
        ? vehicles
            .map((v) => [v.anio, v.marca, v.modelo].filter(Boolean).join(' ') || v.tipoBase || 'Vehículo')
            .join(', ')
        : 'Vehículo';
      const origenClienteTxt = (quote.origenCliente || resolvedLocation || (city && state ? `${city}, ${state}` : (zipCode || ''))).trim();
      const yardaTxt = quote.yarda && quote.ubicacion && !String(quote.ubicacion).toLowerCase().includes(String(quote.yarda).toLowerCase())
        ? `${quote.yarda} (${quote.ubicacion})`
        : (quote.ubicacion || quote.yarda || 'USA');
      const destinoPlacasTxt = esSV
        ? 'El Salvador entregando placas'
        : `puesto en aduana en ${quote.destinoPais || 'Guatemala'}`;
      const rutaSalidaTexto = gruaUsd > 0 && origenClienteTxt
        ? `Desde ${origenClienteTxt} hasta ${destinoPlacasTxt}`
        : `Desde yarda ${yardaTxt} hasta ${destinoPlacasTxt}`;
      const fechaVigencia = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('es-SV', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });

      let logoImg = null;
      try {
        logoImg = await new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = '/logo-sansalvador-logistics.jpg';
        });
      } catch {
        logoImg = null;
      }

      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = W * scale;
      canvas.height = H * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);

      const roundRect = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      };

      // Fondo blanco limpio
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      // 1) Cabecera: Logo | Importa tu Vehículo desde USA
      if (logoImg) {
        const drawH = 68;
        const drawW = Math.min(310, drawH * (logoImg.width / logoImg.height));
        ctx.save();
        roundRect(PAD, 24, drawW, drawH, 8);
        ctx.clip();
        ctx.drawImage(logoImg, PAD, 24, drawW, drawH);
        ctx.restore();
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(395, 24);
      ctx.lineTo(395, 92);
      ctx.stroke();

      ctx.fillStyle = '#0a1931';
      ctx.font = `800 28px ${FONT}`;
      ctx.fillText('Importa tu Vehículo', 416, 54);
      ctx.fillText('desde USA', 416, 86);

      // 2) Dos precios grandes lado a lado: SIN MENAJE y CON MENAJE
      const precioConMenaje = Number(quote.conCarga.total);
      const cardGap = 16;
      const cardW = (W - PAD * 2 - cardGap) / 2;
      const cardY = 108;
      const cardH = 98;
      const leftX = PAD;
      const rightX = PAD + cardW + cardGap;

      // Tarjeta izquierda: SIN MENAJE
      ctx.fillStyle = '#f8fafc';
      roundRect(leftX, cardY, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      roundRect(leftX, cardY, cardW, cardH, 14);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#475569';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText('SIN MENAJE (SOLO VEHÍCULO)', leftX + cardW / 2, cardY + 23);
      ctx.fillStyle = '#0a1931';
      ctx.font = `900 44px ${FONT}`;
      ctx.fillText(fmt(precioFrio), leftX + cardW / 2, cardY + 72);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftX + cardW / 2 - 70, cardY + 84);
      ctx.lineTo(leftX + cardW / 2 + 70, cardY + 84);
      ctx.stroke();

      // Tarjeta derecha: CON MENAJE
      ctx.fillStyle = '#f0fdf4';
      roundRect(rightX, cardY, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.5;
      roundRect(rightX, cardY, cardW, cardH, 14);
      ctx.stroke();

      ctx.fillStyle = '#15803d';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText('CON MENAJE (CARGA ADENTRO)', rightX + cardW / 2, cardY + 23);
      ctx.fillStyle = '#15803d';
      ctx.font = `900 44px ${FONT}`;
      ctx.fillText(fmt(precioConMenaje), rightX + cardW / 2, cardY + 72);
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rightX + cardW / 2 - 70, cardY + 84);
      ctx.lineTo(rightX + cardW / 2 + 70, cardY + 84);
      ctx.stroke();

      // 3) Subtítulo + pill verde Exoneración de impuestos
      ctx.fillStyle = '#1e293b';
      ctx.font = `600 19px ${FONT}`;
      ctx.fillText(
        esSV
          ? 'Gestión completa bajo la Ley de Hermanos Lejanos (HL)'
          : `Vehículo puesto en aduana en ${quote.destinoPais || 'Guatemala'}`,
        W / 2,
        232
      );

      if (esSV) {
        const pillW = 340;
        const pillH = 38;
        const pillX = (W - pillW) / 2;
        const pillY = 248;
        ctx.fillStyle = '#dcfce7';
        roundRect(pillX, pillY, pillW, pillH, 19);
        ctx.fill();

        // Check verde circular
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(pillX + 26, pillY + 19, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pillX + 20, pillY + 19);
        ctx.lineTo(pillX + 24.5, pillY + 23.5);
        ctx.lineTo(pillX + 32, pillY + 14.5);
        ctx.stroke();

        ctx.fillStyle = '#14532d';
        ctx.font = `800 20px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText('Exoneración de impuestos', pillX + 48, pillY + 26);
      }

      // 3.5) Banda informativa: Cliente, Vehículo, Yarda de salida y Operador
      const clienteNombreTxt = (leadContact?.nombre || saveQuoteName || '').trim();
      const operadorTxt = quote.proveedor || 'PORT TO PORT';
      const infoY = esSV ? 298 : 254;
      const infoH = clienteNombreTxt ? 96 : 76;
      ctx.fillStyle = '#f8fafc';
      roundRect(PAD, infoY, W - PAD * 2, infoH, 12);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      roundRect(PAD, infoY, W - PAD * 2, infoH, 12);
      ctx.stroke();

      ctx.textAlign = 'center';
      let lineY = infoY + 21;
      if (clienteNombreTxt) {
        ctx.fillStyle = '#1d4ed8';
        ctx.font = `800 15px ${FONT}`;
        ctx.fillText(`👤 Cliente: ${clienteNombreTxt}`, W / 2, lineY, W - PAD * 2 - 24);
        lineY += 21;
      }
      ctx.fillStyle = '#0a1931';
      ctx.font = `800 16px ${FONT}`;
      ctx.fillText(`🚗 Vehículo: ${vehiculosTexto}`, W / 2, lineY, W - PAD * 2 - 24);
      lineY += 21;
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(`🏢 Sale desde yarda: ${yardaTxt}`, W / 2, lineY, W - PAD * 2 - 24);
      lineY += 20;
      ctx.fillStyle = '#334155';
      ctx.font = `600 13.5px ${FONT}`;
      ctx.fillText(`📍 ${rutaSalidaTexto}`, W / 2, lineY, W - PAD * 2 - 24);

      // 4) Filas de beneficios (El Salvador con aduana/placas vs Guatemala solo hasta aduana)
      const beneficios = esSV
        ? [
            { icon: '🚢', titulo: 'Incluye flete y contenedor', desc: `Desde el puerto en USA (${quote.ubicacion}) hasta El Salvador.` },
            {
              icon: '🚚',
              titulo: gruaUsd > 0
                ? 'Desde tu puerta en USA hasta El Salvador'
                : `Desde yarda (${quote.ubicacion}) hasta El Salvador`,
              desc: 'Coordinamos todo el proceso logístico.'
            },
            { icon: '💵', titulo: 'Sin gastos ocultos', desc: 'No se te va a cobrar más.', highlight: true },
            { icon: '📄', titulo: 'Trámites completos', desc: 'Gestión, aduana, gases, experticia y más.' },
            { icon: '🪪', titulo: 'Hasta la entrega de tus placas', desc: 'Placas y tarjeta de circulación a tu nombre.' }
          ]
        : [
            { icon: '🚢', titulo: 'Incluye flete y contenedor', desc: `Desde el puerto en USA (${quote.ubicacion}) puesto en aduana en ${quote.destinoPais || 'Guatemala'}.` },
            {
              icon: '🚚',
              titulo: gruaUsd > 0
                ? `Desde tu puerta en USA puesto en aduana`
                : `Desde yarda (${quote.ubicacion}) puesto en aduana`,
              desc: `Coordinamos todo el traslado marítimo hasta aduana en ${quote.destinoPais || 'Guatemala'}.`
            },
            { icon: '💵', titulo: 'Sin gastos ocultos', desc: 'Flete marítimo, BL y coordinación incluidos.', highlight: true },
            { icon: '📋', titulo: 'Puesto en aduana — trámite aparte', desc: 'El trámite aduanal se realiza por aparte (no incluye aduana ni placas).' },
            { icon: '⚖️', titulo: 'Impuestos según ley de Guatemala', desc: 'Los impuestos dependen del vehículo y las leyes vigentes de Guatemala.' }
          ];

      let by = infoY + infoH + 16;
      ctx.textAlign = 'left';
      for (let i = 0; i < beneficios.length; i++) {
        const b = beneficios[i];
        ctx.font = `36px ${FONT}`;
        ctx.fillText(b.icon, 92, by + 34);

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(165, by + 2);
        ctx.lineTo(165, by + 48);
        ctx.stroke();

        if (b.highlight) {
          ctx.fillStyle = '#dbeafe';
          roundRect(184, by - 2, 232, 30, 12);
          ctx.fill();
        }
        ctx.fillStyle = '#0a1931';
        ctx.font = `800 21px ${FONT}`;
        ctx.fillText(b.titulo, 194, by + 21);

        ctx.fillStyle = '#475569';
        ctx.font = `500 16px ${FONT}`;
        ctx.fillText(b.desc, 194, by + 44);

        if (i < beneficios.length - 1) {
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(PAD, by + 58);
          ctx.lineTo(W - PAD, by + 58);
          ctx.stroke();
        }
        by += 70;
      }

      // 5) Caja inferior: Opciones adicionales
      const boxY = by + 10;
      const boxH = 104;
      ctx.fillStyle = '#f1f5f9';
      roundRect(PAD, boxY, W - PAD * 2, boxH, 18);
      ctx.fill();

      // Col 1: Opciones adicionales
      ctx.fillStyle = '#0a1931';
      ctx.font = `800 17px ${FONT}`;
      ctx.fillText('Opciones adicionales', PAD + 26, boxY + 46);
      ctx.fillStyle = '#475569';
      ctx.font = `500 14.5px ${FONT}`;
      ctx.fillText('(según su necesidad)', PAD + 26, boxY + 68);

      // Divisor vertical
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(310, boxY + 20);
      ctx.lineTo(310, boxY + boxH - 20);
      ctx.stroke();

      // Col 2: Recolección a domicilio en USA
      ctx.font = `26px ${FONT}`;
      ctx.fillText('🛻', 338, boxY + 58);
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 15.5px ${FONT}`;
      ctx.fillText('Recolección a domicilio en USA', 380, boxY + 42);
      ctx.fillStyle = '#2563eb';
      ctx.font = `900 22px ${FONT}`;
      ctx.fillText(gruaUsd > 0 ? `Desde + ${fmt(gruaUsd)}` : 'Por cotizar', 380, boxY + 74);

      // 6) Pie de vigencia de 30 días
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText(`📅 Cotización válida por 30 días (vigencia hasta el ${fechaVigencia})`, W / 2, boxY + boxH + 28);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('No se pudo generar la imagen comercial');

      if (navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
          setCopyImageStatus('copied');
          setTimeout(() => setCopyImageStatus('idle'), 3000);
          return;
        } catch (clipErr) {
          console.warn('Clipboard write falló, descargando imagen:', clipErr);
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cotizacion-comercial-${(quote.yarda || 'vehiculo').toLowerCase().replace(/\s+/g, '-')}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setCopyImageStatus('downloaded');
      setTimeout(() => setCopyImageStatus('idle'), 3000);
    } catch (err) {
      console.error('Error copiando imagen comercial:', err);
      setCopyImageStatus('idle');
    }
  };

  // Genera una imagen PNG comercial (2x) estilo flyer para Contenedores / Pallets (WhatsApp)
  const handleCopyContainerCommercialImage = async (quote) => {
    if (!quote || quote.precio_total_usd == null) return;
    setCopyImageStatus('copying');
    try {
      const W = 760;
      const PAD = 34;
      const FONT = 'Segoe UI, Inter, system-ui, -apple-system, sans-serif';
      const fmt = (n) => `${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

      const precioTotal = Number(quote.precio_total_usd);
      const esSV = !quote.destinoPais || String(quote.destinoPais).toLowerCase().includes('salvador');
      const tipoCont = quote.tipo || 'Contenedor';
      const esPallet = String(tipoCont).toLowerCase().includes('pallet');
      const conVehiculo = Boolean(quote.conVehiculo);
      const vehiculosTexto = (conVehiculo && Array.isArray(vehicles) && vehicles.length > 0)
        ? vehicles
            .map((v) => [v.anio, v.marca, v.modelo].filter(Boolean).join(' ') || v.tipoBase || 'Vehículo')
            .join(', ')
        : '';
      const yardaTxt = quote.yarda && quote.ubicacion && !String(quote.ubicacion).toLowerCase().includes(String(quote.yarda).toLowerCase())
        ? `${quote.yarda} (${quote.ubicacion})`
        : (quote.ubicacion || quote.yarda || 'USA');
      const destSvTxt = esSV && svDistrito
        ? `${svDistrito}, ${svDepartamento} (El Salvador)`
        : (quote.destinoPais || 'El Salvador');
      const fechaVigencia = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('es-SV', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });

      const beneficios = esSV
        ? [
            { icon: '🚢', titulo: 'Incluye flete marítimo y contenedor', desc: `Desde la yarda en USA (${quote.ubicacion}) hasta El Salvador.` },
            { icon: '🚚', titulo: 'Entrega en tu destino en El Salvador', desc: svDistrito ? `Incluye flete desde Aduana San Bartolo hasta ${svDistrito}, ${svDepartamento}.` : 'Coordinamos todo el proceso logístico.' },
            { icon: '💵', titulo: 'Sin gastos ocultos', desc: 'No se te va a cobrar más.', highlight: true },
            { icon: '📄', titulo: 'Trámites completos en aduana', desc: 'Gestión, póliza, declaración, conteo y descarga.' },
            conVehiculo
              ? { icon: '🪪', titulo: 'Hasta la entrega de tus placas', desc: 'Placas y tarjeta de circulación a tu nombre.' }
              : { icon: '🏠', titulo: 'Menaje de casa sin impuestos', desc: 'Envía tus cosas del hogar bajo la Ley de Hermanos Lejanos.' }
          ]
        : [
            { icon: '🚢', titulo: 'Incluye flete marítimo y contenedor', desc: `Desde la yarda en USA (${quote.ubicacion}) hasta ${quote.destinoPais}.` },
            { icon: '📋', titulo: 'Gestión y coordinación logística', desc: 'Acompañamiento completo hasta puerto de destino.' },
            { icon: '💵', titulo: 'Tarifa transparente', desc: 'Flete marítimo, cargo de BL y nuestros servicios incluidos.', highlight: true },
            { icon: '📦', titulo: esPallet ? 'Envío consolidado por pallet' : 'Contenedor exclusivo', desc: `${tipoCont} directo desde USA hacia ${quote.destinoPais}.` }
          ];

      const clienteNombreCont = (leadContact?.nombre || saveQuoteName || '').trim();
      const operadorCont = quote.proveedor || 'PORT TO PORT';
      const infoY = esSV ? 298 : 254;
      const infoH = clienteNombreCont ? 96 : 76;
      const byStart = infoY + infoH + 16;
      const boxY = byStart + beneficios.length * 70 + 8;
      const boxH = 88;
      const H = boxY + boxH + 48;

      let logoImg = null;
      try {
        logoImg = await new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = '/logo-sansalvador-logistics.jpg';
        });
      } catch {
        logoImg = null;
      }

      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = W * scale;
      canvas.height = H * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);

      const roundRect = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      };

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      // 1) Cabecera
      if (logoImg) {
        const drawH = 68;
        const drawW = Math.min(310, drawH * (logoImg.width / logoImg.height));
        ctx.save();
        roundRect(PAD, 24, drawW, drawH, 8);
        ctx.clip();
        ctx.drawImage(logoImg, PAD, 24, drawW, drawH);
        ctx.restore();
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(395, 24);
      ctx.lineTo(395, 92);
      ctx.stroke();

      ctx.fillStyle = '#0a1931';
      ctx.font = `800 28px ${FONT}`;
      ctx.fillText(esPallet ? 'Envía tu Carga' : 'Envía tu Contenedor', 416, 54);
      ctx.fillText(conVehiculo ? '+ Vehículo desde USA' : 'desde USA', 416, 86);

      // 2) Precio gigante + trazo rojo curvo
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0a1931';
      ctx.font = `900 84px ${FONT}`;
      ctx.fillText(fmt(precioTotal), W / 2, 184);

      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(W / 2 - 80, 200);
      ctx.quadraticCurveTo(W / 2 + 30, 186, W / 2 + 130, 198);
      ctx.stroke();

      // 3) Subtítulo + pill verde
      ctx.fillStyle = '#1e293b';
      ctx.font = `600 19px ${FONT}`;
      ctx.fillText(
        esSV
          ? 'Gestión completa bajo la Ley de Hermanos Lejanos (HL)'
          : `Envío de ${tipoCont} hacia ${quote.destinoPais}`,
        W / 2,
        232
      );

      if (esSV) {
        const pillW = 340;
        const pillH = 38;
        const pillX = (W - pillW) / 2;
        const pillY = 248;
        ctx.fillStyle = '#dcfce7';
        roundRect(pillX, pillY, pillW, pillH, 19);
        ctx.fill();

        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(pillX + 26, pillY + 19, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pillX + 20, pillY + 19);
        ctx.lineTo(pillX + 24.5, pillY + 23.5);
        ctx.lineTo(pillX + 32, pillY + 14.5);
        ctx.stroke();

        ctx.fillStyle = '#14532d';
        ctx.font = `800 20px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText('Exoneración de impuestos', pillX + 48, pillY + 26);
      }

      // 3.5) Banda informativa: Contenedor (+ Vehículo) y Ruta
      ctx.fillStyle = '#f8fafc';
      roundRect(PAD, infoY, W - PAD * 2, infoH, 12);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      roundRect(PAD, infoY, W - PAD * 2, infoH, 12);
      ctx.stroke();

      ctx.textAlign = 'center';
      let lineYCont = infoY + 21;
      if (clienteNombreCont) {
        ctx.fillStyle = '#1d4ed8';
        ctx.font = `800 15px ${FONT}`;
        ctx.fillText(`👤 Cliente: ${clienteNombreCont}`, W / 2, lineYCont, W - PAD * 2 - 24);
        lineYCont += 21;
      }
      ctx.fillStyle = '#0a1931';
      ctx.font = `800 16px ${FONT}`;
      const tituloCarga = vehiculosTexto ? `📦 ${tipoCont}  +  🚗 ${vehiculosTexto}` : `📦 ${tipoCont}`;
      ctx.fillText(tituloCarga, W / 2, lineYCont, W - PAD * 2 - 24);
      lineYCont += 21;
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(`🏢 Sale desde yarda: ${yardaTxt}`, W / 2, lineYCont, W - PAD * 2 - 24);
      lineYCont += 20;
      ctx.fillStyle = '#334155';
      ctx.font = `600 13.5px ${FONT}`;
      ctx.fillText(`📍 Destino: ${destSvTxt}`, W / 2, lineYCont, W - PAD * 2 - 24);

      // 4) Lista de beneficios
      let by = byStart;
      ctx.textAlign = 'left';
      for (let i = 0; i < beneficios.length; i++) {
        const b = beneficios[i];
        ctx.font = `36px ${FONT}`;
        ctx.fillText(b.icon, 92, by + 34);

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(165, by + 2);
        ctx.lineTo(165, by + 48);
        ctx.stroke();

        if (b.highlight) {
          ctx.fillStyle = '#dbeafe';
          roundRect(184, by - 2, 232, 30, 12);
          ctx.fill();
        }
        ctx.fillStyle = '#0a1931';
        ctx.font = `800 21px ${FONT}`;
        ctx.fillText(b.titulo, 194, by + 21);

        ctx.fillStyle = '#475569';
        ctx.font = `500 15.5px ${FONT}`;
        ctx.fillText(b.desc, 194, by + 44, W - 220);

        if (i < beneficios.length - 1) {
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(PAD, by + 58);
          ctx.lineTo(W - PAD, by + 58);
          ctx.stroke();
        }
        by += 70;
      }

      // 5) Caja inferior: Opciones adicionales
      ctx.fillStyle = '#f1f5f9';
      roundRect(PAD, boxY, W - PAD * 2, boxH, 18);
      ctx.fill();

      ctx.fillStyle = '#0a1931';
      ctx.font = `800 17px ${FONT}`;
      ctx.fillText('Opciones adicionales', PAD + 26, boxY + 40);
      ctx.fillStyle = '#475569';
      ctx.font = `500 14.5px ${FONT}`;
      ctx.fillText('(según su necesidad)', PAD + 26, boxY + 62);

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(310, boxY + 18);
      ctx.lineTo(310, boxY + boxH - 18);
      ctx.stroke();

      ctx.font = `26px ${FONT}`;
      ctx.fillText('🚚', 336, boxY + 52);
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText('Recolección / carga a domicilio en USA', 378, boxY + 38);
      ctx.fillStyle = '#2563eb';
      ctx.font = `900 20px ${FONT}`;
      ctx.fillText('Por cotizar', 378, boxY + 66);

      // 6) Pie de vigencia de 30 días
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText(`📅 Cotización válida por 30 días (vigencia hasta el ${fechaVigencia})`, W / 2, boxY + boxH + 28);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('No se pudo generar la imagen comercial del contenedor');

      if (navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
          setCopyImageStatus('copied');
          setTimeout(() => setCopyImageStatus('idle'), 3000);
          return;
        } catch (clipErr) {
          console.warn('Clipboard write falló, descargando imagen:', clipErr);
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cotizacion-comercial-contenedor-${(quote.yarda || 'envio').toLowerCase().replace(/\s+/g, '-')}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setCopyImageStatus('downloaded');
      setTimeout(() => setCopyImageStatus('idle'), 3000);
    } catch (err) {
      console.error('Error copiando imagen comercial de contenedor:', err);
      setCopyImageStatus('idle');
    }
  };


  useEffect(() => {
    if (!selectedYardQuote) return;
    const onKey = (e) => { if (e.key === 'Escape') setSelectedYardQuote(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedYardQuote]);
  const [cargosConfig, setCargosConfig] = useState({
    aduana_menaje: 18,
    aduana_vehiculo: 18,
    aduana_descarga: 70,
    aduana_descarga_vehiculo_contenedor: 100,
    ayudante_descarga_sv_usd: 25,
    aduana_tramite_vehiculo: 60,
    aduana_tramite_menaje: 55,
    aduana_conteo_menaje: 20,
    aduana_multa_mala_declaracion: 50,
    aduana_gestion_mercaderia_vehiculo: 60,
    placas_emision_gases: 20,
    placas_experticia_estandar: 20,
    placas_experticia_grande: 25,
    placas_costo: 88.02,
    servicio_solo_contenedor: 450,
    servicio_contenedor_10: 300,
    servicio_contenedor_20: 375,
    servicio_contenedor_40: 450,
    servicio_pallet_unidad: 75,
    servicio_pallet_minimo: 150,
    ganancia_vehiculo_pct: 25,
    iva_servicios_pct: 13,
    servicio_solo_vehiculo: 650,
    servicio_dos_vehiculos: 850,
    servicio_menaje_y_vehiculo: 750,
    margen_flete_maritimo_pct: 0
  });

  // === POPUP DE ZOOM DEL VISUALIZADOR ===
  const [isVisualizerZoomed, setIsVisualizerZoomed] = useState(false);
  useEffect(() => {
    if (!isVisualizerZoomed) return;
    const onKey = (e) => { if (e.key === 'Escape') setIsVisualizerZoomed(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isVisualizerZoomed]);

  // Cargar países destino habilitados para vehículos desde PostgreSQL
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/paises-destino`)
      .then((r) => r.json())
      .then((json) => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          setDestinationCountries(json.data);
        }
      })
      .catch((err) => console.error('Error cargando países destino:', err));
  }, []);

  useEffect(() => {
    // Fetch initial static data from backend
    Promise.all([
      fetch(`${API_BASE_URL}/api/v1/catalogs/vehicles/makes`).then(r => r.json()),
      fetch(`${API_BASE_URL}/api/v1/catalogs/vehicles/fallback-dimensions`).then(r => r.json())
    ])
      .then(([makes, dimensions]) => {
        if (Array.isArray(makes)) {
          // Quitar marcas repetidas (sin distinguir mayúsculas/espacios) y ordenar alfabéticamente
          const seen = new Set();
          const uniqueMakes = makes
            .filter(m => m && typeof m.name === 'string' && m.name.trim())
            .filter(m => {
              const key = m.name.trim().toLowerCase();
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            })
            .map(m => ({ ...m, name: m.name.trim() }))
            .sort((a, b) => a.name.localeCompare(b.name, 'es'));
          setVehicleMakes(uniqueMakes);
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
  const zipSeqRef = useRef(0);
  const portsSeqRef = useRef(0);
  const rawYardsRef = useRef([]);
  const [landRoute, setLandRoute] = useState(null);
  const [loadingLandRoute, setLoadingLandRoute] = useState(false);
  const [originCoords, setOriginCoords] = useState(null);

  // === ESTADO DE VEHÍCULOS ===
  const [vehicles, setVehicles] = useState([]);
  const [gruaAYardaUsd, setGruaAYardaUsd] = useState('');
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [backupVehicle, setBackupVehicle] = useState(null);

  // Regla de Negocio: Si se agrega un vehículo a contenedores, se calcula automáticamente 40 pies
  const hasVehicle = vehicles.length > 0 && vehicles.some(v => v.tipoBase === 'Vehículo' || v.tipoBase === 'Camión');

  // Filtrar yardas: muestra siempre la más cercana y todas las demás dentro de +30% o +50 millas (misma área metropolitana, ej. Gardena y Pomona en CA).
  const filtrarYardasViables = (lista, destOverride = null) => {
    const activeVehDest = destOverride || selectedDestCountry?.codigo || null;
    // Filtrar primero por yardas que realmente tengan tarifas habilitadas para el modo y destino activo
    const elegibles = (lista || []).filter((y) => {
      if (isVehicleMode) {
        const porPais = y.tarifas_vehiculos_por_pais || {};
        if (activeVehDest && porPais[activeVehDest]) {
          return Object.values(porPais[activeVehDest] || {}).some((t) => t && t.habilitado !== false && t.precio_usd !== null && t.precio_usd !== undefined);
        }
        if (activeVehDest) return false;
        return Object.values(porPais).some((map) =>
          Object.values(map || {}).some((t) => t && t.habilitado !== false && t.precio_usd !== null && t.precio_usd !== undefined)
        );
      }
      const porDest = y.tarifas_por_destino || (y.tarifas ? { SV: y.tarifas } : {});
      const hasCont = Object.values(porDest).some((map) =>
        Object.values(map || {}).some((t) => t && t.habilitado !== false && t.precio_usd !== null && t.precio_usd !== undefined)
      );
      const palletsDest = y.tarifas_pallets_por_destino || {};
      const hasPallet = Object.values(palletsDest).some((arr) =>
        Array.isArray(arr) && arr.some((r) => r && r.habilitado !== false && r.precio_usd !== null && r.precio_usd !== undefined)
      );
      return hasCont || hasPallet;
    });
    const base = elegibles.length > 0 ? elegibles : (lista || []);
    const sorted = [...base].sort((a, b) => (a.distance_miles ?? 99999) - (b.distance_miles ?? 99999));
    if (sorted.length === 0) return [];
    const dMin = sorted[0].distance_miles;
    if (dMin === null || dMin === undefined) return [sorted[0]];
    const maxDist = Math.max(dMin * 1.30, dMin + 50);
    return sorted.filter((y, idx) =>
      idx === 0 || (y.distance_miles !== null && y.distance_miles !== undefined && y.distance_miles <= maxDist)
    );
  };

  // Si el cliente cambia de destino (ej. SV <-> GT) después de haber ingresado un ZIP, re-filtrar yardas viables al instante
  useEffect(() => {
    if (!isVehicleMode || !rawYardsRef.current || rawYardsRef.current.length === 0) return;
    const destCod = selectedDestCountry?.codigo || null;
    if (!destCod) return;
    const viables = filtrarYardasViables(rawYardsRef.current, destCod);
    const updated = viables.map((y, idx) => {
      const estMiles = y.distance_miles ? Number((Number(y.distance_miles) * 1.18).toFixed(1)) : y.distance_miles;
      const totalMin = estMiles ? Math.max(10, Math.round((estMiles / 55) * 60)) : null;
      const h = totalMin ? Math.floor(totalMin / 60) : 0;
      const m = totalMin ? totalMin % 60 : 0;
      return {
        ...y,
        isYard: true,
        unlocode: `YRD_${y.id}`,
        name: `${y.nombre}${y.codigo_estado ? `, ${y.codigo_estado}` : ''}`,
        distance_miles: estMiles,
        duration_minutes: totalMin,
        duration_formatted: totalMin ? (h > 0 ? `${h} h ${m} min` : `${m} min`) : '—',
        geometry: null,
        selected: idx === 0
      };
    });
    setClosestPorts(updated);
    if (onClosestPortsFound) onClosestPortsFound(updated);
  }, [isVehicleMode, selectedDestCountry?.codigo]);

  // Experticia ($20 estándar o $25 según tamaño/marca grande o de lujo)
  const calcularExperticiaVehiculo = (v, cfg) => {
    const largo = parseFloat(v?.largo) || 0;
    const alto = parseFloat(v?.alto) || 0;
    const marca = (v?.marca || '').toLowerCase();
    const marcasEspeciales = ['bmw', 'mercedes', 'audi', 'lexus', 'porsche', 'land rover', 'cadillac', 'lincoln', 'infiniti', 'acura', 'volvo', 'jaguar', 'ram', 'gmc'];
    const esGrandeOMarca = v?.tipoBase === 'Camión' || alto > 1.80 || largo > 5.2 || marcasEspeciales.some(m => marca.includes(m));
    return esGrandeOMarca ? (cfg.placas_experticia_grande ?? 25) : (cfg.placas_experticia_estandar ?? 20);
  };

  // Desglose completo + Precio total TODO INCLUIDO (Flete + BL + Descarga + Aduana + Placas si aplica + Nuestros Servicios)
  const calcularDesgloseYarda = (yarda, tipoActivo, cfgOverride = null) => {
    if (!yarda || !tipoActivo) return null;
    const cfg = cfgOverride || cargosConfig;
    const destCod = containerDestCode || 'SV';
    const bl = tipoActivo === 'pallet'
      ? Number(yarda.cargo_bl_usd ?? 25)
      : Number(cfg.cargo_bl_contenedor ?? 40);

    let flete = null;
    let fleteNota = null;
    let descarga = 0;
    let labelTipo = tipoActivo === 'pallet'
      ? `${palletCount} Pallet${palletCount === 1 ? '' : 's'}`
      : (tipoActivo === '40_nor'
          ? "Contenedor de 40' NOR"
          : `Contenedor de ${tipoActivo} Pies`);

    if (tipoActivo === 'pallet') {
      // Lookup exacto por tabla de pallets (sin fórmula lineal; NULL = pendiente; nunca usar SV para GT)
      const reglas = yarda.tarifas_pallets_por_destino && yarda.tarifas_pallets_por_destino[destCod];
      if (!Array.isArray(reglas) || reglas.length === 0) return null;
      const regla = reglas.find(
        (r) => r.habilitado !== false && palletCount >= r.cantidad_min && (r.cantidad_max === null || palletCount <= r.cantidad_max)
      );
      if (!regla || regla.precio_usd === null || regla.precio_usd === undefined) return null;
      flete = regla.tipo_calculo === 'POR_PALLET'
        ? Number((Number(regla.precio_usd) * palletCount).toFixed(2))
        : Number(regla.precio_usd);
      if (regla.pendiente_confirmacion) {
        fleteNota = regla.notas || 'Tarifa provisional pendiente de confirmación con el proveedor.';
      }
      descarga = 0;
    } else {
      const tarifasDest = yarda.tarifas_por_destino
        ? yarda.tarifas_por_destino[destCod]
        : (destCod === 'SV' ? yarda.tarifas : null);
      const tarifa = tarifasDest && tarifasDest[tipoActivo];
      if (!tarifa || tarifa.habilitado === false || tarifa.precio_usd === null || tarifa.precio_usd === undefined) {
        return null;
      }
      flete = Number(tarifa.precio_usd);
      descarga = (destCod === 'GT_CITY' || destCod === 'GT_PB')
        ? 0
        : (tarifa.descarga_usd !== null && tarifa.descarga_usd !== undefined
            ? Number(tarifa.descarga_usd)
            : 60);
    }

    const maritimeMarkupFactor = 1 + (Number(cfg.margen_flete_maritimo_pct ?? 0) / 100);
    const fleteConMargen = Number((flete * maritimeMarkupFactor).toFixed(2));
    const transporteRubros = [
      { concepto: `Flete marítimo (${labelTipo})`, monto: fleteConMargen, ...(fleteNota ? { nota: fleteNota } : {}) },
      { concepto: 'Cargo de BL', monto: bl }
    ];
    if (descarga > 0) {
      transporteRubros.push({ concepto: `Descarga (${labelTipo})`, monto: descarga });
    }
    if (!isVehicleMode && destCod === 'SV' && tipoActivo !== 'pallet') {
      const numAyudantes = (tipoActivo === '40' || tipoActivo === '40_nor' || tipoActivo === '45')
        ? 4
        : ((tipoActivo === '20' || tipoActivo === '10') ? 2 : 0);
      const costoAyudante = Number(cfg.ayudante_descarga_sv_usd ?? 25);
      const totalAyudantes = Number((numAyudantes * costoAyudante).toFixed(2));
      if (numAyudantes > 0 && totalAyudantes > 0) {
        transporteRubros.push({
          concepto: `Ayudantes de descarga (${numAyudantes} ayudantes × ${costoAyudante.toFixed(2)})`,
          monto: totalAyudantes
        });
      }
    }
    if (!isVehicleMode && destCod === 'SV' && svAduanaRoute && svAduanaRoute.distance_km !== null && svAduanaRoute.distance_km !== undefined) {
      const km = Number(svAduanaRoute.distance_km);
      const catalogo = Array.isArray(fleteTerrestreSv) && fleteTerrestreSv.length > 0
        ? fleteTerrestreSv
        : [{ km_min: 0, km_max: null, tarifa_base_usd: 110, precio_por_km_usd: 2, margen_porcentaje: 20, tarifa_minima_usd: 120 }];
      const reglaFlete = catalogo.find(
        (r) => km >= Number(r.km_min || 0)
          && (r.km_max === null || r.km_max === undefined || km <= Number(r.km_max))
          && (!r.tipo_contenedor || r.tipo_contenedor === tipoActivo)
      ) || catalogo[0];
      const baseUsd = Number(reglaFlete.tarifa_base_usd ?? 110);
      const porKmUsd = Number(reglaFlete.precio_por_km_usd ?? 2);
      const minUsd = Number(reglaFlete.tarifa_minima_usd ?? 120);
      const margenPct = Number(reglaFlete.margen_porcentaje ?? 20);
      const costoBase = Math.max(minUsd, baseUsd + km * porKmUsd);
      const fleteLocalUsd = Number((costoBase * (1 + margenPct / 100)).toFixed(2));
      const destNombre = svDistrito ? `${svDistrito}, ${svDepartamento}` : (svDepartamento || 'Destino');
      transporteRubros.push({
        concepto: `Flete Aduana San Bartolo → ${destNombre} (${km.toFixed(1)} km)`,
        monto: fleteLocalUsd
      });
    }

    const secciones = [
      {
        titulo: 'Transporte Marítimo y Destino',
        rubros: transporteRubros
      }
    ];

    const esGuatemala = destCod === 'GT_CITY' || destCod === 'GT_PB';
    const vehiculosLista = vehicles.filter(v => v.tipoBase === 'Vehículo' || v.tipoBase === 'Camión');

    if (!esGuatemala) {
      // Costos en aduana El Salvador (sin importar tamaño del contenedor)
      const aduanaRubros = [
        { concepto: 'Tasa aduanal de menaje', monto: Number(cfg.aduana_menaje ?? 18) },
        { concepto: 'Gestión y papeleo de desaduanaje (guía y póliza)', monto: Number(cfg.aduana_descarga ?? 70) },
        { concepto: 'Declaración y gestión de menaje', monto: Number(cfg.aduana_tramite_menaje ?? 55) },
        { concepto: 'Inspección y conteo de menaje', monto: Number(cfg.aduana_conteo_menaje ?? 20) },
        {
          concepto: 'Multa por mala declaración (si no reportan exactamente la cantidad de bultos)',
          nota: 'Si aduana no realiza este cobro, se devolverá esta cantidad.',
          monto: Number(cfg.aduana_multa_mala_declaracion ?? 50)
        }
      ];

      const placasRubros = [];

      if (vehiculosLista.length > 0) {
        vehiculosLista.forEach((v, idx) => {
          const vehTag = vehiculosLista.length > 1
            ? ` (${idx + 1}. ${`${v.marca || ''} ${v.modelo || ''}`.trim() || 'Vehículo'})`
            : (v.marca || v.modelo ? ` (${`${v.marca || ''} ${v.modelo || ''}`.trim()})` : '');
          aduanaRubros.push(
            { concepto: `Tasa aduanal de vehículo${vehTag}`, monto: Number(cfg.aduana_vehiculo ?? 18) },
            { concepto: `Trámite de vehículo — póliza y características${vehTag}`, monto: Number(cfg.aduana_tramite_vehiculo ?? 60) }
          );
          const expMonto = Number(calcularExperticiaVehiculo(v, cfg));
          placasRubros.push(
            { concepto: `Emisión de gases${vehTag}`, monto: Number(cfg.placas_emision_gases ?? 20) },
            { concepto: `Experticia${vehTag}`, monto: expMonto },
            { concepto: `Placas${vehTag}`, monto: Number(cfg.placas_costo ?? 88.02) }
          );
        });
      }

      secciones.push({ titulo: 'Costos en Aduana', rubros: aduanaRubros });
      if (placasRubros.length > 0) {
        secciones.push({ titulo: 'Trámites de Placas', rubros: placasRubros });
      }
    }

    // Nuestros servicios:
    // - Guatemala: 10% del flete marítimo
    // - El Salvador:
    //   - 10 pies: $300 | 20 pies: $375 | 40 pies: $450
    //   - Menaje + vehículo: $750 | Solo vehículo: $650
    //   - Solo pallets: $75 c/u (mínimo $150)
    let servicios = 450;
    // Ganancia unificada por % configurable sobre el subtotal, con topes máximos configurables (SV y GT)
    const subtotalAntesServicios = secciones.flatMap(s => s.rubros).reduce((acc, r) => acc + r.monto, 0);
    const gananciaPct = Number(cfg.ganancia_vehiculo_pct ?? 25);
    const gananciaCalculada = Number((subtotalAntesServicios * (gananciaPct / 100)).toFixed(2));
    let servicioLabel = `Servicios profesionales (${labelTipo})`;

    if (isVehicleMode) {
      const topeMax = Number(cfg.servicio_solo_vehiculo ?? 650);
      servicios = Math.min(topeMax, gananciaCalculada);
      servicioLabel = 'Servicios profesionales (Vehículo)';
    } else if (vehiculosLista.length > 0) {
      const topeMax = Number(cfg.servicio_menaje_y_vehiculo ?? 750);
      servicios = Math.min(topeMax, gananciaCalculada);
      servicioLabel = 'Servicios profesionales (Contenedor + Vehículo)';
    } else {
      // Solo contenedor (10', 20', 40', 40' NOR, 45') o pallets: aplica el % con tope máximo (default $450)
      const topeSoloCont = Number(cfg.servicio_solo_contenedor ?? 450);
      servicios = Math.min(topeSoloCont, gananciaCalculada);
      servicioLabel = `Servicios profesionales (${labelTipo})`;
    }

    const ivaServiciosPct = Number(cfg.iva_servicios_pct ?? 13);
    const ivaServicios = Number((servicios * (ivaServiciosPct / 100)).toFixed(2));
    secciones.push({
      titulo: 'Nuestros Servicios',
      rubros: [
        { concepto: servicioLabel, monto: servicios },
        ...(ivaServicios > 0 ? [{ concepto: `IVA sobre servicios (${ivaServiciosPct}%)`, monto: ivaServicios }] : [])
      ]
    });

    const seccionesFiltradas = secciones
      .map((sec) => ({
        ...sec,
        rubros: (sec.rubros || []).filter((r) => Math.abs(Number(r.monto || 0)) > 0.0001)
      }))
      .filter((sec) => sec.rubros.length > 0);

    const total = Number(
      seccionesFiltradas
        .flatMap(s => s.rubros)
        .reduce((acc, r) => acc + r.monto, 0)
        .toFixed(2)
    );

    return { total, secciones: seccionesFiltradas };
  };

  // Clasificar un vehículo según la tabla de tarifas de Port to Port (largo/alto en pies)
  const clasificarVehiculoTarifa = (v, paisCod = 'SV') => {
    const tipo = (v?.tipoBase || 'Vehículo').toLowerCase();
    const largoM = (parseFloat(v?.largo) || 4.6) + (v?.defensa ? 0.30 : 0);
    const altoM = parseFloat(v?.alto) || 1.55;
    const largoFt = largoM * 3.28084;
    const altoFt = altoM * 3.28084;

    if (tipo === 'moto') {
      return largoFt > 7 ? 'moto_piso_7_up' : 'moto_piso_7';
    }
    if (tipo === 'atv') {
      if (paisCod === 'GT') {
        if (largoFt <= 7) return 'cuatrimoto_7';
        if (largoFt <= 10) return 'cuatrimoto_7_10';
        return 'cuatrimoto_10_up';
      }
      return 'moto_piso_7_up';
    }
    if (tipo === 'jetski') {
      return 'moto_piso_7_up';
    }
    if (largoFt <= 15 && altoFt <= 5.0) return 'pequenos';
    if (largoFt <= 15 && altoFt <= 5.25) return 'pequenos_2';
    if (largoFt <= 16 && altoFt <= 5.5) return 'medianos';
    if (largoFt <= 16.92) return 'grandes';
    if (largoFt <= 17.92) return 'extragrandes';
    if (largoFt <= 18.92) return 'extragrandes_1';
    return 'sobredimensionados';
  };

  // Desglose completo para pantalla de VEHÍCULOS (sin menaje, tarifas por categoría, yarda y país destino)
  const calcularDesgloseYardaVehiculos = (yarda, cfgOverride = null, forceMercaderia = null) => {
    if (!yarda || vehicles.length === 0) return null;
    const paisCod = selectedDestCountry?.codigo || 'SV';
    const tarifasPais = yarda.tarifas_vehiculos_por_pais
      ? yarda.tarifas_vehiculos_por_pais[paisCod]
      : (paisCod === 'SV' ? yarda.tarifas_vehiculos : null);
    if (!tarifasPais) return null;

    const cfg = cfgOverride || cargosConfig;
    const vehiculosLista = vehicles.slice(0, 2);
    const esMaverick = String(yarda.proveedor_nombre || '').toUpperCase().includes('MAVERICK');
    // Regla MAVERICK: Vehículos Silverado y Colorado deben enviarse a cotización especial
    if (esMaverick && vehiculosLista.some((v) => /silverado|colorado/i.test(`${v.marca || ''} ${v.modelo || ''}`))) {
      return null;
    }

    const esGuatemala = paisCod === 'GT';
    const transporteRubros = [];
    const aduanaRubros = esGuatemala
      ? []
      : [{ concepto: 'Descarga de Vehículo de Contenedor', monto: Number(cfg.aduana_descarga_vehiculo_contenedor ?? 100) }];
    const placasRubros = [];

    for (let idx = 0; idx < vehiculosLista.length; idx++) {
      const v = vehiculosLista[idx];
      const catCodigo = clasificarVehiculoTarifa(v, paisCod);
      const tarifa = tarifasPais[catCodigo];
      if (!tarifa || tarifa.habilitado === false || tarifa.precio_usd === null || tarifa.precio_usd === undefined) {
        return null;
      }
      const vehNombre = `${v.anio ? v.anio + ' ' : ''}${v.marca || ''} ${v.modelo || ''}`.trim() || `Vehículo ${idx + 1}`;
      const vehTag = ` (${vehNombre})`;

      const maritimeMarkupFactor = 1 + (Number(cfg.margen_flete_maritimo_pct ?? 0) / 100);
      const fleteVehConMargen = Number((Number(tarifa.precio_usd) * maritimeMarkupFactor).toFixed(2));
      transporteRubros.push({
        concepto: `Flete marítimo — ${vehNombre} (${tarifa.categoria_nombre})`,
        monto: fleteVehConMargen
      });

      // Si el cliente eligió cargar mercadería dentro del vehículo (o en vista Con carga / Sin carga)
      const llevaCarga = forceMercaderia !== null ? Boolean(forceMercaderia) : Boolean(v.llevaMercaderia);
      if (llevaCarga) {
        const cargoCarga = tarifasPais.carga_repuestos && tarifasPais.carga_repuestos.habilitado !== false
          ? Number(tarifasPais.carga_repuestos.precio_usd)
          : 475;
        transporteRubros.push({
          concepto: `Carga de mercadería dentro del vehículo${vehTag}`,
          monto: cargoCarga,
          ...(esMaverick ? { nota: 'Máximo 15 bultos; si excede los 15 bultos, cotizar por separado.' } : {})
        });
      }

      // Recargos opcionales configurables por yarda (Camper, Llantas Altas, Estructura de Hierro)
      const extrasOpcionales = [
        { flag: Boolean(v.conCamper), key: 'extra_camper', label: 'Recargo por Camper' },
        { flag: Boolean(v.conLlantasAltas), key: 'extra_llantas_altas', label: 'Recargo por Llantas Altas' },
        { flag: Boolean(v.conEstructuraHierro), key: 'extra_estructura_hierro', label: 'Recargo por Estructura de Hierro' }
      ];
      for (const ext of extrasOpcionales) {
        if (ext.flag && tarifasPais[ext.key] && tarifasPais[ext.key].habilitado !== false && tarifasPais[ext.key].precio_usd !== null && tarifasPais[ext.key].precio_usd !== undefined) {
          const montoExtra = Number(tarifasPais[ext.key].precio_usd);
          if (montoExtra > 0) {
            transporteRubros.push({
              concepto: `${ext.label}${vehTag}`,
              monto: montoExtra
            });
          }
        }
      }

      // Para Guatemala NO se calculan costos en aduana ni trámites de placas (solo traslado hasta aduana)
      if (!esGuatemala) {
        aduanaRubros.push(
          { concepto: `Tasa aduanal de vehículo${vehTag}`, monto: Number(cfg.aduana_vehiculo ?? 18) },
          { concepto: `Trámite de vehículo — póliza y características${vehTag}`, monto: Number(cfg.aduana_tramite_vehiculo ?? 60) }
        );

        // Cargos de aduana en El Salvador por llevar mercadería dentro del vehículo (póliza aparte)
        if (llevaCarga && paisCod === 'SV') {
          aduanaRubros.push(
            { concepto: `Tasa aduanal de menaje${vehTag}`, monto: Number(cfg.aduana_menaje ?? 18) },
            { concepto: `Conteo de mercadería${vehTag}`, monto: Number(cfg.aduana_conteo_menaje ?? 20) },
            { concepto: `Gestión administrativa de mercadería — póliza de menaje${vehTag}`, monto: Number(cfg.aduana_gestion_mercaderia_vehiculo ?? 60) },
            {
              concepto: `Multa por mala declaración (si no se declara correctamente)${vehTag}`,
              nota: 'Si aduana no realiza este cobro, se devolverá esta cantidad.',
              monto: Number(cfg.aduana_multa_mala_declaracion ?? 50)
            }
          );
        }

        placasRubros.push(
          { concepto: `Emisión de gases${vehTag}`, monto: Number(cfg.placas_emision_gases ?? 20) },
          { concepto: `Experticia${vehTag}`, monto: Number(calcularExperticiaVehiculo(v, cfg)) },
          { concepto: `Placas${vehTag}`, monto: Number(cfg.placas_costo ?? 88.02) }
        );
      }
    }

    transporteRubros.push({
      concepto: 'Cargo de BL',
      monto: Number(yarda.cargo_bl_usd ?? 25)
    });

    const subtotalAntesServicios = [
      ...transporteRubros,
      ...aduanaRubros,
      ...placasRubros
    ].reduce((acc, r) => acc + r.monto, 0);
    const gananciaPct = Number(cfg.ganancia_vehiculo_pct ?? 25);
    // Aplica el % de ganancia configurable con tope máximo tanto para El Salvador como para Guatemala
    const topeMax = vehiculosLista.length >= 2
      ? Number(cfg.servicio_dos_vehiculos ?? 850)
      : Number(cfg.servicio_solo_vehiculo ?? 650);
    const serviciosTotal = Math.min(topeMax, Number((subtotalAntesServicios * (gananciaPct / 100)).toFixed(2)));
    const ivaServiciosPct = Number(cfg.iva_servicios_pct ?? 13);
    const ivaServicios = Number((serviciosTotal * (ivaServiciosPct / 100)).toFixed(2));
    const seccionesRaw = [
      { titulo: 'Transporte Marítimo y Destino', rubros: transporteRubros },
      ...(aduanaRubros.length > 0 ? [{ titulo: 'Costos en Aduana', rubros: aduanaRubros }] : []),
      ...(placasRubros.length > 0 ? [{ titulo: 'Trámites de Placas', rubros: placasRubros }] : []),
      {
        titulo: 'Nuestros Servicios',
        rubros: [
          {
            concepto: vehiculosLista.length >= 2
              ? `Servicios profesionales (${vehiculosLista.length} vehículos)`
              : 'Servicios profesionales (1 vehículo)',
            monto: serviciosTotal
          },
          ...(ivaServicios > 0 ? [{ concepto: `IVA sobre servicios (${ivaServiciosPct}%)`, monto: ivaServicios }] : [])
        ]
      }
    ];

    const secciones = seccionesRaw
      .map((sec) => ({
        ...sec,
        rubros: (sec.rubros || []).filter((r) => Math.abs(Number(r.monto || 0)) > 0.0001)
      }))
      .filter((sec) => sec.rubros.length > 0);

    const total = Number(
      secciones
        .flatMap(s => s.rubros)
        .reduce((acc, r) => acc + r.monto, 0)
        .toFixed(2)
    );

    return { total, secciones };
  };

  const calcularPrecioTotalYarda = (yarda, tipoActivo, cfgOverride = null) => {
    const res = isVehicleMode
      ? calcularDesgloseYardaVehiculos(yarda, cfgOverride)
      : calcularDesgloseYarda(yarda, tipoActivo, cfgOverride);
    return res ? res.total : null;
  };

  // Cotización automática cada vez que se accede al paso Cotizar (Paso 4 en Contenedores / Paso 3 en Vehículos)
  useEffect(() => {
    if (containerStep !== 4) return;
    const hasLocation = Boolean(
      resolvedLocation ||
      /^\d{5}$/.test((zipCode || '').trim()) ||
      ((city || '').trim() && (state || '').trim())
    );
    const hasRequiredCargo = isVehicleMode
      ? (vehicles.length > 0 && Boolean(selectedDestCountry))
      : (Boolean(containerSize) || vehicles.length > 0);
    if (!hasLocation || !hasRequiredCargo) {
      setYardQuoteResults(null);
      return;
    }

    let cancelled = false;
    const runAutoQuote = async () => {
      setIsSearchingRates(true);
      try {
        const tipoActivo = isVehicleMode ? 'vehiculos' : (hasVehicle ? '40' : (containerSize || '40'));
        let yardasBase = closestPorts.filter(p => p.isYard);
        let cfgActual = cargosConfig;
        if (yardasBase.length === 0) {
          const q = originCoords ? `?lat=${originCoords.lat}&lng=${originCoords.lon}` : '';
          const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/cercanas${q}`);
          if (res.ok) {
            const json = await res.json();
            if (json.cargos) {
              cfgActual = { ...cargosConfig, ...json.cargos };
              if (!cancelled) setCargosConfig(cfgActual);
            }
            if (Array.isArray(json.flete_terrestre_sv) && json.flete_terrestre_sv.length > 0 && !cancelled) {
              setFleteTerrestreSv(json.flete_terrestre_sv);
            }
            if (json.success && Array.isArray(json.data)) {
              const filtradas = filtrarYardasViables(json.data);
              yardasBase = filtradas.map((y, i) => ({
                ...y,
                isYard: true,
                name: `${y.nombre}${y.codigo_estado ? `, ${y.codigo_estado}` : ''}`,
                selected: i === 0
              }));
            }
          }
        }
        const ordenadas = [...yardasBase].sort((a, b) => {
          if (a.selected && !b.selected) return -1;
          if (!a.selected && b.selected) return 1;
          return (a.distance_miles ?? 99999) - (b.distance_miles ?? 99999);
        });
        if (!cancelled) {
          setYardQuoteResults({
            tipo: tipoActivo,
            conVehiculo: hasVehicle,
            esSoloVehiculos: isVehicleMode,
            cantidadVehiculos: vehicles.length,
            destinoPais: isVehicleMode
              ? (selectedDestCountry ? selectedDestCountry.nombre : 'El Salvador')
              : (selectedContainerDestObj ? selectedContainerDestObj.nombre : 'El Salvador'),
            yardas: ordenadas.map(y => {
              const desglose = isVehicleMode
                ? calcularDesgloseYardaVehiculos(y, cfgActual)
                : calcularDesgloseYarda(y, tipoActivo, cfgActual);
              const desgloseSinCarga = isVehicleMode ? calcularDesgloseYardaVehiculos(y, cfgActual, false) : null;
              const desgloseConCarga = isVehicleMode ? calcularDesgloseYardaVehiculos(y, cfgActual, true) : null;
              const defaultOpcionCarga = vehicles.some(v => v.llevaMercaderia) ? 'con_carga' : 'sin_carga';
              const gruaParsed = parseFloat(gruaAYardaUsd);
              const gruaUsd = isVehicleMode && !isNaN(gruaParsed) && gruaParsed > 0 ? Number(gruaParsed.toFixed(2)) : 0;
              return {
                id: y.id,
                proveedor: y.proveedor_nombre,
                yarda: y.nombre,
                ubicacion: `${y.ciudad || y.nombre}${y.codigo_estado ? `, ${y.codigo_estado}` : ''}`,
                origenCliente: resolvedLocation || (city && state ? `${city}, ${state}` : (zipCode || '')),
                destinoPais: isVehicleMode
                  ? (selectedDestCountry ? selectedDestCountry.nombre : 'El Salvador')
                  : (selectedContainerDestObj ? selectedContainerDestObj.nombre : 'El Salvador'),
                distance_miles: y.distance_miles,
                duration_formatted: y.duration_formatted,
                selected: Boolean(y.selected),
                tipo: tipoActivo,
                conVehiculo: hasVehicle,
                esSoloVehiculos: isVehicleMode,
                cantidadVehiculos: vehicles.length,
                opcionCarga: isVehicleMode ? defaultOpcionCarga : null,
                grua_usd: gruaUsd,
                sinCarga: desgloseSinCarga,
                conCarga: desgloseConCarga,
                precio_total_usd: desglose ? Number((desglose.total + gruaUsd).toFixed(2)) : null,
                desglose: desglose ? desglose.secciones : null
              };
            })
          });
        }
      } catch (err) {
        console.error('Error en cotización automática:', err);
      } finally {
        if (!cancelled) setIsSearchingRates(false);
      }
    };

    runAutoQuote();
    return () => { cancelled = true; };
  }, [isVehicleMode, containerStep, closestPorts, containerSize, palletCount, vehicles, gruaAYardaUsd, selectedDestCountry, containerDestCode, svAduanaRoute, svDistrito, svDepartamento, fleteTerrestreSv, resolvedLocation, zipCode, city, state]);

  useEffect(() => {
    if (hasVehicle && !isVehicleMode) {
      setContainerSize('40');
      setIsAutoAssigned40(true);
    } else {
      setIsAutoAssigned40(false);
    }
  }, [hasVehicle]);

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
  const [tipoContenedor, setTipoContenedor] = useState('');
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
  const vehicleDebounceRef = useRef({});

  const searchVehicleDimensions = async (id, make, model, year) => {
    const cleanMake = (make || '').trim();
    const cleanModel = (model || '').trim();
    const cleanYear = (year || '').toString().trim();

    // Solo buscar si están presentes Marca, Modelo y Año válidos
    if (cleanMake.length < 2 || cleanModel.length < 2 || cleanYear.length < 4) return;

    const searchKey = `${cleanMake.toLowerCase()}_${cleanModel.toLowerCase()}_${cleanYear}`;
    const targetVeh = vehicles.find(v => v.id === id);
    if (targetVeh && targetVeh.lastSearchedKey === searchKey && (targetVeh.largo || targetVeh.notFound)) {
      return; // Ya buscado previamente
    }

    setVehicles(prev => prev.map(v => v.id === id ? { ...v, loadingAPI: true, notFound: false, lastSearchedKey: searchKey } : v));

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/catalogs/vehicles/search?make=${encodeURIComponent(cleanMake)}&model=${encodeURIComponent(cleanModel)}&year=${cleanYear}`);
      const data = await res.json();

      setVehicles(prev => prev.map(v => {
        if (v.id === id) {
          if (data.success && data.data) {
            let largo = data.data.length_m;
            let alto = data.data.height_m;
            let finalTrim = data.data.trim || '';
            let isFallback = false;
            let isAI = Boolean(data.data.isAI || (data.data.trim && data.data.trim.includes('Plan C')));

            // PLAN B: Si no trajo medidas
            if (!largo || !alto) {
              const fallback = getFallbackDimensions(cleanMake, cleanModel);
              if (fallback) {
                largo = fallback.l;
                alto = fallback.a;
                finalTrim = 'Medidas estándar estimadas (Plan B)';
                isFallback = true;
                isAI = false;
              }
            }

            return {
              ...v,
              loadingAPI: false,
              notFound: (!largo && !alto),
              largo: largo || '',
              alto: alto || '',
              trim: finalTrim,
              isFallback: isFallback,
              isAI: isAI,
              lastSearchedKey: searchKey
            };
          } else {
            // PLAN B: Si no se encontró en CarAPI ni en BD local
            const fallback = getFallbackDimensions(cleanMake, cleanModel);
            if (fallback) {
              return {
                ...v,
                loadingAPI: false,
                notFound: false,
                largo: fallback.l,
                alto: fallback.a,
                trim: 'Medidas estándar estimadas (Plan B)',
                isFallback: true,
                isAI: false,
                lastSearchedKey: searchKey
              };
            }
            return { ...v, loadingAPI: false, notFound: true, isAI: false, lastSearchedKey: searchKey };
          }
        }
        return v;
      }));
    } catch (e) {
      console.error(e);
      const fallback = getFallbackDimensions(cleanMake, cleanModel);
      if (fallback) {
        setVehicles(prev => prev.map(v => v.id === id ? {
          ...v,
          loadingAPI: false,
          notFound: false,
          largo: fallback.l,
          alto: fallback.a,
          trim: 'Medidas estándar estimadas (Plan B)',
          isFallback: true,
          isAI: false,
          lastSearchedKey: searchKey
        } : v));
      } else {
        setVehicles(prev => prev.map(v => v.id === id ? { ...v, loadingAPI: false, notFound: true, isAI: false, lastSearchedKey: searchKey } : v));
      }
    }
  };

  const MAX_VEHICLES_VEHICLE_MODE = 2; // Página de Vehículos: máximo 2 vehículos por contenedor
  const reachedVehicleLimit = isVehicleMode && vehicles.length >= MAX_VEHICLES_VEHICLE_MODE;

  const handleAddVehicle = () => {
    if (reachedVehicleLimit) return;
    const newId = `veh_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    setVehicles(prev => {
      const collapsedPrev = prev.map(v => ({ ...v, isExpanded: false }));
      return [...collapsedPrev, { id: newId, tipoBase: 'Vehículo', marca: '', modelo: '', anio: '', largo: '', alto: '', defensa: false, conCamper: false, conLlantasAltas: false, conEstructuraHierro: false, notFound: false, isExpanded: false }];
    });
    setBackupVehicle(null);
    setEditingVehicleId(newId);
  };

  // Al entrar al tab de Vehículos (pantalla Vehículos) con lista vacía, abrir automáticamente el popup de datos del vehículo
  const prevContainerStepRef = useRef(containerStep);
  useEffect(() => {
    const enteredVehiclesTab = containerStep === 3 && prevContainerStepRef.current !== 3;
    prevContainerStepRef.current = containerStep;
    if (enteredVehiclesTab && isVehicleMode && vehicles.length === 0 && !editingVehicleId) {
      handleAddVehicle();
    }
  }, [containerStep, isVehicleMode]);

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

    // Si cambia marca, modelo o año y es Vehículo, programamos la búsqueda con debounce (750ms)
    // para no saturar con llamadas en cada letra que escribe el usuario
    if (field === 'marca' || field === 'modelo' || field === 'anio') {
      const updated = vehicles.find(veh => veh.id === id);
      if (updated && updated.tipoBase === 'Vehículo') {
        const currentMarca = (field === 'marca' ? finalValue : updated.marca || '').trim();
        const currentModelo = (field === 'modelo' ? finalValue : updated.modelo || '').trim();
        const currentAnio = (field === 'anio' ? finalValue : updated.anio || '').toString().trim();

        if (vehicleDebounceRef.current[id]) {
          clearTimeout(vehicleDebounceRef.current[id]);
        }

        if (currentMarca.length >= 2 && currentModelo.length >= 2 && currentAnio.length === 4) {
          vehicleDebounceRef.current[id] = setTimeout(() => {
            searchVehicleDimensions(id, currentMarca, currentModelo, currentAnio);
          }, 750);
        }
      }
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

    const espacioSol = validVehicles > 0
      ? totalLength.toFixed(2) + 'm'
      : (containerSize === 'pallet'
        ? "Pallet (~1.5-2 m³)"
        : (containerSize === '10' ? "10 Pies (~15 m³)" : (containerSize === '20' ? "20 Pies (~33 m³)" : "40 Pies (~67-76 m³)")));

    let contenedoresReq = '';
    if (hasVehicle) {
      contenedoresReq = `1 Contenedor de 40' ${requireHC ? 'HC' : 'Estándar'} (Vehículo Incluido - Asignado Automático)`;
    } else if (containerSize === 'pallet') {
      contenedoresReq = `Carga Paletizada (Pallet)`;
    } else if (containerSize === '10') {
      contenedoresReq = `1 Espacio / Minicontenedor de 10' (Carga parcial / Menaje básico)`;
    } else if (containerSize === '20') {
      contenedoresReq = `1 Contenedor de 20' ${requireHC ? 'HC' : 'Estándar'} (Menaje de hogar)`;
    } else {
      contenedoresReq = `1 Contenedor de 40' ${requireHC ? 'HC' : 'Estándar'} (Menaje de hogar completo)`;
    }
    if (isVehicleMode) {
      const nVeh = vehicles.length;
      const boxVehs = vehicles
        .filter(v => v.tipoBase !== 'Camión' && !isNaN(parseFloat(v.largo)) && parseFloat(v.largo) > 0)
        .slice(0, 2);
      const vehUsedM = boxVehs.length
        ? 0.10 + boxVehs.reduce((s, v) => s + parseFloat(v.largo) + (v.defensa ? 0.30 : 0), 0) + 0.33 * (boxVehs.length - 1)
        : 0;
      const sizeLabel = vehUsedM > 12.0 ? "45' HC (13.55 m)" : `40' ${requireHC ? 'HC' : 'Estándar'} (12.0 m)`;
      contenedoresReq = `1 Contenedor de ${sizeLabel} — ${nVeh} vehículo${nVeh === 1 ? '' : 's'} (Ley Diáspora - Cero Impuestos)`;
    }

    setQuoteRequirements({ espacioSol, contenedoresReq });

    // Guardar en DB
    try {
      await fetch(`${API_BASE_URL}/api/v1/quotes/menaje`, {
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
          fecha_cotizacion: fechaCotizacion,
          tipo_contenedor: tipoContenedor
        })
      });
    } catch (e) {
      console.error('Error guardando historial de cotización:', e);
    }

    if (!ENABLE_MSC_RATES) {
      // Cotización por Yarda con todos los cargos sumados (pantalla de Contenedores)
      if (!isVehicleMode) {
        try {
          const tipoActivo = hasVehicle ? '40' : (containerSize || '40');
          let yardasBase = closestPorts.filter(p => p.isYard);
          let cfgActual = cargosConfig;
          if (yardasBase.length === 0) {
            const q = originCoords ? `?lat=${originCoords.lat}&lng=${originCoords.lon}` : '';
            const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/cercanas${q}`);
            if (res.ok) {
              const json = await res.json();
              if (json.cargos) {
                cfgActual = { ...cargosConfig, ...json.cargos };
                setCargosConfig(cfgActual);
              }
              if (json.success && Array.isArray(json.data)) {
                const filtradas = filtrarYardasViables(json.data);
                yardasBase = filtradas.map((y, i) => ({
                  ...y,
                  isYard: true,
                  name: `${y.nombre}${y.codigo_estado ? `, ${y.codigo_estado}` : ''}`,
                  selected: i === 0
                }));
              }
            }
          }
          const ordenadas = [...yardasBase].sort((a, b) => {
            if (a.selected && !b.selected) return -1;
            if (!a.selected && b.selected) return 1;
            return (a.distance_miles ?? 99999) - (b.distance_miles ?? 99999);
          });
          setYardQuoteResults({
            tipo: tipoActivo,
            conVehiculo: hasVehicle,
            yardas: ordenadas.map(y => {
              const desglose = calcularDesgloseYarda(y, tipoActivo, cfgActual);
              return {
                id: y.id,
                proveedor: y.proveedor_nombre,
                yarda: y.nombre,
                ubicacion: `${y.ciudad || y.nombre}${y.codigo_estado ? `, ${y.codigo_estado}` : ''}`,
                origenCliente: resolvedLocation || (city && state ? `${city}, ${state}` : (zipCode || '')),
                distance_miles: y.distance_miles,
                duration_formatted: y.duration_formatted,
                selected: Boolean(y.selected),
                tipo: tipoActivo,
                conVehiculo: hasVehicle,
                precio_total_usd: desglose ? desglose.total : null,
                desglose: desglose ? desglose.secciones : null
              };
            })
          });
        } catch (err) {
          console.error('Error generando cotización por yarda:', err);
        }
      }
      setIsSearchingRates(false);
      return;
    }

    try {
      const allRates = [];
      const destinations = [
        { unlocode: 'SVAQJ', label: 'Vía Acajutla (SVAQJ) + Inland a Aduana' },
        { unlocode: 'GTSTC', label: 'Vía Guatemala Atlántico (GTSTC) + Inland a Aduana' }
      ];

      for (const port of closestPorts) {
        if (port.id === 'SVSAL') continue; // Skip land route marker if present
        for (const dest of destinations) {
          try {
            const response = await fetch(`${API_BASE_URL}/api/v1/rates/offer?origin=${port.unlocode}&destination=${dest.unlocode}&carrier=MSC`);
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

  // Visualizador SVG de Menaje de Casa Real (Refrigeradora, Cocina, Caja de TV 75", Sofá, Cama y Cajas)
  const HouseholdGoodsVisual = ({
    leftPercent = '6%',
    widthPercent = '88%',
    heightPercent = '68%',
    variant = '20' // '10' | '20' | '40' | 'withVehicle'
  }) => {
    return (
      <div style={{
        position: 'absolute',
        bottom: '12%',
        left: typeof leftPercent === 'number' ? `${leftPercent}%` : leftPercent,
        width: typeof widthPercent === 'number' ? `${widthPercent}%` : widthPercent,
        height: heightPercent,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 2
      }}>
        <svg
          viewBox={variant === '10' ? "0 0 250 160" : (variant === 'withVehicle' || variant === '20' ? "0 0 460 160" : "0 0 760 160")}
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          style={{ overflow: 'visible', filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.35))' }}
        >
          <defs>
            {/* Gradiente Acero Inoxidable para Refrigeradora */}
            <linearGradient id="fridgeGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="50%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>

            {/* Gradiente Cocina / Horno */}
            <linearGradient id="stoveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

            {/* Gradientes Cartón para Caja de TV y Cajas de Menaje */}
            <linearGradient id="tvBoxGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e5a96d" />
              <stop offset="100%" stopColor="#b97c41" />
            </linearGradient>
            <linearGradient id="boxGrad1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dfa76f" />
              <stop offset="100%" stopColor="#b67f4a" />
            </linearGradient>
            <linearGradient id="boxGrad2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e8b47e" />
              <stop offset="100%" stopColor="#c58d55" />
            </linearGradient>

            {/* Gradiente Colchón / Cama */}
            <linearGradient id="bedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e2e8f0" />
            </linearGradient>

            {/* Gradiente Sofá */}
            <linearGradient id="sofaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>

          {/* =========================================================================
              1. REFRIGERADORA MODERNA (Doble Puerta con Dispensador y Manijas de Acero)
             ========================================================================= */}
          <g id="refrigeradora">
            {/* Cuerpo exterior */}
            <rect x="4" y="10" width="48" height="146" rx="4" fill="url(#fridgeGrad)" stroke="#64748b" strokeWidth="1.5" />
            {/* Puerta superior (Congelador) */}
            <rect x="6" y="12" width="44" height="42" rx="2" fill="none" stroke="#94a3b8" strokeWidth="1" />
            {/* Manija superior */}
            <rect x="44" y="24" width="4" height="24" rx="2" fill="#475569" stroke="#334155" strokeWidth="0.5" />
            {/* Puerta inferior (Refrigerador) */}
            <rect x="6" y="58" width="44" height="96" rx="2" fill="none" stroke="#94a3b8" strokeWidth="1" />
            {/* Manija inferior vertical larga */}
            <rect x="44" y="66" width="4" height="55" rx="2" fill="#475569" stroke="#334155" strokeWidth="0.5" />
            {/* Dispensador de agua y hielo con display LED */}
            <rect x="12" y="68" width="22" height="25" rx="2" fill="#1e293b" />
            <rect x="15" y="72" width="16" height="5" rx="1" fill="#38bdf8" />
            <path d="M 23 83 C 21 86, 25 86, 23 89" stroke="#38bdf8" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            {/* Etiqueta */}
            <rect x="8" y="140" width="40" height="12" rx="2" fill="#0f172a" opacity="0.8" />
            <text x="12" y="149" fontSize="7" fontWeight="bold" fill="#ffffff" letterSpacing="0.2">REFRIG.</text>
          </g>

          {/* =========================================================================
              2. COCINA / ESTUFA (4 Quemadores, Perillas y Horno de Vidrio)
             ========================================================================= */}
          <g id="cocina">
            {/* Cuerpo */}
            <rect x="58" y="52" width="48" height="104" rx="3" fill="url(#stoveGrad)" stroke="#475569" strokeWidth="1.5" />
            {/* Placa superior de quemadores */}
            <rect x="58" y="52" width="48" height="14" fill="#334155" stroke="#475569" strokeWidth="1" />
            <circle cx="68" cy="59" r="4.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
            <circle cx="80" cy="59" r="4.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
            <circle cx="94" cy="59" r="4.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
            {/* Panel de perillas */}
            <rect x="60" y="69" width="44" height="10" fill="#1e293b" />
            <circle cx="67" cy="74" r="2.5" fill="#cbd5e1" />
            <circle cx="76" cy="74" r="2.5" fill="#cbd5e1" />
            <circle cx="85" cy="74" r="2.5" fill="#cbd5e1" />
            <circle cx="94" cy="74" r="2.5" fill="#cbd5e1" />
            {/* Puerta de Horno */}
            <rect x="62" y="83" width="40" height="55" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1" />
            <rect x="66" y="90" width="32" height="35" rx="2" fill="rgba(56, 189, 248, 0.12)" stroke="#334155" strokeWidth="1" />
            <rect x="64" y="85" width="36" height="3" rx="1.5" fill="#e2e8f0" />
            {/* Etiqueta */}
            <rect x="66" y="142" width="32" height="11" rx="2" fill="#0f172a" opacity="0.8" />
            <text x="70" y="150" fontSize="7" fontWeight="bold" fill="#ffffff">COCINA</text>
          </g>

          {/* =========================================================================
              3. CAJA DE TELEVISOR (Especificación de Pulgadas: SMART TV 75" / 65")
             ========================================================================= */}
          <g id="caja-televisor">
            <rect x="112" y="28" width="68" height="128" rx="3" fill="url(#tvBoxGrad)" stroke="#8f5b2b" strokeWidth="1.5" />
            {/* Cinta de empaque vertical y horizontal */}
            <rect x="112" y="85" width="68" height="14" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
            <rect x="142" y="28" width="12" height="128" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />

            {/* Etiqueta blanca de empaque con pantalla ilustrada */}
            <rect x="116" y="34" width="60" height="78" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
            {/* Pantalla de TV en la etiqueta */}
            <rect x="120" y="38" width="52" height="32" rx="2" fill="#0f172a" stroke="#334155" strokeWidth="1" />
            <text x="128" y="58" fontSize="12" fontWeight="900" fill="#38bdf8" letterSpacing="0.2">
              {variant === '10' ? '65"' : '75"'}
            </text>

            {/* Textos de la caja de TV */}
            <text x="122" y="78" fontSize="7.5" fontWeight="900" fill="#0f172a">SMART TV</text>
            <text x="122" y="88" fontSize="6.5" fontWeight="700" fill="#2563eb">4K ULTRA HD</text>
            <text x="122" y="98" fontSize="6.5" fontWeight="bold" fill="#dc2626">↑↑ FRÁGIL</text>

            {/* Badge exterior inferior */}
            <rect x="116" y="142" width="60" height="11" rx="2" fill="#8f5b2b" />
            <text x="119" y="150" fontSize="7" fontWeight="bold" fill="#ffffff">
              {variant === '10' ? 'TV 65" (CAJA)' : 'TV 75" (CAJA)'}
            </text>
          </g>

          {/* =========================================================================
              4. SOFÁ (Solo en 20 pies, 40 pies y con Vehículo)
             ========================================================================= */}
          {(variant === '20' || variant === '40' || variant === 'withVehicle') && (
            <g id="sofa">
              {/* Respaldo alto */}
              <rect x="186" y="74" width="76" height="42" rx="6" fill="url(#sofaGrad)" stroke="#1e3a8a" strokeWidth="1.5" />
              {/* Reposabrazos izquierdo */}
              <rect x="184" y="92" width="14" height="64" rx="4" fill="#1e3a8a" stroke="#172554" strokeWidth="1" />
              {/* Reposabrazos derecho */}
              <rect x="250" y="92" width="14" height="64" rx="4" fill="#1e3a8a" stroke="#172554" strokeWidth="1" />
              {/* Cojines de asiento */}
              <rect x="198" y="116" width="25" height="40" rx="3" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1" />
              <rect x="224" y="116" width="25" height="40" rx="3" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1" />
              {/* Costuras decorativas */}
              <line x1="223" y1="78" x2="223" y2="114" stroke="#60a5fa" strokeWidth="1" strokeDasharray="3,2" />
              {/* Patas del sofá */}
              <rect x="188" y="152" width="5" height="5" fill="#78350f" />
              <rect x="254" y="152" width="5" height="5" fill="#78350f" />
              {/* Etiqueta */}
              <rect x="208" y="142" width="30" height="11" rx="2" fill="#1e3a8a" />
              <text x="214" y="150" fontSize="7" fontWeight="bold" fill="#ffffff">SOFÁ</text>
            </g>
          )}

          {/* =========================================================================
              5. CAMA / COLCHÓN PROTEGIDO (Solo en 20 pies, 40 pies y con Vehículo)
             ========================================================================= */}
          {(variant === '20' || variant === '40' || variant === 'withVehicle') && (
            <g id="cama-colchon">
              {/* Colchón parado verticalmente con plástico protector azul */}
              <rect x="268" y="24" width="52" height="132" rx="4" fill="url(#bedGrad)" stroke="#0284c7" strokeWidth="2" />
              {/* Bandas protectoras de embalaje */}
              <rect x="268" y="44" width="52" height="10" fill="rgba(2, 132, 199, 0.25)" stroke="#0284c7" strokeWidth="0.8" />
              <rect x="268" y="94" width="52" height="10" fill="rgba(2, 132, 199, 0.25)" stroke="#0284c7" strokeWidth="0.8" />
              {/* Patrón acolchado */}
              <line x1="274" y1="35" x2="314" y2="75" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="274" y1="75" x2="314" y2="35" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="274" y1="85" x2="314" y2="125" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="274" y1="125" x2="314" y2="85" stroke="#cbd5e1" strokeWidth="1" />
              {/* Etiqueta */}
              <rect x="272" y="142" width="44" height="11" rx="2" fill="#0284c7" />
              <text x="275" y="150" fontSize="6.8" fontWeight="bold" fill="#ffffff">COLCHÓN/CAMA</text>
            </g>
          )}

          {/* =========================================================================
              6. CAJAS DE MENAJE APILADAS (ROPA, COCINA, VAJILLA, FRÁGIL)
             ========================================================================= */}
          <g id="cajas-mudanza">
            {/* Si es 10 pies, las cajas van junto a la TV */}
            {variant === '10' && (
              <>
                {/* Caja 1 (Abajo) */}
                <rect x="186" y="80" width="58" height="76" rx="2" fill="url(#boxGrad1)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="186" y="108" width="58" height="12" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
                <rect x="190" y="86" width="34" height="14" rx="2" fill="#fff" />
                <text x="194" y="96" fontSize="7" fontWeight="bold" fill="#b91c1c">ROPA</text>
                {/* Caja 2 (Arriba) */}
                <rect x="190" y="24" width="52" height="54" rx="2" fill="url(#boxGrad2)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="190" y="44" width="52" height="10" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
                <rect x="194" y="30" width="42" height="12" rx="2" fill="#fff" />
                <text x="196" y="38" fontSize="6.5" fontWeight="bold" fill="#15803d">COCINA</text>
              </>
            )}

            {/* Si es 20 pies o con Vehículo, las cajas van a continuación de la cama */}
            {(variant === '20' || variant === 'withVehicle') && (
              <>
                {/* Caja Grande Inferior */}
                <rect x="326" y="70" width="60" height="86" rx="2" fill="url(#boxGrad1)" stroke="#8f5b2b" strokeWidth="1.2" />
                <rect x="326" y="105" width="60" height="12" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
                <rect x="332" y="76" width="44" height="14" rx="2" fill="#ffffff" />
                <text x="336" y="86" fontSize="7" fontWeight="bold" fill="#b91c1c">FRÁGIL</text>

                {/* Caja Mediana Inferior 2 */}
                <rect x="390" y="82" width="62" height="74" rx="2" fill="url(#boxGrad2)" stroke="#8f5b2b" strokeWidth="1.2" />
                <rect x="390" y="112" width="62" height="12" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
                <rect x="396" y="88" width="48" height="14" rx="2" fill="#ffffff" />
                <text x="400" y="98" fontSize="7" fontWeight="bold" fill="#15803d">VAJILLA</text>

                {/* Cajas Apiladas Superiores */}
                <rect x="332" y="18" width="54" height="50" rx="2" fill="url(#boxGrad2)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="332" y="38" width="54" height="10" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
                <rect x="336" y="24" width="44" height="12" rx="2" fill="#ffffff" />
                <text x="340" y="32" fontSize="6.5" fontWeight="bold" fill="#1e3a8a">LIBROS</text>

                <rect x="394" y="28" width="54" height="52" rx="2" fill="url(#boxGrad1)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="394" y="48" width="54" height="10" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
                <rect x="398" y="34" width="44" height="12" rx="2" fill="#ffffff" />
                <text x="404" y="42" fontSize="6.5" fontWeight="bold" fill="#b45309">ROPA</text>
              </>
            )}

            {/* Si es 40 pies completo, cajas y muebles adicionales llenan el resto del contenedor */}
            {variant === '40' && (
              <>
                {/* Conjunto 1 */}
                <rect x="326" y="70" width="58" height="86" rx="2" fill="url(#boxGrad1)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="326" y="105" width="58" height="12" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
                <rect x="332" y="76" width="44" height="14" rx="2" fill="#ffffff" />
                <text x="336" y="86" fontSize="7" fontWeight="bold" fill="#b91c1c">FRÁGIL</text>

                <rect x="332" y="18" width="52" height="50" rx="2" fill="url(#boxGrad2)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="332" y="38" width="52" height="10" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />

                {/* Comedor / Mueble Modular */}
                <rect x="390" y="60" width="75" height="96" rx="3" fill="#78350f" stroke="#451a03" strokeWidth="1.5" />
                <rect x="396" y="66" width="63" height="30" rx="2" fill="#92400e" stroke="#451a03" strokeWidth="1" />
                <rect x="396" y="102" width="63" height="48" rx="2" fill="#92400e" stroke="#451a03" strokeWidth="1" />
                <rect x="410" y="142" width="35" height="11" rx="2" fill="#451a03" />
                <text x="414" y="150" fontSize="7" fontWeight="bold" fill="#ffffff">MUEBLE</text>

                {/* TV 65" Adicional */}
                <rect x="472" y="35" width="60" height="121" rx="2" fill="url(#tvBoxGrad)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="476" y="42" width="52" height="28" rx="2" fill="#0f172a" />
                <text x="484" y="60" fontSize="10" fontWeight="900" fill="#38bdf8">65"</text>
                <text x="478" y="78" fontSize="7" fontWeight="bold" fill="#0f172a">TV 65"</text>

                {/* Segunda Cama */}
                <rect x="538" y="25" width="50" height="131" rx="4" fill="url(#bedGrad)" stroke="#0284c7" strokeWidth="1.5" />
                <rect x="542" y="142" width="42" height="11" rx="2" fill="#0284c7" />
                <text x="545" y="150" fontSize="6.5" fontWeight="bold" fill="#ffffff">2DA CAMA</text>

                {/* Cajas Apiladas Finales */}
                <rect x="594" y="70" width="65" height="86" rx="2" fill="url(#boxGrad2)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="594" y="105" width="65" height="12" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
                <rect x="600" y="76" width="48" height="14" rx="2" fill="#ffffff" />
                <text x="604" y="86" fontSize="7" fontWeight="bold" fill="#15803d">VAJILLA</text>

                <rect x="664" y="65" width="68" height="91" rx="2" fill="url(#boxGrad1)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="664" y="100" width="68" height="12" fill="#fef3c7" stroke="#d4c28f" strokeWidth="0.8" />
                <rect x="670" y="72" width="52" height="14" rx="2" fill="#ffffff" />
                <text x="674" y="82" fontSize="7" fontWeight="bold" fill="#b91c1c">MENAJE</text>

                <rect x="600" y="18" width="55" height="50" rx="2" fill="url(#boxGrad1)" stroke="#8f5b2b" strokeWidth="1" />
                <rect x="670" y="15" width="58" height="48" rx="2" fill="url(#boxGrad2)" stroke="#8f5b2b" strokeWidth="1" />
              </>
            )}
          </g>
        </svg>
      </div>
    );
  };

  const renderCalculation = () => {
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

    // Contenedor siempre activo: capacidad según vehículos o selección de tamaño
    const hasVehiclesToRender = vehicles.some(v => v.tipoBase === 'Vehículo' && !isNaN(parseFloat(v.largo)) && parseFloat(v.largo) > 0);

    // === CÁLCULO SOLO VEHÍCULOS (página de Vehículos, sin menaje): 40' (12.0 m) o 45' HC (13.55 m) si se pasa ===
    const CONTAINER_40_M = 12.0;   // largo interior útil de un 40'
    const CONTAINER_45_M = 13.55;  // largo interior útil de un 45' HC
    const FRONT_GAP_M = 0.10;      // separación con la pared frontal
    const BETWEEN_GAP_M = 0.33;    // separación entre vehículos (1 pie / 33 cm)
    const vehiclesInBox = vehicles
      .filter(v => v.tipoBase !== 'Camión' && !isNaN(parseFloat(v.largo)) && parseFloat(v.largo) > 0)
      .slice(0, 2)
      .map(v => ({ ...v, lenM: parseFloat(v.largo) + (v.defensa ? 0.30 : 0), altoM: parseFloat(v.alto) || 1.6 }));
    const usedM = vehiclesInBox.length
      ? FRONT_GAP_M + vehiclesInBox.reduce((s, v) => s + v.lenM, 0) + BETWEEN_GAP_M * (vehiclesInBox.length - 1)
      : 0;
    const is45Container = usedM > CONTAINER_40_M;
    const vehContainerFt = is45Container ? 45 : 40;
    const vehContainerM = is45Container ? CONTAINER_45_M : CONTAINER_40_M;
    const vehContainerName = is45Container ? "45' HC" : "40'";
    const isOverCapacity = usedM > CONTAINER_45_M;
    const fitScale = isOverCapacity ? CONTAINER_45_M / usedM : 1; // si supera incluso 45', se comprime y se avisa
    const mToPct = (m) => (m * fitScale / vehContainerM) * 88;
    const vehicleImg = (v) => (v.altoM > 1.80 || v.lenM > 5.2) ? '/pickup.jpg' : (v.altoM < 1.55 ? '/carro.jpg' : '/crossover.jpg');

    const headerLabel = isVehicleMode
      ? (hasVehiclesToRender
        ? `✓ Contenedor de ${vehContainerName} (${vehContainerM.toFixed(is45Container ? 2 : 1)} m)`
        : "Contenedor de 40' (12.0 m)")
      : hasVehiclesToRender
        ? "✓ Contenedor de 40' (Vehículo + Menaje)"
        : (containerSize === 'pallet'
          ? `✓ ${palletCount} Pallet${palletCount === 1 ? '' : 's'} (Carga Paletizada)`
          : (containerSize === '40_nor'
            ? "✓ Contenedor de 40' NOR"
            : (containerSize ? `✓ Contenedor de ${containerSize}' (Menaje de Casa)` : 'Contenedor')));

    // Dibujo del contenedor + leyenda (se usa en el panel y en el popup de zoom)
    const drawing = (
      <>
        {/* CONTENEDOR SIEMPRE DIBUJADO */}
        <div style={{ width: '100%', position: 'relative', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-color)', backgroundColor: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <img src="/contenedor.jpeg" alt="Contenedor Marítimo" style={{ width: '100%', height: 'auto', display: 'block' }} />

          {/* CASO A: CUANDO HAY VEHÍCULO -> Menaje primero (Refrigeradora, Cocina, TV 75", Sofá, Cama, Cajas) + 1 pie de distancia + Vehículo */}
          {hasVehiclesToRender ? (() => {
            const firstVeh = vehicles.find(v => v.tipoBase === 'Vehículo' && !isNaN(parseFloat(v.largo)) && parseFloat(v.largo) > 0);
            const vehLen = (parseFloat(firstVeh?.largo) || 4.6) + (firstVeh?.defensa ? 0.30 : 0);
            const vehHeight = parseFloat(firstVeh?.alto) || 1.6;
            const oneFootMeters = 0.33; // 1 pie = 33 cm

            // Menaje toma el espacio frontal restante
            const boxesLength = Math.max(2.8, 12.0 - vehLen - oneFootMeters);
            const boxesWidthPercent = (boxesLength / 12.0) * 88;

            // Separador de 1 pie de distancia
            const gapWidthPercent = (oneFootMeters / 12.0) * 88; // ~2.2%
            const gapLeftPercent = 6 + boxesWidthPercent;

            // Vehículo se posiciona después de la separación de 1 pie
            const vehicleLeftPercent = gapLeftPercent + gapWidthPercent;
            const vehicleWidthPercent = (vehLen / 12.0) * 88;

            let imgSrc = '/crossover.jpg';
            if (vehHeight > 1.80 || vehLen > 5.2) imgSrc = '/pickup.jpg';
            else if (vehHeight < 1.55) imgSrc = '/carro.jpg';

            return (
              <>
                {/* 1. Menaje de Casa Completo (PRIMERO, AL FRENTE: Refrigeradora, Cocina, TV 75", Sofá, Cama y Cajas) */}
                <HouseholdGoodsVisual
                  leftPercent="6%"
                  widthPercent={boxesWidthPercent}
                  heightPercent="66%"
                  variant="withVehicle"
                />

                {/* 2. Separación reglamentaria de 1 pie de distancia */}
                <div style={{
                  position: 'absolute',
                  bottom: '12%',
                  left: `${gapLeftPercent}%`,
                  width: `${Math.max(gapWidthPercent, 2)}%`,
                  height: '66%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderLeft: '2px dashed #f59e0b',
                  borderRight: '2px dashed #f59e0b',
                  background: 'rgba(245, 158, 11, 0.15)',
                  zIndex: 3
                }}>
                  <div style={{
                    transform: 'rotate(-90deg)',
                    whiteSpace: 'nowrap',
                    fontSize: '9px',
                    fontWeight: 800,
                    color: '#b45309',
                    letterSpacing: '0.2px'
                  }}>
                    1 pie (33 cm)
                  </div>
                </div>

                {/* 3. Vehículo (DESPUÉS DEL MENAJE Y DEL 1 PIE DE DISTANCIA) */}
                <div style={{
                  position: 'absolute',
                  bottom: '12%',
                  left: `${vehicleLeftPercent}%`,
                  width: `${vehicleWidthPercent}%`,
                  height: '65%',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  zIndex: 2
                }}>
                  <img
                    src={imgSrc}
                    alt={`Vehículo ${firstVeh?.marca || ''} ${firstVeh?.modelo || ''}`}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.3))' }}
                  />
                </div>
              </>
            );
          })() : (
            /* CASO B: SOLO MENAJE O PALLET (SIN VEHÍCULOS) */
            containerSize ? (() => {
              // Pallet estándar USA (GMA): 48" x 40" (1.22 m x 1.02 m)
              // Ancho interior contenedor: 2.35 m (92.5") -> caben 2 pallets a lo ancho (2 x 1.02 m = 2.04 m)
              // Largo interior contenedor 40': 12.03 m -> caben 10 filas de fondo (máx. 20 pallets en piso)
              const PALLETS_PER_ROW = 2;
              const MAX_ROWS_40 = 10;
              const palletRows = Math.min(MAX_ROWS_40, Math.ceil(Math.max(1, palletCount) / PALLETS_PER_ROW));
              const boxesPercent = containerSize === 'pallet'
                ? Number(((palletRows / MAX_ROWS_40) * 88).toFixed(2))
                : (containerSize === '10' ? 28 : (containerSize === '20' ? 52 : 88));
              return (
                <>
                  {containerSize === 'pallet' ? (
                    <div style={{
                      position: 'absolute',
                      bottom: '12%',
                      left: '6%',
                      width: `${boxesPercent}%`,
                      height: '58%',
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: '1px',
                      pointerEvents: 'none',
                      zIndex: 2
                    }}>
                      {Array.from({ length: palletRows }).map((_, rowIdx) => {
                        const remaining = palletCount - rowIdx * PALLETS_PER_ROW;
                        const inThisRow = Math.min(PALLETS_PER_ROW, remaining);
                        return (
                          <div key={`p-row-${rowIdx}`} style={{ width: `${100 / palletRows}%`, height: '100%', display: 'flex', alignItems: 'flex-end' }}>
                            <svg viewBox="0 0 130 148" width="100%" height="100%" preserveAspectRatio="none" style={{ filter: 'drop-shadow(1px 3px 4px rgba(0,0,0,0.3))' }}>
                              {/* 2º pallet al fondo (a lo ancho del contenedor) cuando la fila lleva 2 */}
                              {inThisRow === 2 && (
                                <g opacity="0.72">
                                  <rect x="20" y="8" width="102" height="94" rx="3" fill="#c58d55" stroke="#78350f" strokeWidth="2" />
                                  <rect x="18" y="102" width="106" height="8" rx="1" fill="#92400e" />
                                </g>
                              )}
                              {/* Pallet frontal de la fila */}
                              <rect x="8" y="22" width="50" height="46" rx="2" fill="#e5a96d" stroke="#8f5b2b" strokeWidth="2" />
                              <rect x="60" y="22" width="50" height="46" rx="2" fill="#dfa76f" stroke="#8f5b2b" strokeWidth="2" />
                              <rect x="8" y="70" width="50" height="46" rx="2" fill="#d4955a" stroke="#8f5b2b" strokeWidth="2" />
                              <rect x="60" y="70" width="50" height="46" rx="2" fill="#e8b47e" stroke="#8f5b2b" strokeWidth="2" />
                              {/* Film plástico envolviendo */}
                              <rect x="6" y="20" width="106" height="98" rx="3" fill="rgba(186, 230, 253, 0.22)" stroke="#38bdf8" strokeWidth="2" strokeDasharray="5,3" />
                              {/* Tarima de madera */}
                              <rect x="4" y="118" width="110" height="8" rx="1" fill="#b45309" stroke="#78350f" strokeWidth="1.5" />
                              <rect x="8" y="126" width="16" height="10" fill="#92400e" />
                              <rect x="51" y="126" width="16" height="10" fill="#92400e" />
                              <rect x="94" y="126" width="16" height="10" fill="#92400e" />
                              <rect x="4" y="136" width="110" height="6" rx="1" fill="#b45309" />
                              {/* Etiqueta: cuántos pallets van a lo ancho en esta fila (1x o 2x) */}
                              <rect x="26" y="56" width="66" height="26" rx="4" fill="#0f172a" opacity="0.9" />
                              <text x="59" y="74" textAnchor="middle" fontSize="16" fontWeight="900" fill="#ffffff">
                                {inThisRow === 2 ? '2×' : '1×'}
                              </text>
                            </svg>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <HouseholdGoodsVisual
                      leftPercent="6%"
                      widthPercent={boxesPercent}
                      heightPercent="68%"
                      variant={containerSize === '45' || containerSize === '40_nor' ? '40' : containerSize}
                    />
                  )}
                  {boxesPercent < 88 && (
                    <div style={{
                      position: 'absolute',
                      bottom: '12%',
                      left: `${6 + boxesPercent}%`,
                      width: `${88 - boxesPercent}%`,
                      height: '66%',
                      border: '2px dashed rgba(100, 116, 139, 0.35)',
                      background: 'rgba(100, 116, 139, 0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'rgba(71, 85, 105, 0.65)',
                      fontSize: '11px',
                      fontWeight: 700,
                      textAlign: 'center',
                      padding: '4px'
                    }}>
                      Espacio disponible en contenedor
                    </div>
                  )}
                </>
              );
            })() : (
              /* CASO C: SIN SELECCIÓN AÚN -> Invita a seleccionar */
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                background: 'rgba(15, 23, 42, 0.75)',
                color: '#ffffff',
                padding: '0.65rem 1.25rem',
                borderRadius: '8px',
                textAlign: 'center',
                fontSize: '0.85rem',
                fontWeight: 600,
                backdropFilter: 'blur(4px)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
              }}>
                👆 Selecciona una opción arriba (10, 20 o 40 Pies) o agrega un vehículo
              </div>
            )
          )}
        </div>

        {!hasVehiclesToRender && containerSize === 'pallet' && (() => {
          const filas = Math.ceil(Math.max(1, palletCount) / 2);
          const largoUsadoM = Math.min(12.0, filas * 1.22);
          return (
            <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', fontSize: '0.73rem' }}>
              <span style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)', padding: '2px 6px', borderRadius: '4px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Pallet USA 48"&times;40" (1.22&times;1.02 m)
              </span>
              <span style={{ background: 'rgba(37, 99, 235, 0.1)', border: '1px solid rgba(37, 99, 235, 0.3)', padding: '2px 6px', borderRadius: '4px', fontWeight: 700, color: 'var(--accent-color)' }}>
                2 por fila (ancho 2.35 m) · {filas} fila{filas === 1 ? '' : 's'} ({largoUsadoM.toFixed(2)} m / 12.0 m)
              </span>
            </div>
          );
        })()}

        {hasVehiclesToRender && (() => {
          const firstVeh = vehicles.find(v => v.tipoBase === 'Vehículo' && !isNaN(parseFloat(v.largo)) && parseFloat(v.largo) > 0);
          const vehLenM = (parseFloat(firstVeh?.largo) || 4.6) + (firstVeh?.defensa ? 0.30 : 0);
          const sepM = 0.33;
          const menajeM = Math.max(0, 12.0 - vehLenM - sepM);
          const vehFeet = Math.ceil(vehLenM / 0.3048);
          const menajeFeet = Math.max(0, 40 - vehFeet - 1);
          const fmtDim = (feet, m) => `${feet} pies · ${m.toFixed(2)} m (${Math.round(m * 100)} cm)`;
          return (
            <div style={{
              marginTop: '0.55rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.28rem',
              padding: '0.5rem 0.65rem',
              background: 'var(--bg-color)',
              border: '1px solid var(--border-color)',
              borderRadius: '7px',
              fontSize: '0.73rem'
            }}>
              <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.78rem', marginBottom: '1px' }}>
                Espacios
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap' }}>
                <span style={{ color: '#15803d', fontWeight: 700 }}>Menaje:</span>
                <strong style={{ color: 'var(--text-primary)' }}>{fmtDim(menajeFeet, menajeM)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap' }}>
                <span style={{ color: '#b45309', fontWeight: 700 }}>Espacio:</span>
                <strong style={{ color: 'var(--text-primary)' }}>1 pie · 0.33 m (33 cm)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap' }}>
                <span style={{ color: 'var(--accent-color)', fontWeight: 700 }}>Vehículo:</span>
                <strong style={{ color: 'var(--text-primary)' }}>{fmtDim(vehFeet, vehLenM)}</strong>
              </div>
            </div>
          );
        })()}
      </>
    );

    // === DIBUJO SOLO VEHÍCULOS (página de Vehículos, sin menaje): 40' o 45' HC ===
    const vehicleDrawing = (
      <>
        <div style={{ width: '100%', position: 'relative', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-color)', backgroundColor: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <img src="/contenedor.jpeg" alt={`Contenedor Marítimo de ${vehContainerName}`} style={{ width: '100%', height: 'auto', display: 'block' }} />

          {/* Etiqueta clara del tamaño de contenedor sobre el dibujo */}
          <div style={{
            position: 'absolute',
            top: '6px',
            right: '8px',
            background: is45Container ? 'rgba(37, 99, 235, 0.92)' : 'rgba(15, 23, 42, 0.85)',
            color: '#ffffff',
            fontSize: '10px',
            fontWeight: 800,
            padding: '2px 8px',
            borderRadius: '999px',
            letterSpacing: '0.2px',
            zIndex: 4,
            boxShadow: '0 2px 6px rgba(0,0,0,0.25)'
          }}>
            Contenedor {vehContainerName} ({vehContainerM.toFixed(is45Container ? 2 : 1)} m)
          </div>

          {vehiclesInBox.length > 0 ? (() => {
            let cursorM = FRONT_GAP_M;
            const items = [];
            vehiclesInBox.forEach((v, idx) => {
              if (idx > 0) {
                // Separación entre vehículos
                items.push(
                  <div key={`gap-${v.id}`} style={{
                    position: 'absolute', bottom: '12%', left: `${6 + mToPct(cursorM)}%`, width: `${Math.max(mToPct(BETWEEN_GAP_M), 1.5)}%`, height: '60%',
                    borderLeft: '2px dashed #f59e0b', borderRight: '2px dashed #f59e0b', background: 'rgba(245, 158, 11, 0.15)', zIndex: 3
                  }} />
                );
                cursorM += BETWEEN_GAP_M;
              }
              items.push(
                <div key={v.id} style={{
                  position: 'absolute', bottom: '12%', left: `${6 + mToPct(cursorM)}%`, width: `${mToPct(v.lenM)}%`, height: '65%',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', pointerEvents: 'none', zIndex: 2
                }}>
                  <span style={{ background: 'rgba(15, 23, 42, 0.85)', color: '#fff', fontSize: '9px', fontWeight: 800, padding: '1px 5px', borderRadius: '3px', marginBottom: '2px', whiteSpace: 'nowrap', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {idx + 1}. {`${v.marca || ''} ${v.modelo || ''}`.trim() || 'Vehículo'} · {v.lenM.toFixed(2)} m{v.llevaMercaderia ? ' 📦' : ''}
                  </span>
                  <div style={{ position: 'relative', width: '100%', maxHeight: '85%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                    <img
                      src={vehicleImg(v)}
                      alt={`Vehículo ${v.marca || ''} ${v.modelo || ''}`}
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.3))' }}
                    />
                    {/* Cajas dibujadas en la cama del pickup o en los asientos traseros/baúl */}
                    {v.llevaMercaderia && (() => {
                      const img = vehicleImg(v);
                      const isPickup = img === '/pickup.jpg';
                      const isSedan = img === '/carro.jpg';
                      const boxPos = isPickup
                        ? { left: '66%', bottom: '47%', width: '28%' }   // Cama trasera del pickup
                        : isSedan
                        ? { left: '56%', bottom: '42%', width: '27%' }   // Asientos de atrás / baúl del sedán
                        : { left: '57%', bottom: '44%', width: '28%' };  // Asientos de atrás / carga del SUV
                      return (
                        <svg
                          viewBox="0 0 120 60"
                          style={{
                            position: 'absolute',
                            bottom: boxPos.bottom,
                            left: boxPos.left,
                            width: boxPos.width,
                            height: 'auto',
                            filter: 'drop-shadow(1px 2px 3px rgba(0,0,0,0.45))',
                            zIndex: 4
                          }}
                        >
                          {/* Caja trasera izquierda */}
                          <rect x="6" y="18" width="38" height="36" rx="3" fill="#e5a96d" stroke="#78350f" strokeWidth="2.5" />
                          <rect x="6" y="32" width="38" height="7" fill="#fef3c7" />
                          {/* Caja trasera derecha */}
                          <rect x="46" y="14" width="42" height="40" rx="3" fill="#d99452" stroke="#78350f" strokeWidth="2.5" />
                          <rect x="46" y="30" width="42" height="7" fill="#fef3c7" />
                          {/* Caja superior apilada */}
                          <rect x="26" y="2" width="36" height="22" rx="3" fill="#f0bc82" stroke="#78350f" strokeWidth="2.2" />
                          <rect x="26" y="10" width="36" height="5" fill="#fef3c7" />
                          {/* Caja derecha pequeña */}
                          <rect x="86" y="26" width="28" height="28" rx="3" fill="#e5a96d" stroke="#78350f" strokeWidth="2.2" />
                          <rect x="86" y="37" width="28" height="5" fill="#fef3c7" />
                        </svg>
                      );
                    })()}
                  </div>
                </div>
              );
              cursorM += v.lenM;
            });
            return items;
          })() : (
            <div style={{
              position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'rgba(15, 23, 42, 0.75)', color: '#ffffff',
              padding: '0.65rem 1.25rem', borderRadius: '8px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, backdropFilter: 'blur(4px)', boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
            }}>
              🚗 Agrega un vehículo (con su largo) para verlo dentro del contenedor
            </div>
          )}
        </div>

        <div style={{ marginTop: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.76rem' }}>
          <span style={{
            background: is45Container ? 'rgba(37, 99, 235, 0.12)' : 'rgba(22, 163, 74, 0.12)',
            color: is45Container ? '#2563eb' : '#16a34a',
            border: is45Container ? '1px solid rgba(37, 99, 235, 0.35)' : '1px solid rgba(22, 163, 74, 0.35)',
            padding: '2px 7px',
            borderRadius: '4px',
            fontWeight: 800
          }}>
            📦 Tamaño: Contenedor {vehContainerFt} pies {is45Container ? 'HC ' : ''}({vehContainerM.toFixed(is45Container ? 2 : 1)} m)
          </span>
          <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>Espacio usado:</span>
          <span style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
            {usedM.toFixed(2)} m de {vehContainerM.toFixed(is45Container ? 2 : 1)} m
          </span>
          {vehiclesInBox.length > 1 && (
            <span style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
              ↔ 1 pie (33 cm) entre vehículos
            </span>
          )}
        </div>
        {is45Container && !isOverCapacity && (
          <p style={{ color: '#2563eb', fontSize: '0.82rem', margin: '0.5rem 0 0 0', fontWeight: 600 }}>
            ℹ Al superar los 12.0 m de un contenedor de 40', se asignó automáticamente un <strong>Contenedor de 45' HC (13.55 m)</strong>.
          </p>
        )}
        {isOverCapacity && (
          <p style={{ color: '#ef4444', fontSize: '0.85rem', margin: '0.5rem 0 0 0', fontWeight: 600 }}>
            ⚠ Los vehículos suman {usedM.toFixed(2)} m y superan incluso un contenedor de 45' HC ({CONTAINER_45_M} m).
          </p>
        )}
      </>
    );
    const visualContent = isVehicleMode ? vehicleDrawing : drawing;

    return (
      <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: 'var(--panel-bg)', borderRadius: '6px', border: '1px solid var(--accent-color)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Box size={16} color="var(--accent-color)" /> Visualizador de Contenedor
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#3fb950' }}>{headerLabel}</span>
            <button
              onClick={() => setIsVisualizerZoomed(true)}
              title="Ver en grande"
              style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid var(--accent-color)', background: 'var(--bg-color)', color: 'var(--accent-color)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, flexShrink: 0 }}
            >
              <Maximize2 size={14} /> Zoom
            </button>
          </div>
        </div>

        {hasCamion && (
          <div style={{ padding: '0.5rem', background: 'rgba(218, 165, 32, 0.1)', borderLeft: '3px solid #daa520', color: 'var(--text-primary)', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
            <strong>Ro-Ro:</strong> {vehicles.filter(v => v.tipoBase === 'Camión').length} camión(es) viajan Ro-Ro.
          </div>
        )}

        {visualContent}

        {isMissingLengths && (
          <p style={{ color: '#ef4444', fontSize: '0.85rem', margin: '0.5rem 0 0 0' }}>Faltan medidas de largo en algunos vehículos.</p>
        )}
        {/* POPUP DE ZOOM: muestra el visualizador en grande */}
        {isVisualizerZoomed && createPortal(
          <div
            onClick={() => setIsVisualizerZoomed(false)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.8)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(3px)' }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{ width: 'min(1200px, 96vw)', maxHeight: '94vh', overflowY: 'auto', background: 'var(--panel-bg)', color: 'var(--text-primary)', borderRadius: '12px', padding: '1rem 1.25rem 1.25rem', boxShadow: '0 20px 50px rgba(0,0,0,0.45)', border: '1px solid var(--border-color)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Box size={18} color="var(--accent-color)" /> Visualizador de Contenedor
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#3fb950', marginLeft: '0.5rem' }}>{headerLabel}</span>
                </h3>
                <button
                  onClick={() => setIsVisualizerZoomed(false)}
                  title="Cerrar (Esc)"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)', cursor: 'pointer', flexShrink: 0 }}
                >
                  <X size={18} />
                </button>
              </div>
              {visualContent}
            </div>
          </div>,
          document.body
        )}
      </div>
    );
  };

  // === EVENTOS DE UBICACIÓN (YARDAS DE PROVEEDORES EN CONTENEDORES Y VEHÍCULOS) ===
  const fetchClosestPorts = async (lat, lon) => {
    const seq = ++portsSeqRef.current;
    setClosestPorts([]);
    setLandRoute(null);
    setYardQuoteResults(null);
    setOriginCoords({ lat, lon });

    // Consultamos las yardas habilitadas de proveedores habilitados (misma política en Contenedores y Vehículos)
    if (true) {
      setLoadingPorts(true);
      const ctrlList = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const listTimer = ctrlList ? setTimeout(() => ctrlList.abort(), 8000) : null;
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/v1/proveedores-yardas/cercanas?lat=${lat}&lng=${lon}`,
          ctrlList ? { signal: ctrlList.signal } : undefined
        );
        if (seq !== portsSeqRef.current) return;
        if (res.ok) {
          const json = await res.json();
          if (seq !== portsSeqRef.current) return;
          if (json.cargos) {
            setCargosConfig(prev => ({ ...prev, ...json.cargos }));
          }
          const yardas = json.success && Array.isArray(json.data) ? json.data : [];
          rawYardsRef.current = yardas;

          // 1) Pre-filtrar PRIMERO con la distancia instantánea (evita consultar OSRM para las 7 yardas y acelera >5x)
          const viablesIniciales = filtrarYardasViables(yardas);
          const formatEstDuration = (miles) => {
            if (!miles || miles <= 0) return '—';
            const totalMin = Math.max(10, Math.round((miles / 55) * 60));
            const h = Math.floor(totalMin / 60);
            const m = totalMin % 60;
            return h > 0 ? `${h} h ${m} min` : `${m} min`;
          };

          // 2) Mostrar resultados INMEDIATAMENTE al usuario sin bloquear esperando OSRM
          const instantYardas = viablesIniciales.map((y, idx) => {
            const estMiles = y.distance_miles ? Number((Number(y.distance_miles) * 1.18).toFixed(1)) : y.distance_miles;
            return {
              ...y,
              isYard: true,
              unlocode: `YRD_${y.id}`,
              name: `${y.nombre}${y.codigo_estado ? `, ${y.codigo_estado}` : ''}`,
              distance_miles: estMiles,
              duration_minutes: estMiles ? Math.round((estMiles / 55) * 60) : null,
              duration_formatted: formatEstDuration(estMiles),
              geometry: null,
              selected: idx === 0
            };
          });
          setClosestPorts(instantYardas);
          if (onClosestPortsFound) onClosestPortsFound(instantYardas);
          setLoadingPorts(false);

          // 3) Enriquecer en segundo plano con ruta vial exacta (timeout corto de 3.5s) SOLO para las 1-2 yardas viables
          Promise.all(instantYardas.map(async (y) => {
            const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
            try {
              const routeRes = await fetch(
                `${API_BASE_URL}/api/v1/routes/driving?originLat=${lat}&originLng=${lon}&destinationLat=${y.latitude}&destinationLng=${y.longitude}`,
                ctrl ? { signal: ctrl.signal } : undefined
              );
              if (routeRes.ok) {
                const routeData = await routeRes.json();
                if (routeData.success) {
                  return {
                    ...y,
                    distance_miles: routeData.distance_miles,
                    duration_minutes: routeData.duration_minutes,
                    duration_formatted: routeData.duration_formatted,
                    geometry: routeData.geometry
                  };
                }
              }
            } catch {
              // Mantener estimado instantáneo si OSRM tarda más de 3.5s
            } finally {
              if (timer) clearTimeout(timer);
            }
            return y;
          })).then((enriched) => {
            if (seq !== portsSeqRef.current) return;
            const reordered = [...enriched]
              .sort((a, b) => (a.distance_miles ?? 99999) - (b.distance_miles ?? 99999))
              .map((y, idx) => ({ ...y, selected: idx === 0 }));
            setClosestPorts(reordered);
            if (onClosestPortsFound) onClosestPortsFound(reordered);
          }).catch(() => {});
        }
      } catch (e) {
        console.error('Error fetching enabled yards:', e);
      } finally {
        if (listTimer) clearTimeout(listTimer);
        if (seq === portsSeqRef.current) setLoadingPorts(false);
      }
      return;
    }

    if (!ENABLE_PORTS) {
      setLoadingPorts(false);
      if (onClosestPortsFound) onClosestPortsFound([]);
      return;
    }
    setLoadingPorts(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/referential/closest-ports?lat=${lat}&lng=${lon}&carrierId=5&limit=3`);
      if (res.ok) {
        const data = await res.json();

        // Fetch driving routes for each port
        const portsWithRoutes = await Promise.all(data.map(async (port) => {
          try {
            const routeRes = await fetch(`${API_BASE_URL}/api/v1/routes/driving?originLat=${lat}&originLng=${lon}&destinationLat=${port.latitude}&destinationLng=${port.longitude}`);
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
          } catch (routeErr) {
            console.error(`Error fetching driving route for port ${port.unlocode}:`, routeErr);
          }
          return port; // fallback to straight-line if route fails
        }));

        // Sort by road distance
        portsWithRoutes.sort((a, b) => (a.distance_miles || 9999) - (b.distance_miles || 9999));

        let viablePorts = portsWithRoutes;
        if (portsWithRoutes.length > 0) {
          const minDist = portsWithRoutes[0].distance_miles || 0;
          // Filtrar puertos si su distancia es más del doble, con un margen de 50 millas
          viablePorts = portsWithRoutes.filter(p => p.distance_miles <= Math.max(minDist * 2, minDist + 50));
        }

        setClosestPorts(viablePorts);
        if (onClosestPortsFound) {
          onClosestPortsFound(viablePorts);
        }
      }
    } catch (e) {
      console.error("Error fetching closest ports:", e);
    } finally {
      setLoadingPorts(false);
    }
  };

  const calculateLandRoute = async () => {
    if (!originCoords) return;
    setLoadingLandRoute(true);
    try {
      const destLat = 13.7025;
      const destLon = -89.1086;

      const routeRes = await fetch(`${API_BASE_URL}/api/v1/routes/driving?originLat=${originCoords.lat}&originLng=${originCoords.lon}&destinationLat=${destLat}&destinationLng=${destLon}`);
      if (routeRes.ok) {
        const routeData = await routeRes.json();
        if (routeData.success) {
          const days = Math.ceil(routeData.distance_miles / 500); // 500 millas diarias promedio aprox
          setLandRoute({
            distance_miles: routeData.distance_miles,
            duration_formatted: routeData.duration_formatted,
            days: days,
            geometry: routeData.geometry
          });

          if (onClosestPortsFound) {
            const updatedPorts = closestPorts.map(p => ({ ...p, selected: false }));
            const elSalvadorPort = {
              id: 'SVSAL',
              unlocode: 'SVSAL',
              name: 'Aduana San Bartolo',
              latitude: destLat,
              longitude: destLon,
              distance_miles: routeData.distance_miles,
              duration_formatted: routeData.duration_formatted,
              geometry: routeData.geometry,
              selected: true,
              isDirectTerrestrial: true
            };
            onClosestPortsFound([...updatedPorts, elSalvadorPort]);
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingLandRoute(false);
    }
  };

  // Estados de USA con código ZIP y coordenadas de su ciudad principal (autocompleta ZIP si la dirección está vacía)
  const US_STATES_MAIN_ZIP = [
    { abbr: 'AL', name: 'Alabama', zip: '35203', city: 'Birmingham', lat: 33.5186, lon: -86.8104 },
    { abbr: 'AK', name: 'Alaska', zip: '99501', city: 'Anchorage', lat: 61.2181, lon: -149.9003 },
    { abbr: 'AZ', name: 'Arizona', zip: '85004', city: 'Phoenix', lat: 33.4484, lon: -112.0740 },
    { abbr: 'AR', name: 'Arkansas', zip: '72201', city: 'Little Rock', lat: 34.7465, lon: -92.2896 },
    { abbr: 'CA', name: 'California', zip: '90012', city: 'Los Angeles', lat: 34.0522, lon: -118.2437 },
    { abbr: 'CO', name: 'Colorado', zip: '80202', city: 'Denver', lat: 39.7392, lon: -104.9903 },
    { abbr: 'CT', name: 'Connecticut', zip: '06604', city: 'Bridgeport', lat: 41.1865, lon: -73.1952 },
    { abbr: 'DE', name: 'Delaware', zip: '19801', city: 'Wilmington', lat: 39.7391, lon: -75.5398 },
    { abbr: 'DC', name: 'District of Columbia', zip: '20001', city: 'Washington', lat: 38.9072, lon: -77.0369 },
    { abbr: 'FL', name: 'Florida', zip: '33130', city: 'Miami', lat: 25.7617, lon: -80.1918 },
    { abbr: 'GA', name: 'Georgia', zip: '30303', city: 'Atlanta', lat: 33.7490, lon: -84.3880 },
    { abbr: 'HI', name: 'Hawaii', zip: '96813', city: 'Honolulu', lat: 21.3069, lon: -157.8583 },
    { abbr: 'ID', name: 'Idaho', zip: '83702', city: 'Boise', lat: 43.6150, lon: -116.2023 },
    { abbr: 'IL', name: 'Illinois', zip: '60601', city: 'Chicago', lat: 41.8781, lon: -87.6298 },
    { abbr: 'IN', name: 'Indiana', zip: '46204', city: 'Indianapolis', lat: 39.7684, lon: -86.1581 },
    { abbr: 'IA', name: 'Iowa', zip: '50309', city: 'Des Moines', lat: 41.5868, lon: -93.6250 },
    { abbr: 'KS', name: 'Kansas', zip: '67202', city: 'Wichita', lat: 37.6872, lon: -97.3301 },
    { abbr: 'KY', name: 'Kentucky', zip: '40202', city: 'Louisville', lat: 38.2527, lon: -85.7585 },
    { abbr: 'LA', name: 'Louisiana', zip: '70112', city: 'New Orleans', lat: 29.9511, lon: -90.0715 },
    { abbr: 'ME', name: 'Maine', zip: '04101', city: 'Portland', lat: 43.6591, lon: -70.2568 },
    { abbr: 'MD', name: 'Maryland', zip: '21201', city: 'Baltimore', lat: 39.2904, lon: -76.6122 },
    { abbr: 'MA', name: 'Massachusetts', zip: '02108', city: 'Boston', lat: 42.3601, lon: -71.0589 },
    { abbr: 'MI', name: 'Michigan', zip: '48226', city: 'Detroit', lat: 42.3314, lon: -83.0458 },
    { abbr: 'MN', name: 'Minnesota', zip: '55401', city: 'Minneapolis', lat: 44.9778, lon: -93.2650 },
    { abbr: 'MS', name: 'Mississippi', zip: '39201', city: 'Jackson', lat: 32.2988, lon: -90.1848 },
    { abbr: 'MO', name: 'Missouri', zip: '64106', city: 'Kansas City', lat: 39.0997, lon: -94.5786 },
    { abbr: 'MT', name: 'Montana', zip: '59101', city: 'Billings', lat: 45.7833, lon: -108.5007 },
    { abbr: 'NE', name: 'Nebraska', zip: '68102', city: 'Omaha', lat: 41.2565, lon: -95.9345 },
    { abbr: 'NV', name: 'Nevada', zip: '89101', city: 'Las Vegas', lat: 36.1699, lon: -115.1398 },
    { abbr: 'NH', name: 'New Hampshire', zip: '03101', city: 'Manchester', lat: 42.9956, lon: -71.4548 },
    { abbr: 'NJ', name: 'New Jersey', zip: '07102', city: 'Newark', lat: 40.7357, lon: -74.1724 },
    { abbr: 'NM', name: 'New Mexico', zip: '87102', city: 'Albuquerque', lat: 35.0844, lon: -106.6504 },
    { abbr: 'NY', name: 'New York', zip: '10001', city: 'New York', lat: 40.7128, lon: -74.0060 },
    { abbr: 'NC', name: 'North Carolina', zip: '28202', city: 'Charlotte', lat: 35.2271, lon: -80.8431 },
    { abbr: 'ND', name: 'North Dakota', zip: '58102', city: 'Fargo', lat: 46.8772, lon: -96.7898 },
    { abbr: 'OH', name: 'Ohio', zip: '43215', city: 'Columbus', lat: 39.9612, lon: -82.9988 },
    { abbr: 'OK', name: 'Oklahoma', zip: '73102', city: 'Oklahoma City', lat: 35.4676, lon: -97.5164 },
    { abbr: 'OR', name: 'Oregon', zip: '97204', city: 'Portland', lat: 45.5152, lon: -122.6784 },
    { abbr: 'PA', name: 'Pennsylvania', zip: '19102', city: 'Philadelphia', lat: 39.9526, lon: -75.1652 },
    { abbr: 'RI', name: 'Rhode Island', zip: '02903', city: 'Providence', lat: 41.8240, lon: -71.4128 },
    { abbr: 'SC', name: 'South Carolina', zip: '29401', city: 'Charleston', lat: 32.7765, lon: -79.9311 },
    { abbr: 'SD', name: 'South Dakota', zip: '57104', city: 'Sioux Falls', lat: 43.5460, lon: -96.7313 },
    { abbr: 'TN', name: 'Tennessee', zip: '37219', city: 'Nashville', lat: 36.1627, lon: -86.7816 },
    { abbr: 'TX', name: 'Texas', zip: '77002', city: 'Houston', lat: 29.7604, lon: -95.3698 },
    { abbr: 'UT', name: 'Utah', zip: '84101', city: 'Salt Lake City', lat: 40.7608, lon: -111.8910 },
    { abbr: 'VT', name: 'Vermont', zip: '05401', city: 'Burlington', lat: 44.4759, lon: -73.2121 },
    { abbr: 'VA', name: 'Virginia', zip: '23451', city: 'Virginia Beach', lat: 36.8529, lon: -75.9780 },
    { abbr: 'WA', name: 'Washington', zip: '98101', city: 'Seattle', lat: 47.6062, lon: -122.3321 },
    { abbr: 'WV', name: 'West Virginia', zip: '25301', city: 'Charleston', lat: 38.3498, lon: -81.6326 },
    { abbr: 'WI', name: 'Wisconsin', zip: '53202', city: 'Milwaukee', lat: 43.0389, lon: -87.9065 },
    { abbr: 'WY', name: 'Wyoming', zip: '82001', city: 'Cheyenne', lat: 41.1400, lon: -104.8202 }
  ];

  const resolveZipCode = async (rawValue, fallbackStateInfo = null) => {
    const value = String(rawValue || '').toUpperCase();
    setZipCode(value);
    const trimmed = value.trim();

    if (/^\d{5}$/.test(trimmed)) {
      const seq = ++zipSeqRef.current;
      setLoadingZip(true);
      setResolvedLocation(null);
      setPossibleStates([]);
      try {
        let resolved = null;
        // Intento 1: Zippopotam (timeout corto de 4s para evitar quedarse pegado)
        const ctrlZip = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const zipTimer = ctrlZip ? setTimeout(() => ctrlZip.abort(), 4000) : null;
        try {
          const response = await fetch(`https://api.zippopotam.us/us/${trimmed}`, ctrlZip ? { signal: ctrlZip.signal } : undefined);
          if (response.ok) {
            const data = await response.json();
            const place = data?.places?.[0];
            if (place) {
              resolved = {
                cityName: place['place name'],
                stateAbbr: place['state abbreviation'],
                lat: parseFloat(place['latitude']),
                lon: parseFloat(place['longitude'])
              };
            }
          }
        } catch (err) {
          console.warn('Zippopotam timeout/error, usando respaldo:', err?.message || err);
        } finally {
          if (zipTimer) clearTimeout(zipTimer);
        }

        // Intento 2 (respaldo): Nominatim postalcode (timeout 4s)
        if (!resolved && seq === zipSeqRef.current) {
          const ctrlNom = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const nomTimer = ctrlNom ? setTimeout(() => ctrlNom.abort(), 4000) : null;
          try {
            const nomRes = await fetch(
              `https://nominatim.openstreetmap.org/search?postalcode=${trimmed}&country=US&format=json&addressdetails=1&limit=1`,
              ctrlNom ? { signal: ctrlNom.signal } : undefined
            );
            if (nomRes.ok) {
              const nomData = await nomRes.json();
              const item = Array.isArray(nomData) ? nomData[0] : null;
              if (item && item.lat && item.lon) {
                const stName = item.address?.state || '';
                const stMatch = US_STATES_MAIN_ZIP.find((s) => s.name.toLowerCase() === stName.toLowerCase());
                resolved = {
                  cityName: item.address?.city || item.address?.town || item.address?.village || item.address?.county || trimmed,
                  stateAbbr: stMatch ? stMatch.abbr : (item.address?.['ISO3166-2-lvl4']?.replace('US-', '') || stName),
                  lat: parseFloat(item.lat),
                  lon: parseFloat(item.lon)
                };
              }
            }
          } catch (err) {
            console.warn('Nominatim postalcode fallback error:', err?.message || err);
          } finally {
            if (nomTimer) clearTimeout(nomTimer);
          }
        }

        if (seq !== zipSeqRef.current) return;

        if (resolved && !isNaN(resolved.lat) && !isNaN(resolved.lon)) {
          setCity(resolved.cityName);
          setState(resolved.stateAbbr);
          setIsZipResolved(true);
          setResolvedLocation(`${resolved.cityName}, ${resolved.stateAbbr}`);

          fetchClosestPorts(resolved.lat, resolved.lon);

          if (onLocationFound) {
            onLocationFound({ city: resolved.cityName, state: resolved.stateAbbr, lat: resolved.lat, lon: resolved.lon });
          }
          return;
        }
      } catch (error) {
        console.error('Error al buscar el ZIP:', error);
      } finally {
        if (seq === zipSeqRef.current) setLoadingZip(false);
      }

      if (fallbackStateInfo) {
        setCity(fallbackStateInfo.city);
        setState(fallbackStateInfo.abbr);
        setIsZipResolved(true);
        setResolvedLocation(`${fallbackStateInfo.city}, ${fallbackStateInfo.abbr}`);
        fetchClosestPorts(fallbackStateInfo.lat, fallbackStateInfo.lon);
        if (onLocationFound) {
          onLocationFound({
            city: fallbackStateInfo.city,
            state: fallbackStateInfo.abbr,
            lat: fallbackStateInfo.lat,
            lon: fallbackStateInfo.lon
          });
        }
      } else {
        setIsZipResolved(false);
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

  const handleZipChange = async (e) => {
    await resolveZipCode(e.target.value);
  };

  const handleUsStateDropdownChange = async (e) => {
    const abbr = e.target.value;
    if (!abbr) {
      setState('');
      return;
    }
    const stInfo = US_STATES_MAIN_ZIP.find((s) => s.abbr === abbr);
    setState(abbr);
    // Si la dirección (ZIP y ciudad) está en blanco, autocompletar con el ZIP de la ciudad principal del estado
    if (stInfo && !zipCode.trim() && !city.trim()) {
      await resolveZipCode(stInfo.zip, stInfo);
    }
  };

  // Si el usuario hace clic en un estado del mapa de USA y el ZIP y la ciudad están en blanco,
  // autocompletar el ZIP de la ciudad principal del estado, la ciudad y el estado automáticamente.
  useEffect(() => {
    if (!mapSelectedState || !mapSelectedState.name) return;
    if (zipCode.trim() || city.trim()) return;
    const targetName = String(mapSelectedState.name).trim().toLowerCase();
    const stInfo = US_STATES_MAIN_ZIP.find(
      (s) => s.name.toLowerCase() === targetName || s.abbr.toLowerCase() === targetName
    );
    if (!stInfo) return;
    resolveZipCode(stInfo.zip, stInfo);
  }, [mapSelectedState]);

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

      {/* LOGO FIJO (solo escritorio; oculto en celular para aprovechar espacio) */}
      {!isMobile && (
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
          <img src="/logo-sansalvador-logistics.jpg" alt="San Salvador Logistics" style={{
            width: '100%',
            maxWidth: '320px',
            height: 'auto',
            borderRadius: '8px',
            objectFit: 'contain',
            display: 'block',
            transition: 'width 0.3s ease'
          }} />
        </div>
      )}

      {/* Sección 0: Cliente (oculta por ahora: SHOW_CLIENT_SECTION) */}
      {SHOW_CLIENT_SECTION && (<>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={20} color="var(--accent-color)" />
              <h2 style={{ fontSize: '1.1rem', margin: 0, fontWeight: 600 }}>Cliente</h2>
            </div>
            <button
              onClick={() => {
                setBackupClient({ clientName, telefono, dui, estatusMigratorio, ubicacionActual, contactoAlternoNombre, contactoAlternoTelefono, usaTercero, nombreTercero, parentescoTercero, usaCuarto, nombreCuarto, parentescoCuarto, fechaCotizacion, tipoContenedor });
                setIsClientModalOpen(true);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', background: 'var(--bg-color)', border: '1px solid var(--accent-color)', color: 'var(--accent-color)', padding: '0.2rem 0.5rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}>
              {clientName || dui ? 'Editar' : <><Plus size={14} /> Agregar</>}
            </button>
          </div>

          {clientName || dui ? (
            <div
              onClick={() => {
                setBackupClient({ clientName, telefono, dui, estatusMigratorio, ubicacionActual, contactoAlternoNombre, contactoAlternoTelefono, usaTercero, nombreTercero, parentescoTercero, usaCuarto, nombreCuarto, parentescoCuarto, fechaCotizacion, tipoContenedor });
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
              {tipoContenedor && (
                <div style={{ fontSize: '0.85rem', color: 'var(--accent-color)', fontWeight: 500 }}>
                  📦 Desea contenedor de {tipoContenedor === '20 o 40' ? "20' o 40'" : tipoContenedor + "'"}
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
      </>)}

      {/* BARRA DE PASOS (TABS) - CONTENEDORES (4 pasos) Y VEHÍCULOS (3 pasos) */}
      {(() => {
        const hasContainerDest = containerDestCode === 'SV'
          ? Boolean(svDepartamento && svMunicipio && svDistrito)
          : Boolean(containerDestCode);
        const step1Done = Boolean(
          resolvedLocation ||
          /^\d{5}$/.test((zipCode || '').trim()) ||
          ((city || '').trim() && (state || '').trim())
        ) && (isVehicleMode ? Boolean(selectedDestCountry) : hasContainerDest);
        const step2Done = Boolean(containerSize);
        const step3Done = vehicles.length > 0;
        const step4Done = Boolean(yardQuoteResults && yardQuoteResults.yardas && yardQuoteResults.yardas.length > 0);
        const tabs = isVehicleMode
          ? [
            { step: 1, num: 1, label: 'Ubicación', done: step1Done },
            { step: 3, num: 2, label: 'Vehículos', done: step3Done },
            { step: 4, num: 3, label: 'Cotizar', done: step4Done }
          ]
          : [
            { step: 1, num: 1, label: 'Ubicación', done: step1Done },
            { step: 2, num: 2, label: 'Espacio', done: step2Done },
            { step: 3, num: 3, label: 'Vehículo', done: step3Done },
            { step: 4, num: 4, label: 'Cotizar', done: step4Done }
          ];
        return (
          <div style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${tabs.length}, 1fr)`,
            gap: '4px',
            background: 'var(--bg-color)',
            padding: '4px',
            borderRadius: '10px',
            border: '1px solid var(--border-color)',
            marginBottom: '0.35rem'
          }}>
            {tabs.map((t) => {
              const isActive = containerStep === t.step;
              const isTabBlocked =
                (!step1Done && t.step !== 1) ||
                (isVehicleMode && t.step === 4 && vehicles.length === 0);
              return (
                <button
                  key={t.step}
                  type="button"
                  disabled={isTabBlocked}
                  onClick={() => {
                    if (!isTabBlocked) {
                      if (t.step === 4) {
                        handleGoToCotizarStep();
                      } else {
                        setContainerStep(t.step);
                      }
                    }
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '2px',
                    padding: '0.42rem 0.2rem',
                    borderRadius: '7px',
                    border: isActive ? '1.5px solid var(--accent-color)' : '1px solid transparent',
                    background: isActive ? 'rgba(37, 99, 235, 0.14)' : 'transparent',
                    color: isActive ? 'var(--accent-color)' : 'var(--text-secondary)',
                    cursor: isTabBlocked ? 'not-allowed' : 'pointer',
                    opacity: isTabBlocked ? 0.45 : 1,
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    background: isActive ? 'var(--accent-color)' : (t.done ? '#16a34a' : 'var(--border-color)'),
                    color: (isActive || t.done) ? '#ffffff' : 'var(--text-secondary)'
                  }}>
                    {t.done && !isActive ? '✓' : t.num}
                  </span>
                  <span style={{ fontSize: '0.7rem', fontWeight: isActive ? 800 : 600, whiteSpace: 'nowrap' }}>
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
        );
      })()}

      {/* Sección 1: Ubicación (Tab 1) */}
      {containerStep === 1 && (() => {
        const isClientValid = Boolean(clientName);

        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MapPin size={16} color="var(--accent-color)" />
                <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Enviar desde (USA)
                </span>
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {/* ZIP Code */}
                  <div style={{ position: 'relative' }}>
                    <MapPin size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                    <input
                      type="text"
                      maxLength={5}
                      value={zipCode}
                      onChange={handleZipChange}
                      style={inputStyle}
                      placeholder="Código ZIP"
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

                    {/* State (solo lectura — se llena al digitar ZIP o tocar un estado en el mapa) */}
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
                <span>Detectado: <strong>{resolvedLocation}{zipCode ? ` · ZIP ${zipCode}` : ''}</strong></span>
              </div>
            )}
          </div>
        );
      })()}

      <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0' }} />

      {/* Destino del Contenedor (solo en pantalla de Contenedores, Tab 1) */}
      {!isVehicleMode && containerStep === 1 && (() => {
        const distritosConMunicipio = svDepartamento && EL_SALVADOR_GEO[svDepartamento]
          ? Object.entries(EL_SALVADOR_GEO[svDepartamento])
              .flatMap(([municipio, distritos]) => distritos.map((distrito) => ({ distrito, municipio })))
              .sort((a, b) => a.distrito.localeCompare(b.distrito, 'es'))
          : [];
        const selectStyle = {
          width: '100%',
          padding: '0.52rem 0.65rem',
          borderRadius: '7px',
          border: '1px solid var(--border-color)',
          background: 'var(--bg-color)',
          color: 'var(--text-primary)',
          fontSize: '0.84rem',
          fontWeight: 600,
          outline: 'none'
        };
        const handleSelectContainerDest = (codigo) => {
          setContainerDestCode(codigo);
          if (codigo !== 'SV') {
            setSvDepartamento('');
            setSvMunicipio('');
            setSvDistrito('');
            setSvAduanaRoute(null);
          }
          const allowedByDest = {
            SV: ['pallet', '10', '20', '40'],
            GT_CITY: ['pallet', '10', '20', '40', '45'],
            GT_PB: ['40', '40_nor', '45']
          };
          const allowed = allowedByDest[codigo] || ['pallet', '10', '20', '40'];
          if (containerSize && !allowed.includes(containerSize)) {
            setContainerSize('');
          }
        };
        return (
          <div style={{
            padding: '0.65rem 0.75rem',
            background: 'var(--panel-bg)',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
            marginTop: '0.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <MapPin size={16} color="var(--accent-color)" />
              <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Enviar a (Destino)
              </span>
            </div>

            {/* Lista desplegable de Destino (El Salvador, Ciudad de Guatemala, Puerto Barrios) */}
            <select
              value={containerDestCode}
              onChange={(e) => handleSelectContainerDest(e.target.value)}
              style={selectStyle}
            >
              <option value="">Selecciona destino...</option>
              {CONTAINER_DESTINATIONS.map((dest) => (
                <option key={dest.codigo} value={dest.codigo}>
                  {dest.nombre}
                </option>
              ))}
            </select>

            {/* Solo para El Salvador: Departamento -> Distrito (y autocompleta Municipio) + ruta desde Aduana San Bartolo */}
            {containerDestCode === 'SV' && (
              <>
                <select
                  value={svDepartamento}
                  onChange={(e) => {
                    setSvDepartamento(e.target.value);
                    setSvMunicipio('');
                    setSvDistrito('');
                    setSvAduanaRoute(null);
                  }}
                  style={selectStyle}
                >
                  <option value="">Selecciona Departamento...</option>
                  {EL_SALVADOR_DEPARTAMENTOS.map((dep) => (
                    <option key={dep} value={dep}>{dep}</option>
                  ))}
                </select>

                <select
                  value={svDistrito}
                  disabled={!svDepartamento}
                  onChange={(e) => {
                    const dist = e.target.value;
                    const match = distritosConMunicipio.find((item) => item.distrito === dist);
                    setSvDistrito(dist);
                    setSvMunicipio(match ? match.municipio : '');
                    if (!dist) setSvAduanaRoute(null);
                  }}
                  style={{ ...selectStyle, opacity: svDepartamento ? 1 : 0.55 }}
                >
                  <option value="">Selecciona Distrito...</option>
                  {distritosConMunicipio.map((item) => (
                    <option key={`${item.municipio}-${item.distrito}`} value={item.distrito}>
                      {item.distrito}
                    </option>
                  ))}
                </select>

                {svMunicipio && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.42rem 0.65rem',
                    borderRadius: '7px',
                    background: 'rgba(37, 99, 235, 0.07)',
                    border: '1px solid rgba(37, 99, 235, 0.22)',
                    fontSize: '0.78rem'
                  }}>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Municipio:</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{svMunicipio}</strong>
                  </div>
                )}

                {loadingSvRoute && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.78rem', color: 'var(--accent-color)', fontWeight: 600 }}>
                    <Loader2 size={14} className="spin-animation" />
                    <span>Calculando ruta desde Aduana San Bartolo...</span>
                  </div>
                )}

                {svAduanaRoute && !loadingSvRoute && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    padding: '0.5rem 0.65rem',
                    background: 'rgba(22, 163, 74, 0.09)',
                    border: '1px solid rgba(22, 163, 74, 0.3)',
                    borderRadius: '7px',
                    fontSize: '0.78rem'
                  }}>
                    <div>
                      <div style={{ fontWeight: 700, color: '#15803d' }}>Desde Aduana San Bartolo</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                        hasta {svDistrito}, {svDepartamento}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                        {Number(svAduanaRoute.distance_km).toFixed(1)} km
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {svAduanaRoute.duration_formatted || '...'}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        );
      })()}

      {/* Destino: ¿Hacia dónde? (solo en pantalla de Vehículos, Tab 1) */}
      {isVehicleMode && containerStep === 1 && (
        <div style={{
          padding: '0.65rem 0.75rem',
          background: 'var(--panel-bg)',
          borderRadius: '8px',
          border: '1px solid var(--border-color)',
          marginTop: '0.25rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.5rem' }}>
            <Map size={16} color="var(--accent-color)" />
            <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Enviar a (Destino)
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(2, destinationCountries.length)}, 1fr)`, gap: '0.5rem' }}>
            {destinationCountries.map((pais) => {
              const isSel = selectedDestCountry && selectedDestCountry.codigo === pais.codigo;
              return (
                <button
                  key={pais.codigo}
                  type="button"
                  onClick={() => setSelectedDestCountry(pais)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem',
                    padding: '0.6rem 0.5rem',
                    borderRadius: '8px',
                    border: isSel ? '2px solid #16a34a' : '1px solid var(--border-color)',
                    background: isSel ? 'rgba(22, 163, 74, 0.12)' : 'var(--bg-color)',
                    color: isSel ? '#15803d' : 'var(--text-primary)',
                    fontWeight: isSel ? 800 : 600,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {pais.bandera && <span style={{ fontSize: '1.05rem' }}>{pais.bandera}</span>}
                  <span>{pais.nombre}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Yardas / Puertos Cercanos (Tab 1) */}
      {containerStep === 1 && closestPorts && closestPorts.length > 0 && (() => {
        const isShowingYards = closestPorts.some(p => p.isYard);
        return (
          <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
            <h3 style={{ fontSize: '0.98rem', color: 'var(--text-primary)', marginBottom: '0.45rem' }}>
              {isShowingYards ? 'Yardas Disponibles' : 'Opciones Terrestres (Más Viables)'}
            </h3>
            <div style={{ background: 'var(--panel-bg)', borderRadius: '6px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <thead>
                  <tr style={{ background: 'rgba(255, 255, 255, 0.05)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                    <th style={{ padding: '0.45rem 0.5rem' }}>{isShowingYards ? 'Salida desde' : 'Puerto'}</th>
                    <th style={{ padding: '0.45rem 0.5rem', textAlign: 'right' }}>Millas</th>
                    <th style={{ padding: '0.45rem 0.5rem', textAlign: 'right' }}>Tiempo</th>
                  </tr>
                </thead>
                <tbody>
                  {closestPorts.map((port, idx) => (
                    <tr
                      key={port.id || idx}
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
                        background: port.selected ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
                        transition: 'background 0.2s'
                      }}
                      onMouseEnter={(e) => { if (!port.selected) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)' }}
                      onMouseLeave={(e) => { if (!port.selected) e.currentTarget.style.background = 'transparent' }}
                    >
                      <td style={{ padding: '0.45rem 0.5rem', color: 'var(--text-primary)' }}>
                        <div style={{ fontWeight: 700 }}>{port.name}</div>
                        {isShowingYards && port.proveedor_nombre && (
                          <div style={{ fontSize: '0.64rem', color: 'var(--text-secondary)', opacity: 0.72, marginTop: '1px' }}>
                            Operado por {port.proveedor_nombre}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.45rem 0.5rem', textAlign: 'right', fontSize: '0.95rem', fontWeight: 700 }}>
                        {port.distance_miles ? port.distance_miles.toFixed(0) + ' mi' : '...'}
                      </td>
                      <td style={{ padding: '0.45rem 0.5rem', textAlign: 'right', fontSize: '0.95rem', fontWeight: 700 }}>
                        {port.duration_formatted || '...'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{
                padding: '0.75rem',
                borderTop: '1px solid var(--border-color)',
                background: 'var(--bg-color)',
                borderRadius: '0 0 8px 8px'
              }}>
                {landRoute ? (
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'rgba(217, 119, 6, 0.1)',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '6px',
                    border: '1px solid rgba(217, 119, 6, 0.3)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Navigation size={16} color="#d97706" />
                      <span style={{ color: '#d97706', fontWeight: 800, fontSize: '0.92rem' }}>El Salvador (Vía Terrestre)</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>{landRoute.distance_miles.toFixed(1)} mi</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Aprox {landRoute.days} días de viaje</div>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={calculateLandRoute}
                    disabled={loadingLandRoute}
                    style={{
                      width: '100%',
                      padding: '0.65rem 1rem',
                      background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                      border: 'none',
                      color: '#ffffff',
                      borderRadius: '6px',
                      cursor: loadingLandRoute ? 'not-allowed' : 'pointer',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      boxShadow: '0 2px 6px rgba(217, 119, 6, 0.25)',
                      opacity: loadingLandRoute ? 0.7 : 1,
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={e => { if (!loadingLandRoute) e.currentTarget.style.opacity = '0.9'; }}
                    onMouseLeave={e => { if (!loadingLandRoute) e.currentTarget.style.opacity = '1'; }}
                  >
                    <Navigation size={15} />
                    <span>{loadingLandRoute ? 'Calculando Ruta...' : 'Calcular Vía Terrestre a El Salvador'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Indicador de carga de distancia a yardas en Tab 1 */}
      {containerStep === 1 && loadingPorts && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.6rem 0.75rem',
          marginTop: '0.4rem',
          background: 'rgba(37, 99, 235, 0.08)',
          border: '1px solid rgba(37, 99, 235, 0.25)',
          borderRadius: '8px',
          fontSize: '0.82rem',
          color: 'var(--accent-color)',
          fontWeight: 600
        }}>
          <Loader2 size={16} className="spin-animation" />
          <span>Calculando distancia y tiempo a la yarda más cercana...</span>
        </div>
      )}

      {/* Resumen de distancia y tiempo antes del botón Siguiente (Tab 1) */}
      {containerStep === 1 && (() => {
        const hasStep1Loc = Boolean(
          resolvedLocation ||
          /^\d{5}$/.test((zipCode || '').trim()) ||
          ((city || '').trim() && (state || '').trim())
        );
        const selYard = closestPorts.find(p => p.selected) || closestPorts[0];
        const hasStep1Dest = isVehicleMode
          ? Boolean(selectedDestCountry)
          : (containerDestCode === 'SV' ? Boolean(svDepartamento && svMunicipio && svDistrito) : Boolean(containerDestCode));
        const canNext = hasStep1Loc && hasStep1Dest && !loadingPorts && !loadingSvRoute;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
            {selYard && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                padding: '0.55rem 0.75rem',
                background: 'rgba(37, 99, 235, 0.08)',
                border: '1px solid rgba(37, 99, 235, 0.25)',
                borderRadius: '8px',
                fontSize: '0.82rem'
              }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Distancia a yarda ({selYard.name}):
                </span>
                <strong style={{ color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                  {selYard.distance_miles != null ? `${Number(selYard.distance_miles).toFixed(0)} mi` : '...'}
                  {selYard.duration_formatted ? ` · ${selYard.duration_formatted}` : ''}
                </strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                disabled={!canNext}
                onClick={() => setContainerStep(isVehicleMode ? 3 : 2)}
                style={{
                  background: canNext ? 'var(--accent-color)' : 'var(--border-color)',
                  color: canNext ? '#fff' : 'var(--text-secondary)',
                  border: 'none',
                  padding: '0.55rem 1.25rem',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  cursor: canNext ? 'pointer' : 'not-allowed',
                  opacity: canNext ? 1 : 0.65
                }}
              >
                {loadingPorts ? 'Calculando...' : (isVehicleMode ? 'Siguiente: Vehículos →' : 'Siguiente: Espacio →')}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Tab 2: Sección Espacio de Contenedor + Dibujo del Contenedor */}
      {!isVehicleMode && containerStep === 2 && (
        <>
          <div style={{
            padding: '0.75rem',
            background: 'var(--panel-bg)',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
            marginBottom: '0.25rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Box size={18} color="var(--accent-color)" />
                <h2 style={{ fontSize: '1.05rem', margin: 0, fontWeight: 700, color: 'inherit' }}>
                  Espacio de Contenedor
                </h2>
              </div>
              {isAutoAssigned40 && (
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: '#16a34a',
                  background: 'rgba(22, 163, 74, 0.12)',
                  border: '1px solid rgba(22, 163, 74, 0.3)',
                  padding: '2px 8px',
                  borderRadius: '50px'
                }}>
                  Auto: 40 Pies
                </span>
              )}
            </div>

            {/* Selector de espacio según destino */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              {(containerDestCode === 'GT_PB'
                ? [
                  { size: '40', label: '40 Pies', desc: 'Contenedor Estándar', cap: '~67-76 m³' },
                  { size: '40_nor', label: "40 Pies NOR", desc: 'Non-Operating Reefer', cap: '~67 m³' },
                  { size: '45', label: '45 Pies', desc: 'Alta Capacidad', cap: '~86 m³' }
                ]
                : containerDestCode === 'GT_CITY'
                  ? [
                    { size: 'pallet', label: 'Pallet', desc: 'Carga Paletizada', cap: '~1.5-2 m³' },
                    { size: '10', label: '10 Pies', desc: 'Menaje Básico', cap: '~15 m³' },
                    { size: '20', label: '20 Pies', desc: 'Hogar Estándar', cap: '~33 m³' },
                    { size: '40', label: '40 Pies', desc: 'Hogar + Vehículo', cap: '~67-76 m³' },
                    { size: '45', label: '45 Pies', desc: 'Alta Capacidad', cap: '~86 m³' }
                  ]
                  : [
                    { size: 'pallet', label: 'Pallet', desc: 'Carga Paletizada', cap: '~1.5-2 m³' },
                    { size: '10', label: '10 Pies', desc: 'Menaje Básico', cap: '~15 m³' },
                    { size: '20', label: '20 Pies', desc: 'Hogar Estándar', cap: '~33 m³' },
                    { size: '40', label: '40 Pies', desc: 'Hogar + Vehículo', cap: '~67-76 m³' }
                  ]
              ).map(opt => {
                const isSelected = containerSize === opt.size;
                const isLockedByVehicle = hasVehicle && opt.size !== '40';
                return (
                  <button
                    key={opt.size}
                    type="button"
                    onClick={() => {
                      if (isLockedByVehicle) {
                        alert("Al incluir un vehículo en el contenedor, se calcula y requiere automáticamente un Contenedor de 40 pies para garantizar espacio seguro y reglamentario.");
                        return;
                      }
                      setContainerSize(opt.size);
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0.65rem 0.35rem',
                      borderRadius: '8px',
                      border: isSelected ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                      background: isSelected
                        ? (hasVehicle ? 'rgba(22, 163, 74, 0.12)' : 'rgba(37, 99, 235, 0.12)')
                        : 'var(--bg-color)',
                      cursor: isLockedByVehicle ? 'not-allowed' : 'pointer',
                      opacity: isLockedByVehicle ? 0.45 : 1,
                      transition: 'all 0.15s ease',
                      textAlign: 'center'
                    }}
                  >
                    <span style={{
                      fontSize: '0.92rem',
                      fontWeight: 800,
                      color: isSelected ? (hasVehicle ? '#16a34a' : 'var(--accent-color)') : 'var(--text-primary)'
                    }}>
                      {opt.label}
                    </span>
                    <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {opt.cap}
                    </span>
                    <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            {containerSize === 'pallet' && !hasVehicle && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '0.6rem',
                padding: '0.5rem 0.7rem',
                background: 'var(--bg-color)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                fontSize: '0.82rem'
              }}>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Cantidad de pallets:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setPalletCount((c) => Math.max(1, c - 1))}
                    style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--panel-bg)', color: 'var(--text-primary)', fontWeight: 800, cursor: 'pointer' }}
                  >
                    −
                  </button>
                  <strong style={{ minWidth: '22px', textAlign: 'center', fontSize: '0.95rem' }}>{palletCount}</strong>
                  <button
                    type="button"
                    onClick={() => setPalletCount((c) => Math.min(20, c + 1))}
                    style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--panel-bg)', color: 'var(--text-primary)', fontWeight: 800, cursor: 'pointer' }}
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {hasVehicle && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                marginTop: '0.6rem',
                padding: '0.45rem 0.65rem',
                background: 'rgba(22, 163, 74, 0.08)',
                border: '1px solid rgba(22, 163, 74, 0.25)',
                borderRadius: '6px',
                fontSize: '0.76rem',
                color: '#16a34a',
                fontWeight: 600,
                lineHeight: 1.3
              }}>
                <Car size={15} style={{ flexShrink: 0 }} />
                <span>Vehículo agregado: Calculado automáticamente en <strong>Contenedor de 40 pies</strong> para asegurar espacio para tu menaje y vehículo.</span>
              </div>
            )}
          </div>

          {renderCalculation()}

          {/* Navegación Tab 2 */}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginTop: '0.6rem' }}>
            <button
              type="button"
              onClick={() => setContainerStep(1)}
              style={{
                background: 'var(--bg-color)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                padding: '0.55rem 0.9rem',
                borderRadius: '8px',
                fontSize: '0.86rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              ← Anterior
            </button>
            <button
              type="button"
              onClick={() => setContainerStep(3)}
              style={{
                background: 'var(--accent-color)',
                color: '#fff',
                border: 'none',
                padding: '0.55rem 1.1rem',
                borderRadius: '8px',
                fontSize: '0.86rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Siguiente: Vehículo →
            </button>
          </div>
        </>
      )}

      {/* Sección 2: Vehículos (Paso 3 en Contenedores / Paso 2 en Vehículos) + Cotizador (Paso final) */}
      <div>
        {containerStep === 3 && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Car size={20} color="var(--accent-color)" />
                <h2 style={{ fontSize: '1.1rem', margin: 0, fontWeight: 600, color: 'inherit' }}>
                  {isVehicleMode ? 'Vehículos' : '¿Llevará vehículo?'}
                </h2>
              </div>
              {!reachedVehicleLimit ? (
                <button
                  onClick={handleAddVehicle}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', background: 'var(--bg-color)', border: '1px solid var(--accent-color)', color: 'var(--accent-color)', padding: '0.2rem 0.5rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold', opacity: 1 }}>
                  <Plus size={14} /> Agregar
                </button>
              ) : (
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Máximo 2 vehículos</span>
              )}
            </div>

            <>
              {vehicles.length === 0 && (
                <p style={{ margin: '0 0 0.5rem 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {isVehicleMode
                    ? 'No hay vehículos en la lista. Agrega al menos uno.'
                    : 'Opcional: si deseas incluir un vehículo en tu contenedor, agrégalo aquí.'}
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
                      <ChevronRight size={14} />
                      Vehículo {index + 1} {v.anio || v.marca || v.modelo ? `- ${v.anio ? v.anio + ' ' : ''}${v.marca} ${v.modelo}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </>

            {isVehicleMode && (
              <div style={{
                marginTop: '0.6rem',
                padding: '0.6rem 0.75rem',
                background: 'var(--bg-color)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.6rem'
              }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <label htmlFor="grua-yarda-input" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Grúa a Yarda (opcional)
                  </label>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    Para comparar recogiendo en casa vs. llevando a yarda
                  </span>
                </div>
                <div style={{ position: 'relative', width: '120px', flexShrink: 0 }}>
                  <span style={{
                    position: 'absolute',
                    left: '0.55rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    color: 'var(--text-secondary)'
                  }}>
                    $
                  </span>
                  <input
                    id="grua-yarda-input"
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={gruaAYardaUsd}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9.]/g, '');
                      const parts = raw.split('.');
                      const clean = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : raw;
                      setGruaAYardaUsd(clean);
                    }}
                    style={{
                      width: '100%',
                      padding: '0.45rem 0.55rem 0.45rem 1.35rem',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--panel-bg)',
                      color: 'var(--text-primary)',
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      textAlign: 'right',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>
            )}

            {renderCalculation()}

            {(isVehicleMode || vehicles.length > 0) && (
              <div style={{
                marginTop: '0.5rem',
                padding: '0.5rem 0.7rem',
                background: 'rgba(217, 119, 6, 0.08)',
                border: '1px solid rgba(217, 119, 6, 0.32)',
                borderRadius: '8px',
                fontSize: '0.73rem',
                lineHeight: 1.4,
                color: 'var(--text-primary)'
              }}>
                <div style={{ fontWeight: 800, color: '#b45309', marginBottom: '2px' }}>⚠ Notas importantes</div>
                <div>• <strong>Medidas estimadas</strong> ({isVehicleMode ? 'defensas o accesorios pueden variar el precio' : 'precio puede variar'}).</div>
                {isVehicleMode && (
                  <div>• Contrato requiere <strong>título y 4 fotos</strong> (frente, lados y atrás).</div>
                )}
                <div>• <strong>No incluye grúa</strong> a la yarda (se cotiza por aparte).</div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginTop: '0.6rem' }}>
              <button
                type="button"
                onClick={() => setContainerStep(isVehicleMode ? 1 : 2)}
                style={{
                  background: 'var(--bg-color)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  padding: '0.55rem 0.9rem',
                  borderRadius: '8px',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                ← Anterior
              </button>
              <button
                type="button"
                disabled={isVehicleMode && vehicles.length === 0}
                onClick={() => {
                  if (isVehicleMode && vehicles.length === 0) return;
                  handleGoToCotizarStep();
                }}
                style={{
                  background: (isVehicleMode && vehicles.length === 0) ? 'var(--border-color)' : 'var(--accent-color)',
                  color: (isVehicleMode && vehicles.length === 0) ? 'var(--text-secondary)' : '#fff',
                  border: 'none',
                  padding: '0.55rem 1.1rem',
                  borderRadius: '8px',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  cursor: (isVehicleMode && vehicles.length === 0) ? 'not-allowed' : 'pointer',
                  opacity: (isVehicleMode && vehicles.length === 0) ? 0.65 : 1
                }}
              >
                Siguiente: Cotizar →
              </button>
            </div>
          </>
        )}

        {containerStep === 4 && (() => {
          const hasLocation = Boolean(
            resolvedLocation ||
            /^\d{5}$/.test((zipCode || '').trim()) ||
            ((city || '').trim() && (state || '').trim())
          );
          const hasAtLeastOneVehicle = vehicles.length > 0;
          const hasSpaceOrVehicle = isVehicleMode ? (hasAtLeastOneVehicle && Boolean(selectedDestCountry)) : (Boolean(containerSize) || hasAtLeastOneVehicle);
          const canQuote = (SHOW_CLIENT_SECTION ? Boolean(clientName) : true) && hasLocation && hasSpaceOrVehicle;
          const selectedYard = closestPorts.find(p => p.selected) || closestPorts[0];
          const espacioTexto = isVehicleMode
            ? (vehicles.length > 0 ? `${vehicles.length} vehículo${vehicles.length === 1 ? '' : 's'} en contenedor` : 'Sin vehículos')
            : (hasVehicle
              ? '40 Pies (Menaje + Vehículo)'
              : (containerSize === 'pallet'
                ? `${palletCount} Pallet${palletCount === 1 ? '' : 's'} (Carga Paletizada)`
                : (containerSize === '40_nor'
                  ? "40 Pies NOR"
                  : (containerSize ? `${containerSize} Pies (Menaje de Casa)` : 'Sin seleccionar'))));
          const hasContainerDestStep4 = containerDestCode === 'SV'
            ? Boolean(svDepartamento && svDistrito)
            : Boolean(containerDestCode);

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.35rem', marginBottom: '0.75rem' }}>
              {/* Resumen rápido antes de cotizar */}
              <div style={{
                background: 'var(--bg-color)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '0.65rem 0.8rem',
                fontSize: '0.8rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.3rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>Resumen de tu solicitud</span>
                  {leadContact.nombre && (
                    <button
                      type="button"
                      onClick={openPreQuoteLeadPopup}
                      style={{ background: 'transparent', border: 'none', color: '#2865AF', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                    >
                      Cambiar cliente
                    </button>
                  )}
                </div>
                {leadContact.nombre && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Cliente:</span>
                    <strong style={{ color: 'var(--text-primary)', textAlign: 'right' }}>
                      {leadContact.nombre} · {leadContact.telefono}
                      {lastAutoSavedId ? <span style={{ color: '#16a34a', marginLeft: '6px', fontSize: '0.72rem' }}>✓ #{lastAutoSavedId}</span> : null}
                    </strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Ruta:</span>
                  <strong style={{ color: (hasLocation && (isVehicleMode ? selectedDestCountry : hasContainerDestStep4)) ? 'var(--text-primary)' : '#ef4444', textAlign: 'right' }}>
                    {resolvedLocation || (city && state ? `${city}, ${state}` : (zipCode || 'Pendiente'))}
                    {' → '}
                    {isVehicleMode
                      ? (selectedDestCountry ? selectedDestCountry.nombre : 'Pendiente')
                      : (containerDestCode === 'SV' && svDistrito && svDepartamento
                        ? `${svDistrito}, ${svDepartamento}`
                        : (selectedContainerDestObj ? selectedContainerDestObj.nombre : 'Pendiente'))}
                  </strong>
                </div>
                {!isVehicleMode && svAduanaRoute && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Desde Aduana San Bartolo:</span>
                    <strong style={{ color: '#15803d', whiteSpace: 'nowrap' }}>
                      {Number(svAduanaRoute.distance_km).toFixed(1)} km · {svAduanaRoute.duration_formatted}
                    </strong>
                  </div>
                )}
                {selectedYard && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Yarda:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{selectedYard.name}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Distancia a yarda:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {selectedYard.distance_miles != null ? `${Number(selectedYard.distance_miles).toFixed(0)} mi` : '...'}
                        {selectedYard.duration_formatted ? ` · ${selectedYard.duration_formatted}` : ''}
                      </strong>
                    </div>
                  </>
                )}
                {!isVehicleMode && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Espacio:</span>
                    <strong style={{ color: hasSpaceOrVehicle ? 'var(--text-primary)' : '#ef4444' }}>{espacioTexto}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Vehículos:</span>
                  <strong style={{ color: isVehicleMode && !hasAtLeastOneVehicle ? '#ef4444' : 'var(--text-primary)' }}>
                    {vehicles.length > 0
                      ? `${vehicles.length} agregado(s)${isVehicleMode && vehicles.some(v => v.llevaMercaderia) ? ' · con mercadería' : ''}`
                      : 'Ninguno'}
                  </strong>
                </div>
              </div>

              {/* Dibujo del contenedor con el espacio y vehículo seleccionado (solo en Contenedores, no en Vehículos Paso 3) */}
              {!isVehicleMode && renderCalculation()}

              {isSearchingRates && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.6rem', fontSize: '0.85rem', color: 'var(--accent-color)', fontWeight: 600 }}>
                  <Loader2 size={16} className="spin-animation" />
                  <span>Calculando cotización...</span>
                </div>
              )}

              {!canQuote && (
                <span style={{ fontSize: '0.78rem', color: '#ef4444', textAlign: 'center', fontWeight: 600 }}>
                  {isVehicleMode
                    ? 'Completa el Paso 1 (Ubicación) y el Paso 2 (al menos un vehículo) para ver la cotización.'
                    : 'Completa el Paso 1 (Ubicación) y el Paso 2 (Espacio) para ver la cotización.'}
                </span>
              )}
            </div>
          );
        })()}

        {/* Resultados de Cotización (Paso final en Contenedores y Vehículos: un solo precio total todo incluido) */}
        {containerStep === 4 && yardQuoteResults && yardQuoteResults.yardas && yardQuoteResults.yardas.length > 0 && (
          <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Cotización Total — {yardQuoteResults.esSoloVehiculos
                ? `${yardQuoteResults.cantidadVehiculos} Vehículo${yardQuoteResults.cantidadVehiculos === 1 ? '' : 's'} en Contenedor`
                : `${yardQuoteResults.tipo === 'pallet' ? 'Pallet' : (yardQuoteResults.tipo === '40_nor' ? "Contenedor de 40' NOR" : `Contenedor de ${yardQuoteResults.tipo} Pies`)}${yardQuoteResults.conVehiculo ? ' + Vehículo' : ''}`}
            </div>
            {yardQuoteResults.yardas.map((y) => {
              const hasBothVehicleOptions = y.esSoloVehiculos && y.sinCarga && y.conCarga;
              const openOption = (opcion) => {
                const chosen = opcion === 'con_carga' ? y.conCarga : y.sinCarga;
                if (!chosen) return;
                setQuotePopupTab('resumen');
                setSelectedYardQuote({
                  ...y,
                  opcionCarga: opcion,
                  precio_total_usd: chosen.total,
                  desglose: chosen.secciones
                });
              };
              if (hasBothVehicleOptions) {
                return (
                  <div
                    key={y.id}
                    style={{
                      padding: '0.75rem 0.85rem',
                      background: 'var(--bg-color)',
                      border: y.selected ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                      borderRadius: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.55rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          Salida desde {y.ubicacion}{y.destinoPais ? ` → ${y.destinoPais}` : ''}
                        </div>
                        {y.distance_miles !== null && y.distance_miles !== undefined && (
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {Number(y.distance_miles).toFixed(0)} mi{y.duration_formatted ? ` · ${y.duration_formatted}` : ''}
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: '0.64rem', color: 'var(--text-secondary)', opacity: 0.75, textAlign: 'right' }}>
                        Operado por {y.proveedor}
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                      {[
                        { key: 'sin_carga', label: '🚗 Sin carga', data: y.sinCarga },
                        { key: 'con_carga', label: '📦 Con carga', data: y.conCarga }
                      ].map((opt) => {
                        const isActiveOpt = y.opcionCarga === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => openOption(opt.key)}
                            style={{
                              padding: '0.55rem 0.6rem',
                              borderRadius: '8px',
                              border: isActiveOpt ? '1.5px solid #16a34a' : '1px solid var(--border-color)',
                              background: isActiveOpt ? 'rgba(22, 163, 74, 0.08)' : 'var(--panel-bg)',
                              cursor: 'pointer',
                              textAlign: 'left',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '2px'
                            }}
                          >
                            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                              {opt.label}
                            </span>
                            <span style={{ fontSize: '1.05rem', fontWeight: 900, color: '#16a34a' }}>
                              ${Number(opt.data.total).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                            <span style={{ fontSize: '0.67rem', color: 'var(--accent-color)', fontWeight: 700 }}>
                              Ver detalle →
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }
              return (
              <div
                key={y.id}
                onClick={() => {
                  if (y.desglose) {
                    setQuotePopupTab('resumen');
                    setSelectedYardQuote(y);
                  }
                }}
                style={{
                  padding: '0.75rem 0.9rem',
                  background: 'var(--bg-color)',
                  border: y.selected ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  cursor: y.desglose ? 'pointer' : 'default',
                  transition: 'transform 0.12s ease, box-shadow 0.12s ease'
                }}
                title={y.desglose ? 'Haz clic para ver el detalle de todos los gastos' : undefined}
              >
                <div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Salida desde {y.ubicacion}{y.destinoPais ? ` → ${y.destinoPais}` : ''}
                  </div>
                  {y.distance_miles !== null && y.distance_miles !== undefined && (
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {Number(y.distance_miles).toFixed(0)} mi{y.duration_formatted ? ` · ${y.duration_formatted}` : ''}
                    </div>
                  )}
                  <div style={{ fontSize: '0.64rem', color: 'var(--text-secondary)', opacity: 0.7, marginTop: '4px' }}>
                    Operado por {y.proveedor}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  {y.precio_total_usd !== null && y.precio_total_usd !== undefined ? (
                    <>
                      <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#16a34a' }}>
                        ${Number(y.precio_total_usd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div style={{ fontSize: '0.66rem', color: 'var(--text-secondary)' }}>USD · Todo incluido</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--accent-color)', fontWeight: 700, marginTop: '3px' }}>
                        Ver detalle →
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#d97706' }}>
                      Precio pendiente
                    </div>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}

        {/* POPUP DETALLE DE GASTOS DE COTIZACIÓN SELECCIONADA */}
        {selectedYardQuote && selectedYardQuote.desglose && createPortal(
          <div
            onClick={() => setSelectedYardQuote(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.75)',
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
              backdropFilter: 'blur(3px)'
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: (selectedYardQuote.esSoloVehiculos && selectedYardQuote.sinCarga && selectedYardQuote.conCarga)
                  ? 'min(620px, 96vw)'
                  : 'min(540px, 95vw)',
                maxHeight: '90vh',
                overflowY: 'auto',
                background: 'var(--panel-bg)',
                color: 'var(--text-primary)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
                padding: '1.15rem 1.3rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '0.85rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                    Detalle de Cotización
                  </h3>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '3px', fontWeight: 600 }}>
                    Salida desde {selectedYardQuote.ubicacion}{selectedYardQuote.destinoPais ? ` → ${selectedYardQuote.destinoPais}` : ''} · {selectedYardQuote.esSoloVehiculos
                      ? `${selectedYardQuote.cantidadVehiculos} Vehículo${selectedYardQuote.cantidadVehiculos === 1 ? '' : 's'} en Contenedor`
                      : `${selectedYardQuote.tipo === 'pallet' ? 'Pallet' : (selectedYardQuote.tipo === '40_nor' ? "Contenedor 40' NOR" : `Contenedor ${selectedYardQuote.tipo} Pies`)}${selectedYardQuote.conVehiculo ? ' + Vehículo' : ''}`}
                  </div>

                </div>
                <button
                  onClick={() => setSelectedYardQuote(null)}
                  title="Cerrar (Esc)"
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-color)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <X size={17} />
                </button>
              </div>

              {/* TOTAL ESTIMADO + DESGLOSE COMPARATIVO (Sin carga | Con carga) para Vehículos */}
              {selectedYardQuote.esSoloVehiculos && selectedYardQuote.sinCarga && selectedYardQuote.conCarga ? (() => {
                const compSections = buildComparativeSections(
                  selectedYardQuote.sinCarga.secciones,
                  selectedYardQuote.conCarga.secciones
                );
                const gridCols = 'minmax(0, 1fr) 92px 92px';
                const fmtUsd = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                    const gruaParsedLive = parseFloat(gruaAYardaUsd);
                    const gruaUsd = !isNaN(gruaParsedLive) && gruaParsedLive > 0
                      ? Number(gruaParsedLive.toFixed(2))
                      : Number(selectedYardQuote.grua_usd || 0);
                    const gruaConCargaUsd = gruaUsd > 0 ? gruaUsd + GRUA_RECARGO_CON_CARGA_USD : 0;
                    const distKm = selectedYardQuote.distance_miles != null
                      ? Math.round(Number(selectedYardQuote.distance_miles) * 1.60934)
                      : null;
                    const origenDireccion = selectedYardQuote.origenCliente
                      || resolvedLocation
                      || (city && state ? `${city}, ${state}` : (zipCode || 'tu dirección'));
                    const precioFrio = Number(selectedYardQuote.sinCarga.total);
                    const menajeExtraUsd = Number((Number(selectedYardQuote.conCarga.total) - precioFrio).toFixed(2));
                    const esSVDest = !selectedYardQuote.destinoPais || String(selectedYardQuote.destinoPais).toLowerCase().includes('salvador');
                    const vehiculosResumenTexto = (Array.isArray(vehicles) && vehicles.length > 0)
                      ? vehicles
                          .map((v) => [v.anio, v.marca, v.modelo].filter(Boolean).join(' ') || v.tipoBase || 'Vehículo')
                          .join(', ')
                      : 'Vehículo';
                    const yardaResumenTxt = selectedYardQuote.yarda && selectedYardQuote.ubicacion && !String(selectedYardQuote.ubicacion).toLowerCase().includes(String(selectedYardQuote.yarda).toLowerCase())
                      ? `${selectedYardQuote.yarda} (${selectedYardQuote.ubicacion})`
                      : (selectedYardQuote.ubicacion || selectedYardQuote.yarda || 'USA');
                    const destinoPlacasResumenTxt = esSVDest
                      ? 'El Salvador entregando placas'
                      : `puesto en aduana en ${selectedYardQuote.destinoPais || 'Guatemala'}`;
                    const rutaSalidaResumenTexto = gruaUsd > 0 && origenDireccion && origenDireccion !== 'tu dirección'
                      ? `Desde ${origenDireccion} hasta ${destinoPlacasResumenTxt}`
                      : `Desde yarda ${yardaResumenTxt} hasta ${destinoPlacasResumenTxt}`;
                    const fechaVigenciaTexto = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('es-SV', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    });
                    return (
                  <>
                    {/* 2 TABS: Resumen Comercial (estilo flyer) vs Detalle / Desglose */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '0.45rem',
                      marginBottom: '0.85rem',
                      background: 'var(--bg-color)',
                      padding: '4px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)'
                    }}>
                      {[
                        { key: 'resumen', label: '✨ Cotización Comercial' },
                        { key: 'detalle', label: '📋 Detalle / Desglose' }
                      ].map((t) => {
                        const isActive = quotePopupTab === t.key;
                        return (
                          <button
                            key={t.key}
                            type="button"
                            onClick={() => setQuotePopupTab(t.key)}
                            style={{
                              padding: '0.5rem 0.6rem',
                              borderRadius: '7px',
                              border: 'none',
                              background: isActive ? 'var(--accent-color)' : 'transparent',
                              color: isActive ? '#ffffff' : 'var(--text-secondary)',
                              fontWeight: 800,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>

                    {quotePopupTab === 'resumen' ? (
                      <div style={{
                        background: '#ffffff',
                        color: '#0a1931',
                        borderRadius: '14px',
                        border: '1px solid #e2e8f0',
                        padding: '1.15rem 1.1rem',
                        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)'
                      }}>
                        {/* Encabezado Logo + Título */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                          <img
                            src="/logo-sansalvador-logistics.jpg"
                            alt="San Salvador Logistics"
                            style={{ height: '48px', width: 'auto', borderRadius: '6px', objectFit: 'contain' }}
                          />
                          <div style={{ width: '1.5px', height: '42px', background: '#94a3b8' }} />
                          <div style={{ fontSize: '1.15rem', fontWeight: 900, lineHeight: 1.12, color: '#0a1931' }}>
                            Importa tu Vehículo<br />desde USA
                          </div>
                        </div>

                        {/* Dos totales claros arriba: SIN MENAJE y CON MENAJE */}
                        <div style={{ textAlign: 'center', margin: '0.35rem 0 0.5rem 0' }}>
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '0.6rem',
                            marginBottom: '0.6rem'
                          }}>
                            <div style={{
                              background: '#f8fafc',
                              border: '1.5px solid #cbd5e1',
                              borderRadius: '12px',
                              padding: '0.65rem 0.5rem'
                            }}>
                              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#475569', letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                                Sin menaje
                              </div>
                              <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#0a1931', lineHeight: 1.1, letterSpacing: '-0.5px', marginTop: '2px' }}>
                                {fmtUsd(precioFrio)}
                              </div>
                              <div style={{
                                width: '80px',
                                height: '4px',
                                margin: '4px auto 4px auto',
                                borderRadius: '999px',
                                background: 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)'
                              }} />
                              <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>Solo vehículo</div>
                            </div>

                            <div style={{
                              background: '#f0fdf4',
                              border: '1.5px solid #86efac',
                              borderRadius: '12px',
                              padding: '0.65rem 0.5rem'
                            }}>
                              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#15803d', letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                                Con menaje
                              </div>
                              <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#15803d', lineHeight: 1.1, letterSpacing: '-0.5px', marginTop: '2px' }}>
                                {fmtUsd(Number(selectedYardQuote.conCarga.total))}
                              </div>
                              <div style={{
                                width: '80px',
                                height: '4px',
                                margin: '4px auto 4px auto',
                                borderRadius: '999px',
                                background: 'linear-gradient(90deg, #22c55e 0%, #16a34a 100%)'
                              }} />
                              <div style={{ fontSize: '0.7rem', color: '#166534', fontWeight: 600 }}>Vehículo + carga adentro</div>
                            </div>
                          </div>
                          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1e293b' }}>
                            {esSVDest
                              ? 'Gestión completa bajo la Ley de Hermanos Lejanos (HL)'
                              : `Vehículo puesto en aduana en ${selectedYardQuote.destinoPais || 'Guatemala'}`}
                          </div>
                          {esSVDest && (
                            <div style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              marginTop: '0.45rem',
                              padding: '0.28rem 0.9rem',
                              borderRadius: '999px',
                              background: '#dcfce7',
                              color: '#14532d',
                              fontWeight: 800,
                              fontSize: '0.92rem'
                            }}>
                              <span style={{
                                width: '18px',
                                height: '18px',
                                borderRadius: '50%',
                                background: '#16a34a',
                                color: '#ffffff',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.72rem',
                                fontWeight: 900
                              }}>✓</span>
                              Exoneración de impuestos
                            </div>
                          )}
                        </div>

                        {/* Cliente, Vehículo, Yarda de salida y Operador */}
                        <div style={{
                          marginTop: '0.65rem',
                          background: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          borderRadius: '10px',
                          padding: '0.6rem 0.75rem',
                          textAlign: 'center',
                          lineHeight: 1.4
                        }}>
                          {(leadContact?.nombre || saveQuoteName) && (
                            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#1d4ed8', marginBottom: '2px' }}>
                              👤 Cliente: {leadContact?.nombre || saveQuoteName}
                            </div>
                          )}
                          <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0a1931' }}>
                            🚗 Vehículo: {vehiculosResumenTexto}
                          </div>
                          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
                            🏢 Sale desde yarda: {yardaResumenTxt}
                          </div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginTop: '2px' }}>
                            📍 {rutaSalidaResumenTexto}
                          </div>
                        </div>

                        {/* Lista de beneficios (El Salvador con aduana/placas vs Guatemala solo hasta aduana) */}
                        <div style={{ display: 'flex', flexDirection: 'column', marginTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                          {(esSVDest
                            ? [
                                { icon: '🚢', titulo: 'Incluye flete y contenedor', desc: `Desde el puerto en USA (${selectedYardQuote.ubicacion}) hasta El Salvador.` },
                                {
                                  icon: '🚚',
                                  titulo: gruaUsd > 0
                                    ? 'Desde tu puerta en USA hasta El Salvador'
                                    : `Desde yarda (${selectedYardQuote.ubicacion}) hasta El Salvador`,
                                  desc: 'Coordinamos todo el proceso logístico.'
                                },
                                { icon: '💵', titulo: 'Sin gastos ocultos', desc: 'No se te va a cobrar más.', highlight: true },
                                { icon: '📄', titulo: 'Trámites completos', desc: 'Gestión, aduana, gases, experticia y más.' },
                                { icon: '🪪', titulo: 'Hasta la entrega de tus placas', desc: 'Placas y tarjeta de circulación a tu nombre.' }
                              ]
                            : [
                                { icon: '🚢', titulo: 'Incluye flete y contenedor', desc: `Desde el puerto en USA (${selectedYardQuote.ubicacion}) puesto en aduana en ${selectedYardQuote.destinoPais || 'Guatemala'}.` },
                                {
                                  icon: '🚚',
                                  titulo: gruaUsd > 0
                                    ? 'Desde tu puerta en USA puesto en aduana'
                                    : `Desde yarda (${selectedYardQuote.ubicacion}) puesto en aduana`,
                                  desc: `Coordinamos todo el traslado marítimo hasta aduana en ${selectedYardQuote.destinoPais || 'Guatemala'}.`
                                },
                                { icon: '💵', titulo: 'Sin gastos ocultos', desc: 'Flete marítimo, BL y coordinación incluidos.', highlight: true },
                                { icon: '📋', titulo: 'Puesto en aduana — trámite aparte', desc: 'El trámite aduanal se realiza por aparte (no incluye aduana ni placas).' },
                                { icon: '⚖️', titulo: 'Impuestos según ley de Guatemala', desc: 'Los impuestos dependen del vehículo y las leyes vigentes de Guatemala.' }
                              ]
                          ).map((b, idx, arr) => (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                padding: '0.52rem 0.3rem',
                                borderBottom: idx < arr.length - 1 ? '1px solid #f1f5f9' : 'none'
                              }}
                            >
                              <span style={{ fontSize: '1.55rem', width: '36px', textAlign: 'center', flexShrink: 0 }}>{b.icon}</span>
                              <div style={{ width: '1px', height: '30px', background: '#cbd5e1', flexShrink: 0 }} />
                              <div style={{ lineHeight: 1.25 }}>
                                <div style={{
                                  display: 'inline-block',
                                  fontSize: '0.95rem',
                                  fontWeight: 800,
                                  color: '#0a1931',
                                  ...(b.highlight ? { background: '#dbeafe', padding: '1px 8px', borderRadius: '8px' } : {})
                                }}>
                                  {b.titulo}
                                </div>
                                <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 500, marginTop: '1px' }}>
                                  {b.desc}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Opciones adicionales */}
                        <div style={{
                          marginTop: '0.75rem',
                          background: '#f1f5f9',
                          borderRadius: '12px',
                          padding: '0.75rem 0.85rem',
                          display: 'grid',
                          gridTemplateColumns: '1fr 1.5fr',
                          alignItems: 'center',
                          gap: '0.75rem'
                        }}>
                          <div style={{ borderRight: '1px solid #cbd5e1', paddingRight: '0.5rem' }}>
                            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0a1931', lineHeight: 1.2 }}>
                              Opciones adicionales
                            </div>
                            <div style={{ fontSize: '0.7rem', color: '#475569' }}>(según su necesidad)</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
                              🛻 Recolección a domicilio en USA
                            </div>
                            <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#2563eb', marginTop: '3px' }}>
                              {gruaUsd > 0 ? `Desde + ${fmtUsd(gruaUsd)}` : 'Por cotizar'}
                            </div>
                          </div>
                        </div>

                        {/* Vigencia 30 días */}
                        <div style={{
                          marginTop: '0.65rem',
                          textAlign: 'center',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          color: '#64748b'
                        }}>
                          📅 Cotización válida por 30 días (vigencia hasta el {fechaVigenciaTexto})
                        </div>
                      </div>
                    ) : (
                    <>
                    <div style={{
                      marginBottom: '0.85rem',
                      padding: '0.75rem 0.9rem',
                      background: 'rgba(22, 163, 74, 0.08)',
                      border: '1.5px solid rgba(22, 163, 74, 0.35)',
                      borderRadius: '10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.55rem'
                    }}>
                      {/* Opción 1 (arriba, la más económica): Cliente entregando en yarda */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: gridCols,
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        <div>
                          <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                            OPCIÓN 1 — CLIENTE ENTREGANDO EN YARDA
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '1px' }}>
                            Entregas tu vehículo en nuestra yarda ({selectedYardQuote.ubicacion})
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.66rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Sin carga</div>
                          <div style={{ fontSize: '1.08rem', fontWeight: 900, color: 'var(--text-primary)' }}>
                            {fmtUsd(selectedYardQuote.sinCarga.total)}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#15803d', textTransform: 'uppercase' }}>Con carga</div>
                          <div style={{ fontSize: '1.08rem', fontWeight: 900, color: '#16a34a' }}>
                            {fmtUsd(selectedYardQuote.conCarga.total)}
                          </div>
                        </div>
                      </div>

                      {/* Opción 2 (abajo): Servicio completo recogiendo en casa */}
                      {gruaUsd > 0 && (
                        <div style={{
                          borderTop: '1px dashed rgba(22, 163, 74, 0.35)',
                          paddingTop: '0.5rem',
                          display: 'grid',
                          gridTemplateColumns: gridCols,
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <div>
                            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                              OPCIÓN 2 — SERVICIO COMPLETO
                            </div>
                            <div style={{ fontSize: '0.7rem', color: '#15803d', fontWeight: 600, marginTop: '1px' }}>
                              Recogemos tu vehículo en tu casa ({origenDireccion})
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                            {fmtUsd(selectedYardQuote.sinCarga.total + gruaUsd)}
                          </div>
                          <div style={{ textAlign: 'right', fontSize: '1.02rem', fontWeight: 800, color: '#15803d' }}>
                            {fmtUsd(selectedYardQuote.conCarga.total + gruaConCargaUsd)}
                          </div>
                        </div>
                      )}

                      {distKm !== null && (
                        <div style={{
                          borderTop: '1px solid rgba(22, 163, 74, 0.22)',
                          paddingTop: '0.4rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '0.74rem',
                          color: 'var(--text-secondary)',
                          fontWeight: 600
                        }}>
                          <span>📍 Distancia hasta yarda ({selectedYardQuote.ubicacion}):</span>
                          <strong style={{ color: 'var(--accent-color)' }}>
                            {distKm.toLocaleString('en-US')} km{selectedYardQuote.duration_formatted ? ` · ${selectedYardQuote.duration_formatted}` : ''}
                          </strong>
                        </div>
                      )}
                    </div>

                    {/* Encabezado de columnas */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: gridCols,
                      gap: '0.5rem',
                      padding: '0 0.85rem 0.3rem 0.85rem',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.3px',
                      color: 'var(--text-secondary)'
                    }}>
                      <span>Concepto</span>
                      <span style={{ textAlign: 'right' }}>Sin carga</span>
                      <span style={{ textAlign: 'right', color: '#15803d' }}>Con carga</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {compSections.map((sec, sIdx) => (
                        <div
                          key={sIdx}
                          style={{
                            background: 'var(--bg-color)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            padding: '0.7rem 0.85rem'
                          }}
                        >
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: gridCols,
                            alignItems: 'center',
                            gap: '0.5rem',
                            marginBottom: '0.45rem',
                            borderBottom: '1px dashed var(--border-color)',
                            paddingBottom: '0.35rem'
                          }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent-color)', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                              {sec.titulo}
                            </span>
                            <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                              {fmtUsd(sec.subSin)}
                            </span>
                            <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                              {fmtUsd(sec.subCon)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            {sec.rubros.map((r, rIdx) => (
                              <div key={rIdx} style={{ display: 'grid', gridTemplateColumns: gridCols, alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.83rem' }}>
                                <div style={{ color: 'var(--text-primary)' }}>
                                  <div>{r.concepto}</div>
                                  {r.nota && (
                                    <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '1px' }}>
                                      * {r.nota}
                                    </div>
                                  )}
                                </div>
                                <span style={{
                                  fontWeight: 400,
                                  color: r.montoSin !== null ? 'var(--text-primary)' : 'var(--text-secondary)',
                                  opacity: r.montoSin !== null ? 1 : 0.45,
                                  textAlign: 'right',
                                  whiteSpace: 'nowrap'
                                }}>
                                  {r.montoSin !== null ? fmtUsd(r.montoSin) : '—'}
                                </span>
                                <span style={{ fontWeight: 400, color: 'var(--text-primary)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                  {fmtUsd(r.montoCon)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    </>
                    )}
                  </>
                );
              })() : (() => {
                const fmtUsd = (n) => `${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                const esSVDest = !selectedYardQuote.destinoPais || String(selectedYardQuote.destinoPais).toLowerCase().includes('salvador');
                const tipoCont = selectedYardQuote.tipo || 'Contenedor';
                const esPallet = String(tipoCont).toLowerCase().includes('pallet');
                const conVehiculo = Boolean(selectedYardQuote.conVehiculo);
                const vehiculosContTexto = (conVehiculo && Array.isArray(vehicles) && vehicles.length > 0)
                  ? vehicles
                      .map((v) => [v.anio, v.marca, v.modelo].filter(Boolean).join(' ') || v.tipoBase || 'Vehículo')
                      .join(', ')
                  : '';
                const yardaContTxt = selectedYardQuote.yarda && selectedYardQuote.ubicacion && !String(selectedYardQuote.ubicacion).toLowerCase().includes(String(selectedYardQuote.yarda).toLowerCase())
                  ? `${selectedYardQuote.yarda} (${selectedYardQuote.ubicacion})`
                  : (selectedYardQuote.ubicacion || selectedYardQuote.yarda || 'USA');
                const destinoContTxt = esSVDest && svDistrito
                  ? `${svDistrito}, ${svDepartamento} (El Salvador)`
                  : (selectedYardQuote.destinoPais || 'El Salvador');
                const fechaVigenciaCont = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('es-SV', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric'
                });
                const beneficiosCont = esSVDest
                  ? [
                      { icon: '🚢', titulo: 'Incluye flete marítimo y contenedor', desc: `Desde la yarda en USA (${selectedYardQuote.ubicacion}) hasta El Salvador.` },
                      { icon: '🚚', titulo: 'Entrega en tu destino en El Salvador', desc: svDistrito ? `Incluye flete desde Aduana San Bartolo hasta ${svDistrito}, ${svDepartamento}.` : 'Coordinamos todo el proceso logístico.' },
                      { icon: '💵', titulo: 'Sin gastos ocultos', desc: 'No se te va a cobrar más.', highlight: true },
                      { icon: '📄', titulo: 'Trámites completos en aduana', desc: 'Gestión, póliza, declaración, conteo y descarga.' },
                      conVehiculo
                        ? { icon: '🪪', titulo: 'Hasta la entrega de tus placas', desc: 'Placas y tarjeta de circulación a tu nombre.' }
                        : { icon: '🏠', titulo: 'Menaje de casa sin impuestos', desc: 'Envía tus cosas del hogar bajo la Ley de Hermanos Lejanos.' }
                    ]
                  : [
                      { icon: '🚢', titulo: 'Incluye flete marítimo y contenedor', desc: `Desde la yarda en USA (${selectedYardQuote.ubicacion}) hasta ${selectedYardQuote.destinoPais}.` },
                      { icon: '📋', titulo: 'Gestión y coordinación logística', desc: 'Acompañamiento completo hasta puerto de destino.' },
                      { icon: '💵', titulo: 'Tarifa transparente', desc: 'Flete marítimo, cargo de BL y nuestros servicios incluidos.', highlight: true },
                      { icon: '📦', titulo: esPallet ? 'Envío consolidado por pallet' : 'Contenedor exclusivo', desc: `${tipoCont} directo desde USA hacia ${selectedYardQuote.destinoPais}.` }
                    ];
                return (
                <>
                  {/* 2 TABS: Cotización Comercial vs Detalle / Desglose */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.45rem',
                    marginBottom: '0.85rem',
                    background: 'var(--bg-color)',
                    padding: '4px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)'
                  }}>
                    {[
                      { key: 'resumen', label: '✨ Cotización Comercial' },
                      { key: 'detalle', label: '📋 Detalle / Desglose' }
                    ].map((t) => {
                      const isActive = quotePopupTab === t.key;
                      return (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => setQuotePopupTab(t.key)}
                          style={{
                            padding: '0.5rem 0.6rem',
                            borderRadius: '7px',
                            border: 'none',
                            background: isActive ? 'var(--accent-color)' : 'transparent',
                            color: isActive ? '#ffffff' : 'var(--text-secondary)',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>

                  {quotePopupTab === 'resumen' ? (
                    <div style={{
                      background: '#ffffff',
                      color: '#0a1931',
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      padding: '1.15rem 1.1rem',
                      boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)'
                    }}>
                      {/* Encabezado Logo + Título */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                        <img
                          src="/logo-sansalvador-logistics.jpg"
                          alt="San Salvador Logistics"
                          style={{ height: '48px', width: 'auto', borderRadius: '6px', objectFit: 'contain' }}
                        />
                        <div style={{ width: '1.5px', height: '42px', background: '#94a3b8' }} />
                        <div style={{ fontSize: '1.15rem', fontWeight: 900, lineHeight: 1.12, color: '#0a1931' }}>
                          {esPallet ? 'Envía tu Carga' : 'Envía tu Contenedor'}<br />{conVehiculo ? '+ Vehículo desde USA' : 'desde USA'}
                        </div>
                      </div>

                      {/* Total gigante */}
                      <div style={{ textAlign: 'center', margin: '0.35rem 0 0.5rem 0' }}>
                        <div style={{ fontSize: '2.85rem', fontWeight: 900, color: '#0a1931', lineHeight: 1.02, letterSpacing: '-0.5px' }}>
                          {fmtUsd(selectedYardQuote.precio_total_usd)}
                        </div>
                        <div style={{
                          width: '150px',
                          height: '5px',
                          margin: '4px auto 8px auto',
                          borderRadius: '999px',
                          background: 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)'
                        }} />
                        <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1e293b' }}>
                          {esSVDest
                            ? 'Gestión completa bajo la Ley de Hermanos Lejanos (HL)'
                            : `Envío de ${tipoCont} hacia ${selectedYardQuote.destinoPais}`}
                        </div>
                        {esSVDest && (
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            marginTop: '0.45rem',
                            padding: '0.28rem 0.9rem',
                            borderRadius: '999px',
                            background: '#dcfce7',
                            color: '#14532d',
                            fontWeight: 800,
                            fontSize: '0.92rem'
                          }}>
                            <span style={{
                              width: '18px',
                              height: '18px',
                              borderRadius: '50%',
                              background: '#16a34a',
                              color: '#ffffff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.72rem',
                              fontWeight: 900
                            }}>✓</span>
                            Exoneración de impuestos
                          </div>
                        )}
                      </div>

                      {/* Cliente, Contenedor (+ Vehículo), Yarda de salida y Operador */}
                      <div style={{
                        marginTop: '0.65rem',
                        background: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        borderRadius: '10px',
                        padding: '0.6rem 0.75rem',
                        textAlign: 'center',
                        lineHeight: 1.4
                      }}>
                        {(leadContact?.nombre || saveQuoteName) && (
                          <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#1d4ed8', marginBottom: '2px' }}>
                            👤 Cliente: {leadContact?.nombre || saveQuoteName}
                          </div>
                        )}
                        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0a1931' }}>
                          📦 {tipoCont}{vehiculosContTexto ? ` + 🚗 ${vehiculosContTexto}` : ''}
                        </div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
                          🏢 Sale desde yarda: {yardaContTxt}
                        </div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginTop: '2px' }}>
                          📍 Destino: {destinoContTxt}
                        </div>
                      </div>

                      {/* Lista de beneficios */}
                      <div style={{ display: 'flex', flexDirection: 'column', marginTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                        {beneficiosCont.map((b, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem',
                              padding: '0.52rem 0.3rem',
                              borderBottom: idx < beneficiosCont.length - 1 ? '1px solid #f1f5f9' : 'none'
                            }}
                          >
                            <span style={{ fontSize: '1.55rem', width: '36px', textAlign: 'center', flexShrink: 0 }}>{b.icon}</span>
                            <div style={{ width: '1px', height: '30px', background: '#cbd5e1', flexShrink: 0 }} />
                            <div style={{ lineHeight: 1.25 }}>
                              <div style={{
                                display: 'inline-block',
                                fontSize: '0.95rem',
                                fontWeight: 800,
                                color: '#0a1931',
                                ...(b.highlight ? { background: '#dbeafe', padding: '1px 8px', borderRadius: '8px' } : {})
                              }}>
                                {b.titulo}
                              </div>
                              <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 500, marginTop: '1px' }}>
                                {b.desc}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Opciones adicionales */}
                      <div style={{
                        marginTop: '0.75rem',
                        background: '#f1f5f9',
                        borderRadius: '12px',
                        padding: '0.75rem 0.85rem',
                        display: 'grid',
                        gridTemplateColumns: '1fr 1.5fr',
                        alignItems: 'center',
                        gap: '0.75rem'
                      }}>
                        <div style={{ borderRight: '1px solid #cbd5e1', paddingRight: '0.5rem' }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0a1931', lineHeight: 1.2 }}>
                            Opciones adicionales
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#475569' }}>(según su necesidad)</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
                            🚚 Recolección / carga a domicilio en USA
                          </div>
                          <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#2563eb', marginTop: '3px' }}>
                            Por cotizar
                          </div>
                        </div>
                      </div>

                      {/* Vigencia 30 días */}
                      <div style={{
                        marginTop: '0.65rem',
                        textAlign: 'center',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        color: '#64748b'
                      }}>
                        📅 Cotización válida por 30 días (vigencia hasta el {fechaVigenciaCont})
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* TOTAL ESTIMADO ARRIBA (vista Detalle / Desglose Contenedores) */}
                      <div style={{
                        marginBottom: '0.9rem',
                        padding: '0.75rem 0.95rem',
                        background: 'rgba(22, 163, 74, 0.08)',
                        border: '1.5px solid rgba(22, 163, 74, 0.35)',
                        borderRadius: '10px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <div>
                          <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-primary)' }}>TOTAL ESTIMADO</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Todos los cargos incluidos (USD)</div>
                        </div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#16a34a' }}>
                          {fmtUsd(selectedYardQuote.precio_total_usd)}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                        {selectedYardQuote.desglose.map((sec, sIdx) => {
                          const sub = sec.rubros.reduce((acc, r) => acc + r.monto, 0);
                          return (
                            <div
                              key={sIdx}
                              style={{
                                background: 'var(--bg-color)',
                                border: '1px solid var(--border-color)',
                                borderRadius: '8px',
                                padding: '0.7rem 0.85rem'
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', borderBottom: '1px dashed var(--border-color)', paddingBottom: '0.35rem' }}>
                                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--accent-color)', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                                  {sec.titulo}
                                </span>
                                <span style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                  {fmtUsd(sub)}
                                </span>
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                {sec.rubros.map((r, rIdx) => (
                                  <div key={rIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', fontSize: '0.86rem' }}>
                                    <div style={{ color: 'var(--text-primary)' }}>
                                      <div>{r.concepto}</div>
                                      {r.nota && (
                                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '1px' }}>
                                          * {r.nota}
                                        </div>
                                      )}
                                    </div>
                                    <span style={{ fontWeight: 400, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                                      {fmtUsd(r.monto)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </>
                );
              })()}

              {quotePopupTab !== 'resumen' && (
                <div style={{
                  marginTop: '0.85rem',
                  padding: '0.55rem 0.75rem',
                  background: 'rgba(217, 119, 6, 0.08)',
                  border: '1px solid rgba(217, 119, 6, 0.32)',
                  borderRadius: '8px',
                  fontSize: '0.74rem',
                  lineHeight: 1.45,
                  color: 'var(--text-primary)'
                }}>
                  <div style={{ fontWeight: 800, color: '#b45309', marginBottom: '2px' }}>⚠ Notas importantes</div>
                  {String(selectedYardQuote.destinoPais || '').toLowerCase().includes('guatemala') && (
                    <div>• <strong>Puesto en aduana en Guatemala:</strong> el trámite aduanal es aparte y los impuestos dependen del vehículo y las leyes vigentes de Guatemala.</div>
                  )}
                  <div>• <strong>No incluye grúa</strong> a la yarda (se cotiza por aparte).</div>
                  {(selectedYardQuote.esSoloVehiculos || selectedYardQuote.conVehiculo) && (
                    <>
                      <div>• <strong>Medidas estimadas</strong> (defensas o accesorios pueden variar el precio).</div>
                      <div>• Contrato requiere <strong>título y 4 fotos</strong> (frente, lados y atrás).</div>
                    </>
                  )}
                </div>
              )}

              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    const liveGrua = parseFloat(gruaAYardaUsd);
                    const quotePayload = {
                      ...selectedYardQuote,
                      grua_usd: !isNaN(liveGrua) && liveGrua > 0 ? Number(liveGrua.toFixed(2)) : Number(selectedYardQuote.grua_usd || 0)
                    };
                    if (quotePopupTab === 'resumen') {
                      if (selectedYardQuote.esSoloVehiculos && selectedYardQuote.sinCarga && selectedYardQuote.conCarga) {
                        handleCopyCommercialImage(quotePayload);
                      } else {
                        handleCopyContainerCommercialImage(quotePayload);
                      }
                    } else {
                      handleCopyQuoteImage(quotePayload);
                    }
                  }}
                  disabled={copyImageStatus === 'copying'}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    padding: '0.7rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: copyImageStatus === 'copied' || copyImageStatus === 'downloaded'
                      ? '#15803d'
                      : 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                    color: '#ffffff',
                    fontSize: '0.92rem',
                    fontWeight: 800,
                    cursor: copyImageStatus === 'copying' ? 'wait' : 'pointer',
                    boxShadow: '0 3px 10px rgba(18, 140, 126, 0.25)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {copyImageStatus === 'copied' ? (
                    <><Check size={17} strokeWidth={2.5} /> ¡Imagen copiada! Pégala en WhatsApp (Ctrl + V)</>
                  ) : copyImageStatus === 'downloaded' ? (
                    <><Check size={17} strokeWidth={2.5} /> Imagen descargada (lista para enviar en WhatsApp)</>
                  ) : copyImageStatus === 'copying' ? (
                    <><Loader2 size={17} className="spin-animation" /> Generando imagen...</>
                  ) : (
                    <><Copy size={17} /> {quotePopupTab === 'resumen' ? 'Copiar imagen comercial para WhatsApp' : 'Copiar imagen del detalle para WhatsApp'}</>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSaveQuoteStatus('idle');
                    setSaveQuoteError('');
                    setSavedQuoteId(null);
                    setShowSaveQuoteModal(true);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    padding: '0.7rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #022054 0%, #2865AF 100%)',
                    color: '#ffffff',
                    fontSize: '0.92rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 3px 10px rgba(2, 32, 84, 0.25)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Save size={17} /> Guardar cotización
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Popup previo a Cotizar: pide Nombre y Teléfono antes de mostrar y guarda histórico automático */}
        {showPreQuoteLeadModal && createPortal(
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(2, 16, 40, 0.68)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
              zIndex: 10070
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '410px',
                background: 'var(--panel-bg)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '14px',
                padding: '1.35rem',
                boxShadow: '0 20px 54px rgba(0, 0, 0, 0.38)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <User size={19} color="#2865AF" />
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Antes de ver tu cotización</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPreQuoteLeadModal(false)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px' }}
                >
                  <X size={18} />
                </button>
              </div>
              <p style={{ margin: '0 0 0.9rem 0', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                Ingresa tu nombre y número de teléfono para generar y guardar tu historial de cotizaciones (puedes cotizar varias opciones sin volver a ingresarlos).
              </p>

              <form onSubmit={handlePreQuoteLeadSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '4px' }}>
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    required
                    autoFocus
                    placeholder="Ej. Juan Pérez"
                    value={leadNameInput}
                    onChange={(e) => setLeadNameInput(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.62rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.94rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '4px' }}>
                    <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700 }}>
                      Teléfono / WhatsApp *
                    </label>
                    {supportsContactPicker && (
                      <button
                        type="button"
                        onClick={handlePickMobileContact}
                        style={{
                          background: 'rgba(37, 99, 235, 0.1)',
                          color: '#2563eb',
                          border: '1px solid rgba(37, 99, 235, 0.3)',
                          borderRadius: '6px',
                          padding: '0.2rem 0.5rem',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        📱 Usar número del teléfono
                      </button>
                    )}
                  </div>
                  <input
                    type="tel"
                    name="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    required
                    placeholder="Ej. +1 (555) 123-4567 o 7491-2791"
                    value={leadPhoneInput}
                    onChange={(e) => setLeadPhoneInput(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.62rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.94rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {leadError && (
                  <div style={{ color: '#ef4444', fontSize: '0.8rem', fontWeight: 600 }}>
                    ⚠ {leadError}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '0.6rem', marginTop: '0.2rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowPreQuoteLeadModal(false)}
                    style={{
                      width: '100%',
                      padding: '0.72rem 0.9rem',
                      borderRadius: '9px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-color)',
                      color: 'var(--text-primary)',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      cursor: 'pointer'
                    }}
                  >
                    ← Regresar
                  </button>
                  <button
                    type="submit"
                    style={{
                      width: '100%',
                      padding: '0.72rem 1rem',
                      borderRadius: '9px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #022054 0%, #2865AF 100%)',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.92rem',
                      cursor: 'pointer'
                    }}
                  >
                    Continuar →
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

        {/* Popup para Guardar Cotización (Nombre y Teléfono) */}
        {showSaveQuoteModal && selectedYardQuote && createPortal(
          <div
            onClick={() => { if (saveQuoteStatus !== 'saving') setShowSaveQuoteModal(false); }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(2, 16, 40, 0.65)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
              zIndex: 10060
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '420px',
                background: 'var(--panel-bg)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '14px',
                padding: '1.25rem',
                boxShadow: '0 18px 48px rgba(0, 0, 0, 0.35)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Save size={19} color="#2865AF" />
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Guardar Cotización</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSaveQuoteModal(false)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px' }}
                >
                  <X size={18} />
                </button>
              </div>

              {saveQuoteStatus === 'saved' ? (
                <div style={{ textAlign: 'center', padding: '0.75rem 0.25rem' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: 'rgba(22, 163, 74, 0.14)',
                    color: '#16a34a',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '0.65rem'
                  }}>
                    <Check size={26} strokeWidth={2.5} />
                  </div>
                  <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#15803d', marginBottom: '0.35rem' }}>
                    ¡Cotización guardada exitosamente!
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                    {savedQuoteId ? `Número de registro: #${savedQuoteId}. ` : ''}
                    Se guardaron tus datos, ruta, {selectedYardQuote.esSoloVehiculos ? 'vehículos' : 'contenedor'} y el detalle completo de costos.
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSaveQuoteModal(false)}
                    style={{
                      width: '100%',
                      padding: '0.65rem 1rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#022054',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      cursor: 'pointer'
                    }}
                  >
                    Cerrar
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveQuoteSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  <div style={{
                    background: 'var(--bg-color)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    padding: '0.55rem 0.7rem',
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.4
                  }}>
                    <div><strong style={{ color: 'var(--text-primary)' }}>Ruta:</strong> {resolvedLocation || (city && state ? `${city}, ${state}` : (zipCode || selectedYardQuote.ubicacion))} → {selectedYardQuote.destinoPais || 'El Salvador'}</div>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>{selectedYardQuote.esSoloVehiculos ? 'Vehículo(s):' : 'Espacio:'}</strong>{' '}
                      {selectedYardQuote.esSoloVehiculos
                        ? (vehicles.map((v) => [v.anio, v.marca, v.modelo].filter(Boolean).join(' ')).join(', ') || 'Vehículo')
                        : `${selectedYardQuote.tipo || containerSize || 'Contenedor'}${selectedYardQuote.conVehiculo && vehicles.length > 0 ? ` + ${vehicles.map((v) => [v.anio, v.marca, v.modelo].filter(Boolean).join(' ')).join(', ')}` : ''}`}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '4px' }}>
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      required
                      autoFocus
                      placeholder="Ej. Juan Pérez"
                      value={saveQuoteName}
                      onChange={(e) => setSaveQuoteName(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-color)',
                        color: 'var(--text-primary)',
                        fontSize: '0.92rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '4px' }}>
                      Número de teléfono *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="Ej. +1 (555) 123-4567 o 7491-2791"
                      value={saveQuotePhone}
                      onChange={(e) => setSaveQuotePhone(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-color)',
                        color: 'var(--text-primary)',
                        fontSize: '0.92rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {saveQuoteError && (
                    <div style={{ color: '#ef4444', fontSize: '0.8rem', fontWeight: 600 }}>
                      ⚠ {saveQuoteError}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.2rem' }}>
                    <button
                      type="button"
                      onClick={() => setShowSaveQuoteModal(false)}
                      disabled={saveQuoteStatus === 'saving'}
                      style={{
                        flex: 1,
                        padding: '0.65rem 0.8rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-color)',
                        color: 'var(--text-primary)',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        cursor: 'pointer'
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={saveQuoteStatus === 'saving'}
                      style={{
                        flex: 1.4,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.45rem',
                        padding: '0.65rem 0.8rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #022054 0%, #2865AF 100%)',
                        color: '#ffffff',
                        fontWeight: 800,
                        fontSize: '0.88rem',
                        cursor: saveQuoteStatus === 'saving' ? 'wait' : 'pointer'
                      }}
                    >
                      {saveQuoteStatus === 'saving' ? (
                        <><Loader2 size={16} className="spin-animation" /> Guardando...</>
                      ) : (
                        <><Save size={16} /> Confirmar y guardar</>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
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
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* MODAL DE EDICIÓN DE VEHÍCULO */}
      {editingVehicleId && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--accent-color)', borderRadius: '12px', padding: '2rem', width: '90%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Car size={24} color="var(--accent-color)" /> Datos del Vehículo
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
                        onBlur={() => {
                          if (v.marca && v.modelo && v.anio && v.tipoBase === 'Vehículo') {
                            if (vehicleDebounceRef.current[v.id]) clearTimeout(vehicleDebounceRef.current[v.id]);
                            searchVehicleDimensions(v.id, v.marca, v.modelo, v.anio);
                          }
                        }}
                        style={{ ...simpleInputStyle, cursor: 'pointer' }}
                      >
                        <option value="">Seleccione...</option>
                        {(() => {
                          const currentYear = new Date().getFullYear();
                          const maxYear = currentYear + 1;
                          const isGtDest = isVehicleMode
                            ? (selectedDestCountry?.codigo === 'GT')
                            : String(containerDestCode || '').startsWith('GT');
                          const numYears = isGtDest
                            ? (maxYear - 1960)
                            : (v.tipoBase === 'Camión' ? 15 : 8);
                          return Array.from({ length: numYears + 1 }, (_, i) => maxYear - i).map(y => (
                            <option key={y} value={y}>{y}</option>
                          ));
                        })()}
                      </select>
                      {(() => {
                        const isGtDest = isVehicleMode
                          ? (selectedDestCountry?.codigo === 'GT')
                          : String(containerDestCode || '').startsWith('GT');
                        if (isGtDest) return null;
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
                      onBlur={() => {
                        if (v.marca && v.modelo && v.anio && v.tipoBase === 'Vehículo') {
                          if (vehicleDebounceRef.current[v.id]) clearTimeout(vehicleDebounceRef.current[v.id]);
                          searchVehicleDimensions(v.id, v.marca, v.modelo, v.anio);
                        }
                      }}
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
                      onBlur={() => {
                        if (v.marca && v.modelo && v.anio && v.tipoBase === 'Vehículo') {
                          if (vehicleDebounceRef.current[v.id]) clearTimeout(vehicleDebounceRef.current[v.id]);
                          searchVehicleDimensions(v.id, v.marca, v.modelo, v.anio);
                        }
                      }}
                      style={{ ...simpleInputStyle, paddingRight: '2.5rem' }}
                    />

                    {v.modelOptions && v.modelOptions.length > 0 && (
                      <datalist id={`models-list-${v.id}`}>
                        {v.modelOptions.map(opt => (
                          <option key={opt.id} value={opt.name} />
                        ))}
                      </datalist>
                    )}

                    {v.loadingAPI && (
                      <>
                        <div style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(10%)' }}>
                          <Loader2 size={18} color="var(--accent-color)" className="spin-animation" />
                        </div>
                        <div style={{ marginTop: '8px', color: '#38bdf8', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.2)', padding: '7px 12px', borderRadius: '6px' }}>
                          <Loader2 size={15} color="#38bdf8" className="spin-animation" />
                          <span>Consultando base de datos, CarAPI e Inteligencia Artificial (Plan C)...</span>
                        </div>
                      </>
                    )}

                    {v.notFound && !v.loadingAPI && (
                      <div style={{ marginTop: '8px', color: '#d97706', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(217, 119, 6, 0.1)', padding: '8px', borderRadius: '6px' }}>
                        <span>⚠</span> No encontramos medidas para este modelo. Por favor digítalas manualmente.
                      </div>
                    )}

                    {v.trim && !v.notFound && !v.loadingAPI && (v.isAI || (v.trim && v.trim.includes('Plan C'))) && (
                      <div style={{ marginTop: '8px', color: '#c084fc', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(192, 132, 252, 0.12)', border: '1px solid rgba(192, 132, 252, 0.3)', padding: '7px 12px', borderRadius: '6px' }}>
                        <Sparkles size={16} color="#c084fc" />
                        <span><strong>Plan C (IA):</strong> Medidas obtenidas con Inteligencia Artificial: {v.trim}</span>
                      </div>
                    )}

                    {v.trim && !v.notFound && !v.loadingAPI && (v.isFallback || (v.trim && v.trim.includes('Plan B'))) && (
                      <div style={{ marginTop: '8px', color: '#38bdf8', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.25)', padding: '7px 12px', borderRadius: '6px' }}>
                        <CheckCircle2 size={16} color="#38bdf8" />
                        <span><strong>Plan B:</strong> {v.trim}</span>
                      </div>
                    )}

                    {v.trim && !v.notFound && !v.loadingAPI && !v.isAI && !v.isFallback && !(v.trim && (v.trim.includes('Plan B') || v.trim.includes('Plan C'))) && (
                      <div style={{ marginTop: '8px', color: '#3fb950', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(63, 185, 80, 0.1)', border: '1px solid rgba(63, 185, 80, 0.25)', padding: '7px 12px', borderRadius: '6px' }}>
                        <CheckCircle2 size={16} color="#3fb950" />
                        <span><strong>Plan A (Oficial):</strong> Medidas obtenidas: {v.trim}</span>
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
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border-color)' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.95rem', color: 'var(--text-primary)', cursor: 'pointer', userSelect: 'none' }}>
                            <input type="checkbox" checked={Boolean(v.conCamper)} onChange={(e) => handleVehicleChange(v.id, 'conCamper', e.target.checked)} style={{ cursor: 'pointer', width: '18px', height: '18px' }} />
                            Camper
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.95rem', color: 'var(--text-primary)', cursor: 'pointer', userSelect: 'none' }}>
                            <input type="checkbox" checked={Boolean(v.conLlantasAltas)} onChange={(e) => handleVehicleChange(v.id, 'conLlantasAltas', e.target.checked)} style={{ cursor: 'pointer', width: '18px', height: '18px' }} />
                            Llantas altas
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.95rem', color: 'var(--text-primary)', cursor: 'pointer', userSelect: 'none' }}>
                            <input type="checkbox" checked={Boolean(v.conEstructuraHierro)} onChange={(e) => handleVehicleChange(v.id, 'conEstructuraHierro', e.target.checked)} style={{ cursor: 'pointer', width: '18px', height: '18px' }} />
                            Estructura de hierro
                          </label>
                        </div>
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
              <User size={24} color="var(--accent-color)" /> Datos del Cliente
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Fecha de Cotización</label>
                <input
                  type="date"
                  value={fechaCotizacion}
                  onChange={e => setFechaCotizacion(e.target.value)}
                  style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Nombre Completo</label>
                <input
                  type="text"
                  placeholder="Ej: Juan Pérez"
                  value={clientName}
                  onChange={e => setClientName(e.target.value)}
                  style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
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
                  style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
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
                  style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
                >
                  <option value="">Seleccione...</option>
                  <option value="USA">USA</option>
                  <option value="El Salvador">El Salvador</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>¿Desea contenedor de 20 o 40?</label>
                <select
                  value={tipoContenedor}
                  onChange={e => setTipoContenedor(e.target.value)}
                  style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
                >
                  <option value="">Seleccione...</option>
                  <option value="20">Contenedor de 20'</option>
                  <option value="40">Contenedor de 40'</option>
                  <option value="20 o 40">20' o 40' (Indiferente)</option>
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
                    style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Contacto Alterno (Tel)</label>
                  <input
                    type="text"
                    placeholder="Ej: (555) 555-5555"
                    value={contactoAlternoTelefono}
                    onChange={e => setContactoAlternoTelefono(e.target.value)}
                    style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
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
                      style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
                    />
                    <input
                      type="text"
                      placeholder="Parentesco"
                      value={parentescoTercero}
                      onChange={e => setParentescoTercero(e.target.value)}
                      style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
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
                      style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
                    />
                    <input
                      type="text"
                      placeholder="Parentesco"
                      value={parentescoCuarto}
                      onChange={e => setParentescoCuarto(e.target.value)}
                      style={{ ...simpleInputStyle, padding: '0.5rem 0.75rem', fontSize: '0.95rem' }}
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
                    setTipoContenedor(backupClient.tipoContenedor || '');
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
