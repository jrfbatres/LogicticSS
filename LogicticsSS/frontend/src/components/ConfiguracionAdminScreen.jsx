import React, { useState, useEffect, useCallback } from 'react';
import {
  Lock, LogOut, ArrowLeft, Settings, Ship, Car, Landmark, ClipboardList,
  KeyRound, Save, Check, Loader2, RefreshCw, AlertCircle, Eye, EyeOff, Plus, Package, MapPin
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';

const TOKEN_STORAGE_KEY = 'tss_admin_jwt';

const CARGOS_GRUPOS = [
  {
    titulo: 'Costos de Menaje y Aduana',
    subtitulo: 'Tasas aduanales, descarga, conteo, gestión de menaje y pólizas (USD)',
    items: [
      { clave: 'aduana_menaje', label: 'Tasa aduanal de menaje' },
      { clave: 'aduana_tramite_menaje', label: 'Declaración y gestión de menaje' },
      { clave: 'aduana_conteo_menaje', label: 'Inspección y conteo de menaje' },
      { clave: 'aduana_gestion_mercaderia_vehiculo', label: 'Gestión administrativa de mercadería (póliza de menaje)' },
      { clave: 'aduana_multa_mala_declaracion', label: 'Multa por mala declaración (reembolsable)' },
      { clave: 'aduana_descarga', label: 'Gestión y papeleo de desaduanaje (guía y póliza)' },
      { clave: 'aduana_descarga_vehiculo_contenedor', label: 'Descarga de Vehículo de Contenedor' },
      { clave: 'ayudante_descarga_sv_usd', label: "Ayudante de descarga c/u — El Salvador (4 en 40', 2 en 20'/10')" },
      { clave: 'aduana_vehiculo', label: 'Tasa aduanal de vehículo' },
      { clave: 'aduana_tramite_vehiculo', label: 'Trámite de vehículo — póliza y características' }
    ]
  },
  {
    titulo: 'Trámites de Placas (El Salvador)',
    subtitulo: 'Emisión de gases, experticia y placas (USD)',
    items: [
      { clave: 'placas_emision_gases', label: 'Emisión de gases' },
      { clave: 'placas_experticia_estandar', label: 'Experticia (estándar)' },
      { clave: 'placas_experticia_grande', label: 'Experticia (grande / marcas especiales)' },
      { clave: 'placas_costo', label: 'Placas y tarjeta de circulación' }
    ]
  },
  {
    titulo: 'Nuestros Servicios, Ganancia y Cargo de BL',
    subtitulo: 'Porcentaje de ganancia sobre el total con topes máximos configurables (aplica a El Salvador y Guatemala)',
    items: [
      { clave: 'ganancia_vehiculo_pct', label: 'Ganancia / margen sobre el total (%)', unit: '%' },
      { clave: 'iva_servicios_pct', label: 'IVA sobre Nuestros Servicios (%)', unit: '%' },
      { clave: 'servicio_solo_vehiculo', label: 'Tope máximo ganancia — 1 Vehículo' },
      { clave: 'servicio_dos_vehiculos', label: 'Tope máximo ganancia — 2 Vehículos' },
      { clave: 'servicio_solo_contenedor', label: 'Tope máximo ganancia — Solo Contenedor (sin vehículo)' },
      { clave: 'servicio_menaje_y_vehiculo', label: 'Tope máximo ganancia — Contenedor con Vehículo' },
      { clave: 'cargo_bl_contenedor', label: 'Cargo de BL — Contenedores' },
      { clave: 'margen_flete_maritimo_pct', label: 'Porcentaje de margen sobre flete marítimo (%)', unit: '%' }
    ]
  }
];

const CONTENEDOR_DESTINOS = [
  { codigo: 'SV', label: '🇸🇻 El Salvador', tipos: ['10', '20', '40'] },
  { codigo: 'GT_CITY', label: '🇬🇹 Ciudad de Guatemala', tipos: ['10', '20', '40', '45'] },
  { codigo: 'GT_PB', label: '🇬🇹 Puerto Barrios, Guatemala', tipos: ['40', '40_nor', '45'] }
];

const TIPO_LABELS = {
  '10': "10 pies",
  '20': "20 pies",
  '40': "40 pies",
  '40_nor': "40' NOR",
  '45': "45 pies"
};

const VEHICULO_RANGOS_PIES = {
  pequenos: "Hasta 15' largo · Alto ≤ 5'0\" (≤ 4.57 m)",
  pequenos_2: "Hasta 15' largo · Alto ≤ 5'3\" (GT DE: 15'1\" a 15'6\")",
  medianos: "15'1\" a 16'0\" largo · Alto ≤ 5'6\" (GT DE: 15'7\" a 16'6\")",
  grandes: "16'1\" a 16'11\" largo (hasta 17' · ≤ 5.16 m)",
  extragrandes: "17'0\" a 17'11\" largo (hasta 18' · ≤ 5.46 m)",
  extragrandes_1: "18'0\" a 18'11\" largo (GT hasta 20' · ≤ 5.77 m)",
  sobredimensionados: "19'0\" a 21'11\" largo (Sobredimensionados)",
  moto_piso_7: "Hasta 7'0\" largo (sobre piso)",
  moto_piso_7_up: "Desde 7'1\" en adelante (sobre piso)",
  moto_pickup: "Motocicleta en cama de pickup",
  cuatrimoto_7: "Hasta 7'0\" largo (ATV / Cuatrimoto)",
  cuatrimoto_7_10: "7'1\" a 10'0\" largo (ATV / Cuatrimoto)",
  cuatrimoto_10_up: "Más de 10'0\" largo (tarifa de auto)",
  carga_repuestos: "Mercadería / carga dentro del vehículo",
  extra_camper: "Recargo opcional: Camper instalado",
  extra_llantas_altas: "Recargo opcional: Llantas altas / lift",
  extra_estructura_hierro: "Recargo opcional: Estructura de hierro / rack"
};

function ConfiguracionAdminScreen({ onBackToLanding }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const [adminUser, setAdminUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Admin panel state
  const [activeTab, setActiveTab] = useState('proveedores'); // 'proveedores' | 'vehiculos' | 'cargos' | 'cotizaciones' | 'seguridad'
  const [loadingData, setLoadingData] = useState(false);
  const [proveedores, setProveedores] = useState([]);
  const [cargos, setCargos] = useState({});
  const [fleteSv, setFleteSv] = useState([]);
  const [cotizaciones, setCotizaciones] = useState([]);
  const [expandedQuoteId, setExpandedQuoteId] = useState(null);
  const [quoteSearch, setQuoteSearch] = useState('');

  // Filters & drafts
  const [contDest, setContDest] = useState('SV');
  const [vehPais, setVehPais] = useState('SV');
  const [savingKey, setSavingKey] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Local editable drafts
  const [cargoDrafts, setCargoDrafts] = useState({});
  const [provBlDrafts, setProvBlDrafts] = useState({});
  const [contDrafts, setContDrafts] = useState({}); // key: `${yardaId}|${dest}|${tipo}` -> { precio_usd, descarga_usd }
  const [palletDrafts, setPalletDrafts] = useState({}); // key: rule.id -> { cantidad_min, cantidad_max, tipo_calculo, precio_usd }
  const [vehDrafts, setVehDrafts] = useState({});   // key: `${yardaId}|${pais}|${cat}` -> precio_usd
  const [fleteDrafts, setFleteDrafts] = useState({}); // key: rule.id -> { tarifa_base_usd, precio_por_km_usd, margen_porcentaje, tarifa_minima_usd }

  // Formularios para agregar proveedor, yarda y regla de pallet
  const [showNewProvForm, setShowNewProvForm] = useState(false);
  const [newProv, setNewProv] = useState({ nombre: '', cargo_bl_usd: '25', notas: '' });
  const [addingYardaProvId, setAddingYardaProvId] = useState(null);
  const [newYarda, setNewYarda] = useState({ nombre: '', ciudad: '', estado: '', codigo_estado: '', direccion: '', latitud: '', longitud: '' });
  const [yardaDrafts, setYardaDrafts] = useState({});
  const [addingPalletProvId, setAddingPalletProvId] = useState(null);
  const [newPalletRule, setNewPalletRule] = useState({ yarda_id: '', cantidad_min: '1', cantidad_max: '1', tipo_calculo: 'TOTAL_FIJO', precio_usd: '' });

  // Change password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setErrorMsg('');
    setTimeout(() => setToastMsg(''), 3200);
  };

  const authHeaders = useCallback((tk = token) => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${tk}`
  }), [token]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken('');
    setAdminUser(null);
    setProveedores([]);
    setCotizaciones([]);
  }, []);

  const loadAllConfigData = useCallback(async (tk = token) => {
    if (!tk) return;
    setLoadingData(true);
    setErrorMsg('');
    try {
      const [allRes, quotesRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/proveedores-yardas`, { headers: authHeaders(tk) }),
        fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/cotizaciones?limit=100`, { headers: authHeaders(tk) })
      ]);
      if (allRes.status === 401 || allRes.status === 403) {
        handleLogout();
        return;
      }
      const allJson = await allRes.json();
      const quotesJson = quotesRes.ok ? await quotesRes.json() : { data: [] };

      if (allJson.success) {
        const provs = allJson.data || [];
        setProveedores(provs);
        setCargos(allJson.cargos || {});
        setFleteSv(allJson.flete_terrestre_sv || []);

        // Initialize drafts
        const cDraft = {};
        for (const [k, v] of Object.entries(allJson.cargos || {})) {
          cDraft[k] = String(v);
        }
        setCargoDrafts(cDraft);

        const pBl = {};
        const ctD = {};
        const plD = {};
        const vD = {};
        const yD = {};
        for (const p of provs) {
          pBl[p.id] = String(p.cargo_bl_usd ?? 25);
          for (const y of (p.yardas || [])) {
            yD[y.id] = {
              nombre: y.nombre || '',
              ciudad: y.ciudad || '',
              estado: y.estado || '',
              codigo_estado: y.codigo_estado || '',
              direccion: y.direccion || '',
              latitud: y.latitud !== null && y.latitud !== undefined ? String(y.latitud) : '',
              longitud: y.longitud !== null && y.longitud !== undefined ? String(y.longitud) : '',
              habilitado: Boolean(y.habilitado)
            };
            for (const [dest, mapTipos] of Object.entries(y.tarifas_por_destino || {})) {
              for (const [tipo, info] of Object.entries(mapTipos || {})) {
                ctD[`${y.id}|${dest}|${tipo}`] = {
                  precio_usd: info.precio_usd !== null && info.precio_usd !== undefined ? String(info.precio_usd) : '',
                  descarga_usd: info.descarga_usd !== null && info.descarga_usd !== undefined ? String(info.descarga_usd) : ''
                };
              }
            }
            for (const listPallets of Object.values(y.tarifas_pallets_por_destino || {})) {
              for (const pr of (listPallets || [])) {
                plD[pr.id] = {
                  cantidad_min: String(pr.cantidad_min ?? 1),
                  cantidad_max: pr.cantidad_max !== null && pr.cantidad_max !== undefined ? String(pr.cantidad_max) : '',
                  tipo_calculo: pr.tipo_calculo || 'TOTAL_FIJO',
                  precio_usd: pr.precio_usd !== null && pr.precio_usd !== undefined ? String(pr.precio_usd) : ''
                };
              }
            }
            for (const [pais, mapCats] of Object.entries(y.tarifas_vehiculos_por_pais || {})) {
              for (const [cat, info] of Object.entries(mapCats || {})) {
                vD[`${y.id}|${pais}|${cat}`] = String(info.precio_usd ?? '');
              }
            }
          }
        }
        setProvBlDrafts(pBl);
        setContDrafts(ctD);
        setPalletDrafts(plD);
        setVehDrafts(vD);
        setYardaDrafts(yD);

        const fD = {};
        for (const r of (allJson.flete_terrestre_sv || [])) {
          fD[r.id] = {
            tarifa_base_usd: String(r.tarifa_base_usd),
            precio_por_km_usd: String(r.precio_por_km_usd),
            margen_porcentaje: String(r.margen_porcentaje),
            tarifa_minima_usd: String(r.tarifa_minima_usd)
          };
        }
        setFleteDrafts(fD);
      }

      if (quotesJson.success && Array.isArray(quotesJson.data)) {
        setCotizaciones(quotesJson.data);
      }
    } catch (err) {
      setErrorMsg('Error cargando configuración: ' + err.message);
    } finally {
      setLoadingData(false);
    }
  }, [token, authHeaders, handleLogout]);

  // Verify existing JWT on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const json = await res.json();
        if (!cancelled && res.ok && json.success && json.user) {
          setAdminUser(json.user);
          await loadAllConfigData(token);
        } else if (!cancelled) {
          handleLogout();
        }
      } catch {
        if (!cancelled) handleLogout();
      } finally {
        if (!cancelled) setCheckingAuth(false);
      }
    })();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.token) {
        throw new Error(json.error || 'Credenciales inválidas.');
      }
      localStorage.setItem(TOKEN_STORAGE_KEY, json.token);
      setToken(json.token);
      setAdminUser(json.user);
      setPassword('');
      await loadAllConfigData(json.token);
    } catch (err) {
      setLoginError(err.message || 'No se pudo iniciar sesión.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSaveProviderBl = async (provId) => {
    const val = parseFloat(provBlDrafts[provId]);
    if (isNaN(val) || val < 0) return setErrorMsg('Ingresa un monto válido para Cargo de BL.');
    setSavingKey(`prov-${provId}`);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/proveedores/${provId}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ cargo_bl_usd: val })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error guardando proveedor');
      showToast('Cargo de BL de proveedor actualizado.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleCreateProvider = async (e) => {
    e.preventDefault();
    if (!newProv.nombre.trim()) return setErrorMsg('Ingresa el nombre del proveedor.');
    setSavingKey('new-prov');
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/proveedores`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          nombre: newProv.nombre.trim(),
          cargo_bl_usd: parseFloat(newProv.cargo_bl_usd) || 25,
          notas: newProv.notas.trim() || null,
          habilitado: true
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error creando proveedor');
      setNewProv({ nombre: '', cargo_bl_usd: '25', notas: '' });
      setShowNewProvForm(false);
      await loadAllConfigData();
      showToast(`Proveedor "${json.data.nombre}" creado correctamente.`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleCreateYarda = async (e, provId) => {
    e.preventDefault();
    if (!newYarda.nombre.trim() || !newYarda.ciudad.trim() || !newYarda.estado.trim()) {
      return setErrorMsg('Nombre, ciudad y estado de la yarda son requeridos.');
    }
    const lat = parseFloat(newYarda.latitud);
    const lng = parseFloat(newYarda.longitud);
    if (isNaN(lat) || isNaN(lng)) return setErrorMsg('Latitud y longitud válidas son requeridas.');
    setSavingKey(`new-yarda-${provId}`);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/yardas`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          proveedor_id: provId,
          nombre: newYarda.nombre.trim(),
          ciudad: newYarda.ciudad.trim(),
          estado: newYarda.estado.trim(),
          codigo_estado: newYarda.codigo_estado.trim().toUpperCase() || null,
          direccion: newYarda.direccion.trim() || null,
          latitud: lat,
          longitud: lng,
          habilitado: true
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error creando yarda');
      setNewYarda({ nombre: '', ciudad: '', estado: '', codigo_estado: '', direccion: '', latitud: '', longitud: '' });
      setAddingYardaProvId(null);
      await loadAllConfigData();
      showToast(`Yarda "${json.data.nombre}" agregada correctamente.`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleSaveYarda = async (yardaId) => {
    const d = yardaDrafts[yardaId];
    if (!d) return;
    const lat = parseFloat(d.latitud);
    const lng = parseFloat(d.longitud);
    if (isNaN(lat) || isNaN(lng)) return setErrorMsg('Latitud y longitud válidas son requeridas.');
    setSavingKey(`yarda-${yardaId}`);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/yardas/${yardaId}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          nombre: d.nombre.trim(),
          ciudad: d.ciudad.trim(),
          estado: d.estado.trim(),
          codigo_estado: d.codigo_estado.trim().toUpperCase() || null,
          direccion: d.direccion.trim() || null,
          latitud: lat,
          longitud: lng,
          habilitado: Boolean(d.habilitado)
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error actualizando yarda');
      await loadAllConfigData();
      showToast(`Yarda "${d.nombre}" actualizada.`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleSavePalletRate = async (ruleId) => {
    const d = palletDrafts[ruleId];
    if (!d) return;
    setSavingKey(`pallet-${ruleId}`);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/tarifas-pallets/${ruleId}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          cantidad_min: parseInt(d.cantidad_min, 10) || 1,
          cantidad_max: d.cantidad_max === '' ? null : parseInt(d.cantidad_max, 10),
          tipo_calculo: d.tipo_calculo || 'TOTAL_FIJO',
          precio_usd: d.precio_usd === '' ? null : parseFloat(d.precio_usd)
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error guardando tarifa de pallet');
      showToast('Tarifa de pallet actualizada.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleCreatePalletRule = async (e) => {
    e.preventDefault();
    if (!newPalletRule.yarda_id) return setErrorMsg('Selecciona una yarda para la regla de pallet.');
    setSavingKey('new-pallet');
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/tarifas-pallets`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          yarda_id: parseInt(newPalletRule.yarda_id, 10),
          destino_codigo: contDest,
          cantidad_min: parseInt(newPalletRule.cantidad_min, 10) || 1,
          cantidad_max: newPalletRule.cantidad_max === '' ? null : parseInt(newPalletRule.cantidad_max, 10),
          tipo_calculo: newPalletRule.tipo_calculo || 'TOTAL_FIJO',
          precio_usd: newPalletRule.precio_usd === '' ? null : parseFloat(newPalletRule.precio_usd)
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error creando tarifa de pallet');
      setAddingPalletProvId(null);
      setNewPalletRule({ yarda_id: '', cantidad_min: '1', cantidad_max: '1', tipo_calculo: 'TOTAL_FIJO', precio_usd: '' });
      await loadAllConfigData();
      showToast('Regla de pallet agregada correctamente.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleSaveContainerRate = async (yardaId, dest, tipo) => {
    const key = `${yardaId}|${dest}|${tipo}`;
    const draft = contDrafts[key] || { precio_usd: '', descarga_usd: '' };
    const precio = draft.precio_usd === '' ? null : parseFloat(draft.precio_usd);
    const descarga = draft.descarga_usd === '' ? null : parseFloat(draft.descarga_usd);
    if (precio !== null && isNaN(precio)) return setErrorMsg('Precio inválido.');
    setSavingKey(`cont-${key}`);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/tarifas`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          yarda_id: yardaId,
          destino_codigo: dest,
          tipo_contenedor: tipo,
          precio_usd: precio,
          descarga_usd: descarga,
          habilitado: true
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error guardando tarifa');
      showToast(`Tarifa contenedor ${TIPO_LABELS[tipo] || tipo} (${dest}) guardada.`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleSaveVehicleRate = async (yardaId, pais, catInfo) => {
    const key = `${yardaId}|${pais}|${catInfo.categoria_codigo}`;
    const val = parseFloat(vehDrafts[key]);
    if (isNaN(val) || val < 0) return setErrorMsg('Precio de vehículo inválido.');
    setSavingKey(`veh-${key}`);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/tarifas-vehiculos`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          yarda_id: yardaId,
          pais_destino_codigo: pais,
          categoria_codigo: catInfo.categoria_codigo,
          categoria_nombre: catInfo.categoria_nombre,
          descripcion: catInfo.descripcion || '',
          largo_max_pies: catInfo.largo_max_pies,
          alto_max_pies: catInfo.alto_max_pies,
          precio_usd: val,
          habilitado: true,
          orden: catInfo.orden || 0
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error guardando tarifa de vehículo');
      showToast(`Tarifa "${catInfo.categoria_nombre}" (${pais}) guardada.`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleSaveCargo = async (clave, label, unit = '$') => {
    const val = parseFloat(cargoDrafts[clave]);
    if (isNaN(val) || (unit !== '%' && val < 0)) return setErrorMsg(`Monto inválido para ${label}.`);
    setSavingKey(`cargo-${clave}`);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/cargos/${encodeURIComponent(clave)}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ monto_usd: val })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error actualizando cargo');
      setCargos((prev) => ({ ...prev, [clave]: val }));
      showToast(`${label} actualizado a ${unit === '%' ? `${val}%` : `$${val.toFixed(2)}`}.`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleSaveFleteSv = async (ruleId) => {
    const d = fleteDrafts[ruleId];
    if (!d) return;
    setSavingKey(`flete-${ruleId}`);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/proveedores-yardas/flete-terrestre-sv/${ruleId}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          tarifa_base_usd: parseFloat(d.tarifa_base_usd),
          precio_por_km_usd: parseFloat(d.precio_por_km_usd),
          margen_porcentaje: parseFloat(d.margen_porcentaje),
          tarifa_minima_usd: parseFloat(d.tarifa_minima_usd)
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error actualizando flete terrestre');
      showToast('Catálogo de flete terrestre El Salvador actualizado.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) return setErrorMsg('La nueva contraseña debe tener al menos 6 caracteres.');
    if (newPassword !== confirmPassword) return setErrorMsg('Las contraseñas nuevas no coinciden.');
    setSavingKey('change-pw');
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/change-password`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error cambiando contraseña');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Contraseña actualizada correctamente.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingKey('');
    }
  };

  // === PANTALLA DE CARGA INICIAL ===
  if (checkingAuth) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC', color: '#022054', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <Loader2 size={28} className="spin-animation" />
        <span style={{ marginLeft: '0.6rem', fontWeight: 700 }}>Verificando sesión...</span>
      </div>
    );
  }

  // === PANTALLA DE LOGIN JWT ===
  if (!adminUser) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #022054 0%, #103b7a 60%, #2865AF 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '410px',
          background: '#ffffff',
          borderRadius: '18px',
          padding: '2rem 1.75rem',
          boxShadow: '0 24px 60px rgba(2, 16, 40, 0.45)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '1.35rem' }}>
            <div style={{
              width: '54px',
              height: '54px',
              borderRadius: '14px',
              background: '#EBF1FF',
              color: '#022054',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '0.7rem'
            }}>
              <Lock size={26} />
            </div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, color: '#022054' }}>
              Panel de Configuración
            </h1>
            <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              Acceso exclusivo para administradores (JWT)
            </p>
          </div>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#1e293b', marginBottom: '4px' }}>
                Usuario
              </label>
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                style={{
                  width: '100%',
                  padding: '0.68rem 0.85rem',
                  borderRadius: '9px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.95rem',
                  color: '#0f172a',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#1e293b', marginBottom: '4px' }}>
                Contraseña
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '0.68rem 2.6rem 0.68rem 0.85rem',
                    borderRadius: '9px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.95rem',
                    color: '#0f172a',
                    boxSizing: 'border-box'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: '0.65rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer'
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {loginError && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                fontSize: '0.82rem',
                fontWeight: 600
              }}>
                <AlertCircle size={16} />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              style={{
                width: '100%',
                padding: '0.78rem 1rem',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(135deg, #022054 0%, #2865AF 100%)',
                color: '#ffffff',
                fontSize: '0.95rem',
                fontWeight: 800,
                cursor: loginLoading ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                marginTop: '0.2rem'
              }}
            >
              {loginLoading ? <><Loader2 size={18} className="spin-animation" /> Ingresando...</> : <><Lock size={17} /> Iniciar sesión</>}
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToLanding}
            style={{
              width: '100%',
              marginTop: '1rem',
              padding: '0.55rem',
              background: 'transparent',
              border: 'none',
              color: '#475569',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem'
            }}
          >
            <ArrowLeft size={15} /> Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  // === PANEL ADMINISTRATIVO AUTENTICADO ===
  const activeContDestObj = CONTENEDOR_DESTINOS.find((d) => d.codigo === contDest) || CONTENEDOR_DESTINOS[0];
  const allYardas = proveedores.flatMap((p) => (p.yardas || []).map((y) => ({ ...y, proveedor_nombre: p.nombre })));

  // Collect all unique vehicle categories for the selected country
  const vehCategoriesMap = new Map();
  for (const y of allYardas) {
    const porPais = (y.tarifas_vehiculos_por_pais && y.tarifas_vehiculos_por_pais[vehPais]) || {};
    for (const [catCode, info] of Object.entries(porPais)) {
      if (!vehCategoriesMap.has(catCode)) {
        vehCategoriesMap.set(catCode, info);
      }
    }
  }
  const vehCategories = Array.from(vehCategoriesMap.values()).sort((a, b) => (a.orden || 0) - (b.orden || 0));

  const numInputStyle = {
    width: '92px',
    padding: '0.4rem 0.5rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    background: '#ffffff',
    color: '#0f172a',
    fontSize: '0.86rem',
    fontWeight: 700,
    textAlign: 'right'
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', color: '#0f172a', fontFamily: 'Inter, system-ui, sans-serif', paddingBottom: '3rem' }}>
      {/* Barra superior */}
      <header style={{
        background: '#022054',
        color: '#ffffff',
        padding: '0.85rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
        boxShadow: '0 4px 16px rgba(2, 32, 84, 0.2)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={onBackToLanding}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.42rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.28)',
              background: 'rgba(255,255,255,0.08)',
              color: '#ffffff',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={15} /> Inicio
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Settings size={20} color="#93c5fd" />
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 900, lineHeight: 1.1 }}>Configuración de Tarifas y Costos</div>
              <div style={{ fontSize: '0.72rem', color: '#bfdbfe' }}>
                Sesión JWT activa: <strong>{adminUser.nombre}</strong> ({adminUser.username})
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => loadAllConfigData()}
            disabled={loadingData}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.45rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.28)',
              background: 'rgba(255,255,255,0.1)',
              color: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} className={loadingData ? 'spin-animation' : ''} /> Recargar
          </button>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.45rem 0.8rem',
              borderRadius: '8px',
              border: 'none',
              background: '#dc2626',
              color: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            <LogOut size={14} /> Cerrar sesión
          </button>
        </div>
      </header>

      {/* Contenedor principal */}
      <div style={{ maxWidth: '1180px', margin: '1.25rem auto', padding: '0 1rem' }}>
        {/* Notificaciones */}
        {toastMsg && (
          <div style={{
            marginBottom: '0.85rem',
            padding: '0.7rem 1rem',
            borderRadius: '10px',
            background: '#dcfce7',
            border: '1px solid #86efac',
            color: '#14532d',
            fontWeight: 700,
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <Check size={18} /> {toastMsg}
          </div>
        )}
        {errorMsg && (
          <div style={{
            marginBottom: '0.85rem',
            padding: '0.7rem 1rem',
            borderRadius: '10px',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontWeight: 700,
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <AlertCircle size={18} /> {errorMsg}
          </div>
        )}

        {/* Tabs de navegación */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.45rem',
          marginBottom: '1.1rem',
          background: '#ffffff',
          padding: '0.45rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
        }}>
          {[
            { key: 'proveedores', label: 'Proveedores y Contenedores', icon: <Ship size={16} /> },
            { key: 'yardas', label: `Yardas por Proveedor (${allYardas.length})`, icon: <MapPin size={16} /> },
            { key: 'vehiculos', label: 'Tarifas de Vehículos', icon: <Car size={16} /> },
            { key: 'cargos', label: 'Aduana, Menaje, Placas y Servicios', icon: <Landmark size={16} /> },
            { key: 'cotizaciones', label: `Cotizaciones Guardadas (${cotizaciones.length})`, icon: <ClipboardList size={16} /> },
            { key: 'seguridad', label: 'Seguridad', icon: <KeyRound size={16} /> }
          ].map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.58rem 0.95rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: active ? '#022054' : 'transparent',
                  color: active ? '#ffffff' : '#334155',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                {t.icon} {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: PROVEEDORES, CONTENEDORES Y PALLETS */}
        {activeTab === 'proveedores' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Barra superior: botón Agregar Proveedor */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ fontSize: '0.88rem', color: '#475569', fontWeight: 600 }}>
                Proveedores registrados: <strong>{proveedores.length}</strong>
              </div>
              <button
                type="button"
                onClick={() => setShowNewProvForm((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.52rem 0.95rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  cursor: 'pointer'
                }}
              >
                <Plus size={16} /> Agregar otro proveedor
              </button>
            </div>

            {showNewProvForm && (
              <form
                onSubmit={handleCreateProvider}
                style={{
                  background: '#f0fdf4',
                  border: '1.5px solid #86efac',
                  borderRadius: '12px',
                  padding: '1rem 1.15rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'flex-end',
                  gap: '0.75rem'
                }}
              >
                <div style={{ flex: '1 1 220px' }}>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#14532d', marginBottom: '3px' }}>Nombre del proveedor *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Crowley / King Ocean"
                    value={newProv.nombre}
                    onChange={(e) => setNewProv((p) => ({ ...p, nombre: e.target.value }))}
                    style={{ width: '100%', padding: '0.48rem 0.65rem', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div style={{ width: '140px' }}>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#14532d', marginBottom: '3px' }}>BL Vehículos ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newProv.cargo_bl_usd}
                    onChange={(e) => setNewProv((p) => ({ ...p, cargo_bl_usd: e.target.value }))}
                    style={{ ...numInputStyle, width: '100%' }}
                  />
                </div>
                <div style={{ flex: '1 1 200px' }}>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#14532d', marginBottom: '3px' }}>Notas (opcional)</label>
                  <input
                    type="text"
                    placeholder="Observaciones..."
                    value={newProv.notas}
                    onChange={(e) => setNewProv((p) => ({ ...p, notas: e.target.value }))}
                    style={{ width: '100%', padding: '0.48rem 0.65rem', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="submit"
                    disabled={savingKey === 'new-prov'}
                    style={{ padding: '0.5rem 0.9rem', borderRadius: '7px', border: 'none', background: '#15803d', color: '#ffffff', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    {savingKey === 'new-prov' ? 'Creando...' : 'Guardar proveedor'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewProvForm(false)}
                    style={{ padding: '0.5rem 0.75rem', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {proveedores.map((p) => (
              <div key={p.id} style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1rem 1.15rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem', paddingBottom: '0.7rem', borderBottom: '1px solid #f1f5f9' }}>
                  <div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#022054' }}>{p.nombre}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Costos netos del proveedor en USD (sin margen comercial)</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => setAddingYardaProvId(addingYardaProvId === p.id ? null : p.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.42rem 0.72rem',
                        borderRadius: '7px',
                        border: '1px solid #022054',
                        background: '#EBF1FF',
                        color: '#022054',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                        cursor: 'pointer'
                      }}
                    >
                      <Plus size={14} /> Agregar Yarda
                    </button>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155' }}>BL Vehículos ($):</label>
                    <input
                      type="number"
                      step="0.01"
                      value={provBlDrafts[p.id] ?? ''}
                      onChange={(e) => setProvBlDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      style={numInputStyle}
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveProviderBl(p.id)}
                      disabled={savingKey === `prov-${p.id}`}
                      style={{
                        padding: '0.42rem 0.75rem',
                        borderRadius: '7px',
                        border: 'none',
                        background: '#2865AF',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer'
                      }}
                    >
                      {savingKey === `prov-${p.id}` ? '...' : 'Guardar BL'}
                    </button>
                  </div>
                </div>

                {/* Formulario inline para agregar nueva yarda a este proveedor */}
                {addingYardaProvId === p.id && (
                  <form
                    onSubmit={(e) => handleCreateYarda(e, p.id)}
                    style={{
                      marginBottom: '0.9rem',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '10px',
                      padding: '0.8rem',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                      gap: '0.55rem',
                      alignItems: 'end'
                    }}
                  >
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Nombre Yarda *</label>
                      <input type="text" required placeholder="Ej. Savannah" value={newYarda.nombre} onChange={(e) => setNewYarda((y) => ({ ...y, nombre: e.target.value }))} style={{ width: '100%', padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Ciudad *</label>
                      <input type="text" required placeholder="Savannah" value={newYarda.ciudad} onChange={(e) => setNewYarda((y) => ({ ...y, ciudad: e.target.value }))} style={{ width: '100%', padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Estado *</label>
                      <input type="text" required placeholder="Georgia" value={newYarda.estado} onChange={(e) => setNewYarda((y) => ({ ...y, estado: e.target.value }))} style={{ width: '100%', padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Código (2 letras)</label>
                      <input type="text" maxLength={2} placeholder="GA" value={newYarda.codigo_estado} onChange={(e) => setNewYarda((y) => ({ ...y, codigo_estado: e.target.value.toUpperCase() }))} style={{ width: '100%', padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Latitud *</label>
                      <input type="number" step="any" required placeholder="32.0809" value={newYarda.latitud} onChange={(e) => setNewYarda((y) => ({ ...y, latitud: e.target.value }))} style={{ width: '100%', padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Longitud *</label>
                      <input type="number" step="any" required placeholder="-81.0912" value={newYarda.longitud} onChange={(e) => setNewYarda((y) => ({ ...y, longitud: e.target.value }))} style={{ width: '100%', padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button type="submit" disabled={savingKey === `new-yarda-${p.id}`} style={{ padding: '0.44rem 0.7rem', borderRadius: '6px', border: 'none', background: '#022054', color: '#ffffff', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Guardar
                      </button>
                      <button type="button" onClick={() => setAddingYardaProvId(null)} style={{ padding: '0.44rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '0.78rem', cursor: 'pointer' }}>
                        Cerrar
                      </button>
                    </div>
                  </form>
                )}

                {/* Selector de destino de contenedor */}
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                  {CONTENEDOR_DESTINOS.map((d) => (
                    <button
                      key={d.codigo}
                      type="button"
                      onClick={() => setContDest(d.codigo)}
                      style={{
                        padding: '0.42rem 0.8rem',
                        borderRadius: '8px',
                        border: contDest === d.codigo ? '1.5px solid #022054' : '1px solid #cbd5e1',
                        background: contDest === d.codigo ? '#EBF1FF' : '#ffffff',
                        color: '#022054',
                        fontWeight: 800,
                        fontSize: '0.82rem',
                        cursor: 'pointer'
                      }}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                {/* Tabla de tarifas de contenedor por yarda */}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left' }}>
                        <th style={{ padding: '0.6rem' }}>Yarda</th>
                        <th style={{ padding: '0.6rem' }}>Tamaño</th>
                        <th style={{ padding: '0.6rem' }}>Flete Proveedor (USD)</th>
                        <th style={{ padding: '0.6rem' }}>Descarga (USD)</th>
                        <th style={{ padding: '0.6rem', textAlign: 'right' }}>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(p.yardas || []).flatMap((y) =>
                        activeContDestObj.tipos.map((tipo) => {
                          const key = `${y.id}|${contDest}|${tipo}`;
                          const draft = contDrafts[key] || { precio_usd: '', descarga_usd: '' };
                          return (
                            <tr key={key} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '0.5rem 0.6rem', fontWeight: 700 }}>{y.nombre} ({y.codigo_estado})</td>
                              <td style={{ padding: '0.5rem 0.6rem' }}>{TIPO_LABELS[tipo] || tipo}</td>
                              <td style={{ padding: '0.5rem 0.6rem' }}>
                                <input
                                  type="number"
                                  step="0.01"
                                  placeholder="NULL"
                                  value={draft.precio_usd}
                                  onChange={(e) => setContDrafts((prev) => ({
                                    ...prev,
                                    [key]: { ...draft, precio_usd: e.target.value }
                                  }))}
                                  style={numInputStyle}
                                />
                              </td>
                              <td style={{ padding: '0.5rem 0.6rem' }}>
                                <input
                                  type="number"
                                  step="0.01"
                                  placeholder="0"
                                  value={draft.descarga_usd}
                                  onChange={(e) => setContDrafts((prev) => ({
                                    ...prev,
                                    [key]: { ...draft, descarga_usd: e.target.value }
                                  }))}
                                  style={numInputStyle}
                                />
                              </td>
                              <td style={{ padding: '0.5rem 0.6rem', textAlign: 'right' }}>
                                <button
                                  type="button"
                                  onClick={() => handleSaveContainerRate(y.id, contDest, tipo)}
                                  disabled={savingKey === `cont-${key}`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    padding: '0.38rem 0.7rem',
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: '#022054',
                                    color: '#ffffff',
                                    fontWeight: 700,
                                    fontSize: '0.78rem',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Save size={13} /> {savingKey === `cont-${key}` ? '...' : 'Guardar'}
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* SECCIÓN DE PALLETS PARA ESTE PROVEEDOR Y DESTINO */}
                <div style={{ marginTop: '1.15rem', paddingTop: '0.95rem', borderTop: '2px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.65rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.95rem', fontWeight: 900, color: '#022054' }}>
                      <Package size={17} color="#2865AF" />
                      <span>Tarifas por Pallet — {activeContDestObj.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const firstYarda = (p.yardas && p.yardas[0]) ? String(p.yardas[0].id) : '';
                        setNewPalletRule({ yarda_id: firstYarda, cantidad_min: '1', cantidad_max: '1', tipo_calculo: 'TOTAL_FIJO', precio_usd: '' });
                        setAddingPalletProvId(addingPalletProvId === p.id ? null : p.id);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.36rem 0.7rem',
                        borderRadius: '7px',
                        border: '1px solid #2865AF',
                        background: '#EBF1FF',
                        color: '#022054',
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        cursor: 'pointer'
                      }}
                    >
                      <Plus size={13} /> Agregar regla de pallet
                    </button>
                  </div>

                  {addingPalletProvId === p.id && (
                    <form
                      onSubmit={handleCreatePalletRule}
                      style={{
                        marginBottom: '0.75rem',
                        background: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '0.7rem',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'flex-end',
                        gap: '0.55rem'
                      }}
                    >
                      <div>
                        <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Yarda</label>
                        <select
                          value={newPalletRule.yarda_id}
                          onChange={(e) => setNewPalletRule((r) => ({ ...r, yarda_id: e.target.value }))}
                          style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        >
                          {(p.yardas || []).map((y) => (
                            <option key={y.id} value={y.id}>{y.nombre} ({y.codigo_estado})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Mín. pallets</label>
                        <input type="number" min="1" value={newPalletRule.cantidad_min} onChange={(e) => setNewPalletRule((r) => ({ ...r, cantidad_min: e.target.value }))} style={{ ...numInputStyle, width: '74px' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Máx. (vacío = +)</label>
                        <input type="number" min="1" placeholder="∞" value={newPalletRule.cantidad_max} onChange={(e) => setNewPalletRule((r) => ({ ...r, cantidad_max: e.target.value }))} style={{ ...numInputStyle, width: '74px' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Tipo cálculo</label>
                        <select value={newPalletRule.tipo_calculo} onChange={(e) => setNewPalletRule((r) => ({ ...r, tipo_calculo: e.target.value }))} style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                          <option value="TOTAL_FIJO">Total fijo</option>
                          <option value="POR_PALLET">Por cada pallet</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>Precio USD</label>
                        <input type="number" step="0.01" placeholder="NULL" value={newPalletRule.precio_usd} onChange={(e) => setNewPalletRule((r) => ({ ...r, precio_usd: e.target.value }))} style={numInputStyle} />
                      </div>
                      <button type="submit" disabled={savingKey === 'new-pallet'} style={{ padding: '0.44rem 0.8rem', borderRadius: '6px', border: 'none', background: '#022054', color: '#ffffff', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Guardar regla
                      </button>
                    </form>
                  )}

                  {(() => {
                    const palletRows = (p.yardas || []).flatMap((y) =>
                      ((y.tarifas_pallets_por_destino && y.tarifas_pallets_por_destino[contDest]) || []).map((pr) => ({
                        ...pr,
                        yarda_nombre: y.nombre,
                        codigo_estado: y.codigo_estado
                      }))
                    );
                    if (palletRows.length === 0) {
                      return (
                        <div style={{ fontSize: '0.82rem', color: '#64748b', padding: '0.5rem 0' }}>
                          No hay tarifas de pallets configuradas para este destino.
                        </div>
                      );
                    }
                    return (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                          <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left' }}>
                              <th style={{ padding: '0.5rem 0.6rem' }}>Yarda</th>
                              <th style={{ padding: '0.5rem 0.6rem' }}>Cantidad (Mín – Máx)</th>
                              <th style={{ padding: '0.5rem 0.6rem' }}>Modo de cálculo</th>
                              <th style={{ padding: '0.5rem 0.6rem' }}>Tarifa Proveedor (USD)</th>
                              <th style={{ padding: '0.5rem 0.6rem', textAlign: 'right' }}>Acción</th>
                            </tr>
                          </thead>
                          <tbody>
                            {palletRows.map((pr) => {
                              const d = palletDrafts[pr.id] || {
                                cantidad_min: String(pr.cantidad_min ?? 1),
                                cantidad_max: pr.cantidad_max !== null && pr.cantidad_max !== undefined ? String(pr.cantidad_max) : '',
                                tipo_calculo: pr.tipo_calculo || 'TOTAL_FIJO',
                                precio_usd: pr.precio_usd !== null && pr.precio_usd !== undefined ? String(pr.precio_usd) : ''
                              };
                              return (
                                <tr key={pr.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                  <td style={{ padding: '0.45rem 0.6rem', fontWeight: 700 }}>{pr.yarda_nombre} ({pr.codigo_estado})</td>
                                  <td style={{ padding: '0.45rem 0.6rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                      <input
                                        type="number"
                                        min="1"
                                        value={d.cantidad_min}
                                        onChange={(e) => setPalletDrafts((prev) => ({ ...prev, [pr.id]: { ...d, cantidad_min: e.target.value } }))}
                                        style={{ ...numInputStyle, width: '58px' }}
                                      />
                                      <span>a</span>
                                      <input
                                        type="number"
                                        min="1"
                                        placeholder="o más"
                                        value={d.cantidad_max}
                                        onChange={(e) => setPalletDrafts((prev) => ({ ...prev, [pr.id]: { ...d, cantidad_max: e.target.value } }))}
                                        style={{ ...numInputStyle, width: '68px' }}
                                      />
                                    </div>
                                  </td>
                                  <td style={{ padding: '0.45rem 0.6rem' }}>
                                    <select
                                      value={d.tipo_calculo}
                                      onChange={(e) => setPalletDrafts((prev) => ({ ...prev, [pr.id]: { ...d, tipo_calculo: e.target.value } }))}
                                      style={{ padding: '0.38rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '0.8rem', fontWeight: 600 }}
                                    >
                                      <option value="TOTAL_FIJO">Total fijo</option>
                                      <option value="POR_PALLET">Por cada pallet</option>
                                    </select>
                                  </td>
                                  <td style={{ padding: '0.45rem 0.6rem' }}>
                                    <input
                                      type="number"
                                      step="0.01"
                                      placeholder="Pendiente"
                                      value={d.precio_usd}
                                      onChange={(e) => setPalletDrafts((prev) => ({ ...prev, [pr.id]: { ...d, precio_usd: e.target.value } }))}
                                      style={numInputStyle}
                                    />
                                  </td>
                                  <td style={{ padding: '0.45rem 0.6rem', textAlign: 'right' }}>
                                    <button
                                      type="button"
                                      onClick={() => handleSavePalletRate(pr.id)}
                                      disabled={savingKey === `pallet-${pr.id}`}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.3rem',
                                        padding: '0.38rem 0.7rem',
                                        borderRadius: '6px',
                                        border: 'none',
                                        background: '#022054',
                                        color: '#ffffff',
                                        fontWeight: 700,
                                        fontSize: '0.78rem',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <Save size={13} /> {savingKey === `pallet-${pr.id}` ? '...' : 'Guardar'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: YARDAS POR PROVEEDOR */}
        {activeTab === 'yardas' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {proveedores.map((p) => (
              <div key={p.id} style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1rem 1.15rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.85rem', paddingBottom: '0.65rem', borderBottom: '1px solid #f1f5f9' }}>
                  <div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#022054' }}>{p.nombre}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {(p.yardas || []).length} yarda{(p.yardas || []).length === 1 ? '' : 's'} registrada{(p.yardas || []).length === 1 ? '' : 's'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddingYardaProvId(addingYardaProvId === p.id ? null : p.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.46rem 0.85rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#16a34a',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    <Plus size={15} /> Agregar Yarda a {p.nombre}
                  </button>
                </div>

                {addingYardaProvId === p.id && (
                  <form
                    onSubmit={(e) => handleCreateYarda(e, p.id)}
                    style={{
                      marginBottom: '0.95rem',
                      background: '#f0fdf4',
                      border: '1.5px solid #86efac',
                      borderRadius: '10px',
                      padding: '0.85rem',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                      gap: '0.55rem',
                      alignItems: 'end'
                    }}
                  >
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#14532d' }}>Nombre Yarda *</label>
                      <input type="text" required placeholder="Ej. Savannah" value={newYarda.nombre} onChange={(e) => setNewYarda((y) => ({ ...y, nombre: e.target.value }))} style={{ width: '100%', padding: '0.42rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#14532d' }}>Ciudad *</label>
                      <input type="text" required placeholder="Savannah" value={newYarda.ciudad} onChange={(e) => setNewYarda((y) => ({ ...y, ciudad: e.target.value }))} style={{ width: '100%', padding: '0.42rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#14532d' }}>Estado *</label>
                      <input type="text" required placeholder="Georgia" value={newYarda.estado} onChange={(e) => setNewYarda((y) => ({ ...y, estado: e.target.value }))} style={{ width: '100%', padding: '0.42rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#14532d' }}>Código (2 letras)</label>
                      <input type="text" maxLength={2} placeholder="GA" value={newYarda.codigo_estado} onChange={(e) => setNewYarda((y) => ({ ...y, codigo_estado: e.target.value.toUpperCase() }))} style={{ width: '100%', padding: '0.42rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#14532d' }}>Dirección</label>
                      <input type="text" placeholder="Opcional" value={newYarda.direccion} onChange={(e) => setNewYarda((y) => ({ ...y, direccion: e.target.value }))} style={{ width: '100%', padding: '0.42rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#14532d' }}>Latitud *</label>
                      <input type="number" step="any" required placeholder="32.0809" value={newYarda.latitud} onChange={(e) => setNewYarda((y) => ({ ...y, latitud: e.target.value }))} style={{ width: '100%', padding: '0.42rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#14532d' }}>Longitud *</label>
                      <input type="number" step="any" required placeholder="-81.0912" value={newYarda.longitud} onChange={(e) => setNewYarda((y) => ({ ...y, longitud: e.target.value }))} style={{ width: '100%', padding: '0.42rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button type="submit" disabled={savingKey === `new-yarda-${p.id}`} style={{ padding: '0.46rem 0.75rem', borderRadius: '6px', border: 'none', background: '#15803d', color: '#ffffff', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Guardar
                      </button>
                      <button type="button" onClick={() => setAddingYardaProvId(null)} style={{ padding: '0.46rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '0.78rem', cursor: 'pointer' }}>
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                {(p.yardas || []).length === 0 ? (
                  <div style={{ padding: '1rem 0', color: '#64748b', fontSize: '0.84rem' }}>
                    Este proveedor aún no tiene yardas registradas. Usa el botón <strong>+ Agregar Yarda</strong> para añadir una.
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left' }}>
                          <th style={{ padding: '0.55rem' }}>Nombre</th>
                          <th style={{ padding: '0.55rem' }}>Ciudad</th>
                          <th style={{ padding: '0.55rem' }}>Estado / Cód.</th>
                          <th style={{ padding: '0.55rem' }}>Coordenadas (Lat / Lng)</th>
                          <th style={{ padding: '0.55rem' }}>Activa</th>
                          <th style={{ padding: '0.55rem', textAlign: 'right' }}>Acción</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(p.yardas || []).map((y) => {
                          const d = yardaDrafts[y.id] || {
                            nombre: y.nombre || '',
                            ciudad: y.ciudad || '',
                            estado: y.estado || '',
                            codigo_estado: y.codigo_estado || '',
                            direccion: y.direccion || '',
                            latitud: String(y.latitud ?? ''),
                            longitud: String(y.longitud ?? ''),
                            habilitado: Boolean(y.habilitado)
                          };
                          return (
                            <tr key={y.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '0.48rem 0.55rem' }}>
                                <input
                                  type="text"
                                  value={d.nombre}
                                  onChange={(e) => setYardaDrafts((prev) => ({ ...prev, [y.id]: { ...d, nombre: e.target.value } }))}
                                  style={{ width: '125px', padding: '0.36rem 0.45rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                                />
                              </td>
                              <td style={{ padding: '0.48rem 0.55rem' }}>
                                <input
                                  type="text"
                                  value={d.ciudad}
                                  onChange={(e) => setYardaDrafts((prev) => ({ ...prev, [y.id]: { ...d, ciudad: e.target.value } }))}
                                  style={{ width: '120px', padding: '0.36rem 0.45rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                                />
                              </td>
                              <td style={{ padding: '0.48rem 0.55rem' }}>
                                <div style={{ display: 'flex', gap: '0.3rem' }}>
                                  <input
                                    type="text"
                                    value={d.estado}
                                    onChange={(e) => setYardaDrafts((prev) => ({ ...prev, [y.id]: { ...d, estado: e.target.value } }))}
                                    style={{ width: '105px', padding: '0.36rem 0.45rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                                  />
                                  <input
                                    type="text"
                                    maxLength={2}
                                    value={d.codigo_estado}
                                    onChange={(e) => setYardaDrafts((prev) => ({ ...prev, [y.id]: { ...d, codigo_estado: e.target.value.toUpperCase() } }))}
                                    style={{ width: '44px', padding: '0.36rem', borderRadius: '6px', border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 700 }}
                                  />
                                </div>
                              </td>
                              <td style={{ padding: '0.48rem 0.55rem' }}>
                                <div style={{ display: 'flex', gap: '0.3rem' }}>
                                  <input
                                    type="number"
                                    step="any"
                                    value={d.latitud}
                                    onChange={(e) => setYardaDrafts((prev) => ({ ...prev, [y.id]: { ...d, latitud: e.target.value } }))}
                                    style={{ ...numInputStyle, width: '92px' }}
                                  />
                                  <input
                                    type="number"
                                    step="any"
                                    value={d.longitud}
                                    onChange={(e) => setYardaDrafts((prev) => ({ ...prev, [y.id]: { ...d, longitud: e.target.value } }))}
                                    style={{ ...numInputStyle, width: '92px' }}
                                  />
                                </div>
                              </td>
                              <td style={{ padding: '0.48rem 0.55rem' }}>
                                <input
                                  type="checkbox"
                                  checked={Boolean(d.habilitado)}
                                  onChange={(e) => setYardaDrafts((prev) => ({ ...prev, [y.id]: { ...d, habilitado: e.target.checked } }))}
                                  style={{ width: '17px', height: '17px', cursor: 'pointer' }}
                                />
                              </td>
                              <td style={{ padding: '0.48rem 0.55rem', textAlign: 'right' }}>
                                <button
                                  type="button"
                                  onClick={() => handleSaveYarda(y.id)}
                                  disabled={savingKey === `yarda-${y.id}`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    padding: '0.38rem 0.7rem',
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: '#022054',
                                    color: '#ffffff',
                                    fontWeight: 700,
                                    fontSize: '0.78rem',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Save size={13} /> {savingKey === `yarda-${y.id}` ? '...' : 'Guardar'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: TARIFAS DE VEHÍCULOS POR PAÍS Y YARDA */}
        {activeTab === 'vehiculos' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1rem 1.15rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#022054' }}>Tarifas de Vehículos por Proveedor y Yarda (USD)</div>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Costos netos por proveedor y yarda (el margen se aplica al cotizar)</div>
              </div>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                {[
                  { codigo: 'SV', label: '🇸🇻 El Salvador' },
                  { codigo: 'GT', label: '🇬🇹 Guatemala' }
                ].map((p) => (
                  <button
                    key={p.codigo}
                    type="button"
                    onClick={() => setVehPais(p.codigo)}
                    style={{
                      padding: '0.45rem 0.85rem',
                      borderRadius: '8px',
                      border: vehPais === p.codigo ? '1.5px solid #022054' : '1px solid #cbd5e1',
                      background: vehPais === p.codigo ? '#EBF1FF' : '#ffffff',
                      color: '#022054',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer'
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {proveedores.map((prov) => {
              const provYardas = (prov.yardas || []).filter((y) => y.habilitado !== false);
              if (provYardas.length === 0) return null;
              return (
                <div key={prov.id} style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1rem 1.15rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <div>
                      <div style={{ fontSize: '1rem', fontWeight: 900, color: '#022054' }}>{prov.nombre}</div>
                      {prov.notas && (
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{prov.notas}</div>
                      )}
                    </div>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#1d4ed8', background: '#eff6ff', padding: '0.25rem 0.65rem', borderRadius: '999px' }}>
                      {provYardas.length} yarda(s) · BL Vehículos: ${Number(prov.cargo_bl_usd ?? 25).toFixed(2)}
                    </span>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left' }}>
                          <th style={{ padding: '0.6rem', minWidth: '210px' }}>Categoría y Rango en Pies</th>
                          {provYardas.map((y) => (
                            <th key={y.id} style={{ padding: '0.6rem' }}>
                              <div>{y.nombre} ({y.codigo_estado})</div>
                              {y.direccion && (
                                <div style={{ fontSize: '0.67rem', fontWeight: 500, color: '#64748b', maxWidth: '175px', whiteSpace: 'normal', lineHeight: 1.2 }}>
                                  {y.direccion}
                                </div>
                              )}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {vehCategories.map((cat) => (
                          <tr key={cat.categoria_codigo} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.55rem 0.6rem' }}>
                              <div style={{ fontWeight: 800, color: '#022054' }}>{cat.categoria_nombre}</div>
                              <div style={{ fontSize: '0.75rem', color: '#334155', fontWeight: 600, marginTop: '2px' }}>
                                {VEHICULO_RANGOS_PIES[cat.categoria_codigo] || (cat.largo_max_pies ? `Hasta ${cat.largo_max_pies}' largo${cat.alto_max_pies ? ` · Alto ≤ ${cat.alto_max_pies}'` : ''}` : cat.descripcion || cat.categoria_codigo)}
                              </div>
                            </td>
                            {provYardas.map((y) => {
                              const key = `${y.id}|${vehPais}|${cat.categoria_codigo}`;
                              const yardCat = (y.tarifas_vehiculos_por_pais?.[vehPais]?.[cat.categoria_codigo]) || cat;
                              return (
                                <td key={y.id} style={{ padding: '0.55rem 0.6rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                    <input
                                      type="number"
                                      step="0.01"
                                      placeholder="—"
                                      value={vehDrafts[key] ?? ''}
                                      onChange={(e) => setVehDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
                                      style={numInputStyle}
                                    />
                                    <button
                                      type="button"
                                      title="Guardar tarifa"
                                      onClick={() => handleSaveVehicleRate(y.id, vehPais, yardCat)}
                                      disabled={savingKey === `veh-${key}`}
                                      style={{
                                        padding: '0.4rem 0.55rem',
                                        borderRadius: '6px',
                                        border: 'none',
                                        background: '#022054',
                                        color: '#ffffff',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <Save size={14} />
                                    </button>
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: COSTOS DE ADUANA, MENAJE, PLACAS, SERVICIOS Y FLETE TERRESTRE SV */}
        {activeTab === 'cargos' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {CARGOS_GRUPOS.map((grupo) => (
              <div key={grupo.titulo} style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1rem 1.15rem' }}>
                <div style={{ marginBottom: '0.75rem', paddingBottom: '0.55rem', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '1rem', fontWeight: 900, color: '#022054' }}>{grupo.titulo}</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{grupo.subtitulo}</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '0.65rem' }}>
                  {grupo.items.map((item) => {
                    const currentVal = cargoDrafts[item.clave] ?? (cargos[item.clave] !== undefined ? String(cargos[item.clave]) : '');
                    return (
                      <div key={item.clave} style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.6rem',
                        padding: '0.55rem 0.7rem',
                        borderRadius: '8px',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0'
                      }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1e293b', lineHeight: 1.25 }}>
                          {item.label}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
                          {item.unit !== '%' && <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748b' }}>$</span>}
                          <input
                            type="number"
                            step="0.01"
                            value={currentVal}
                            onChange={(e) => setCargoDrafts((prev) => ({ ...prev, [item.clave]: e.target.value }))}
                            style={{ ...numInputStyle, width: '82px' }}
                          />
                          {item.unit === '%' && <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748b' }}>%</span>}
                          <button
                            type="button"
                            onClick={() => handleSaveCargo(item.clave, item.label, item.unit || '$')}
                            disabled={savingKey === `cargo-${item.clave}`}
                            style={{
                              padding: '0.4rem 0.55rem',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#022054',
                              color: '#ffffff',
                              cursor: 'pointer'
                            }}
                          >
                            <Save size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Flete Terrestre El Salvador */}
            {fleteSv.length > 0 && (
              <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1rem 1.15rem' }}>
                <div style={{ marginBottom: '0.75rem', paddingBottom: '0.55rem', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '1rem', fontWeight: 900, color: '#022054' }}>Flete Terrestre El Salvador (Aduana San Bartolo → Destino)</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Tarifa base, costo por kilómetro, margen de seguridad y tarifa mínima</div>
                </div>
                {fleteSv.map((r) => {
                  const d = fleteDrafts[r.id] || {};
                  return (
                    <div key={r.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '0.8rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>Tarifa base ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={d.tarifa_base_usd ?? ''}
                          onChange={(e) => setFleteDrafts((p) => ({ ...p, [r.id]: { ...d, tarifa_base_usd: e.target.value } }))}
                          style={numInputStyle}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>Costo por km ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={d.precio_por_km_usd ?? ''}
                          onChange={(e) => setFleteDrafts((p) => ({ ...p, [r.id]: { ...d, precio_por_km_usd: e.target.value } }))}
                          style={numInputStyle}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>Margen (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={d.margen_porcentaje ?? ''}
                          onChange={(e) => setFleteDrafts((p) => ({ ...p, [r.id]: { ...d, margen_porcentaje: e.target.value } }))}
                          style={numInputStyle}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>Mínimo ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={d.tarifa_minima_usd ?? ''}
                          onChange={(e) => setFleteDrafts((p) => ({ ...p, [r.id]: { ...d, tarifa_minima_usd: e.target.value } }))}
                          style={numInputStyle}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveFleteSv(r.id)}
                        disabled={savingKey === `flete-${r.id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.46rem 0.9rem',
                          borderRadius: '7px',
                          border: 'none',
                          background: '#022054',
                          color: '#ffffff',
                          fontWeight: 800,
                          fontSize: '0.82rem',
                          cursor: 'pointer'
                        }}
                      >
                        <Save size={14} /> Guardar regla
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: COTIZACIONES GUARDADAS (agrupadas por cliente para ver histórico de múltiples cotizaciones) */}
        {activeTab === 'cotizaciones' && (() => {
          const term = quoteSearch.trim().toLowerCase();
          const filtered = term
            ? cotizaciones.filter((q) =>
                String(q.cliente_nombre || '').toLowerCase().includes(term)
                || String(q.cliente_telefono || '').toLowerCase().includes(term)
                || String(q.destino_pais || '').toLowerCase().includes(term)
              )
            : cotizaciones;

          const groupsMap = new Map();
          for (const q of filtered) {
            const phoneKey = String(q.cliente_telefono || '').replace(/\D/g, '') || String(q.cliente_nombre || q.id).toLowerCase();
            if (!groupsMap.has(phoneKey)) {
              groupsMap.set(phoneKey, {
                key: phoneKey,
                nombre: q.cliente_nombre,
                telefono: q.cliente_telefono,
                items: []
              });
            }
            groupsMap.get(phoneKey).items.push(q);
          }
          const clientGroups = Array.from(groupsMap.values());

          return (
            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1rem 1.15rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '0.85rem' }}>
                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#022054' }}>
                    Histórico de Cotizaciones ({filtered.length} en {clientGroups.length} cliente{clientGroups.length === 1 ? '' : 's'})
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                    Todas las cotizaciones (20', 40', vehículos, etc.) se agrupan automáticamente por teléfono del cliente
                  </div>
                </div>
                <input
                  type="text"
                  value={quoteSearch}
                  onChange={(e) => setQuoteSearch(e.target.value)}
                  placeholder="Buscar por nombre o teléfono..."
                  style={{
                    width: '250px',
                    padding: '0.46rem 0.7rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.84rem'
                  }}
                />
              </div>

              {clientGroups.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
                  No hay cotizaciones guardadas que coincidan.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                  {clientGroups.map((grp) => (
                    <div key={grp.key} style={{ border: '1.5px solid #cbd5e1', borderRadius: '12px', padding: '0.85rem', background: '#f8fafc' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.6rem', paddingBottom: '0.5rem', borderBottom: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: 900, color: '#022054', fontSize: '0.96rem' }}>
                          {grp.nombre} — <span style={{ color: '#2865AF' }}>{grp.telefono}</span>
                        </div>
                        <span style={{
                          padding: '0.2rem 0.65rem',
                          borderRadius: '999px',
                          background: '#EBF1FF',
                          color: '#022054',
                          fontSize: '0.74rem',
                          fontWeight: 800
                        }}>
                          {grp.items.length} cotizaci{grp.items.length === 1 ? 'ón' : 'ones'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {grp.items.map((q) => {
                          const isOpen = expandedQuoteId === q.id;
                          const vehs = Array.isArray(q.vehiculos) ? q.vehiculos : [];
                          return (
                            <div key={q.id} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.65rem 0.8rem', background: '#ffffff' }}>
                              <div
                                onClick={() => setExpandedQuoteId(isOpen ? null : q.id)}
                                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', cursor: 'pointer' }}
                              >
                                <div style={{ fontSize: '0.8rem', color: '#334155' }}>
                                  <strong style={{ color: '#022054' }}>#{q.id} · {q.tipo_cotizacion}</strong>{' '}
                                  · {q.origen_completo || q.origen_zip || q.yarda_ubicacion} → {q.destino_pais}
                                  {q.destino_distrito ? ` (${q.destino_distrito}, ${q.destino_departamento})` : ''}
                                  {q.contenedor_tamano ? ` · Contenedor: ${q.contenedor_tamano}` : ''}
                                  {vehs.length > 0 ? ` · ${vehs.map((v) => [v.anio, v.marca, v.modelo].filter(Boolean).join(' ')).join(', ')}` : ''}
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontWeight: 900, color: '#15803d', fontSize: '0.96rem' }}>
                                    ${Number(q.total_usd || q.total_sin_carga_usd || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                  </div>
                                  <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                                    {q.creado_en ? new Date(q.creado_en).toLocaleString('es-SV') : ''}
                                  </div>
                                </div>
                              </div>
                              {isOpen && (
                                <div style={{ marginTop: '0.65rem', paddingTop: '0.6rem', borderTop: '1px dashed #cbd5e1', fontSize: '0.78rem', color: '#334155' }}>
                                  <div><strong>Yarda:</strong> {q.yarda_nombre} ({q.yarda_ubicacion}) · <strong>Proveedor:</strong> {q.proveedor_nombre}</div>
                                  {q.total_sin_carga_usd != null && (
                                    <div>
                                      <strong>Sin carga:</strong> ${Number(q.total_sin_carga_usd).toFixed(2)} |{' '}
                                      <strong>Con carga:</strong> ${Number(q.total_con_carga_usd || 0).toFixed(2)} |{' '}
                                      <strong>Grúa:</strong> ${Number(q.grua_usd || 0).toFixed(2)}
                                    </div>
                                  )}
                                  <pre style={{
                                    marginTop: '0.45rem',
                                    background: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '8px',
                                    padding: '0.6rem',
                                    overflowX: 'auto',
                                    fontSize: '0.72rem',
                                    maxHeight: '240px'
                                  }}>
                                    {JSON.stringify(q.detalle_costos, null, 2)}
                                  </pre>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB 5: SEGURIDAD (CAMBIAR CONTRASEÑA) */}
        {activeTab === 'seguridad' && (
          <div style={{ maxWidth: '460px', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1.25rem' }}>
            <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#022054', marginBottom: '0.85rem' }}>
              Cambiar contraseña de administrador
            </div>
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>Contraseña actual</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>Nueva contraseña (mín. 6 caracteres)</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>Confirmar nueva contraseña</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>
              <button
                type="submit"
                disabled={savingKey === 'change-pw'}
                style={{
                  padding: '0.68rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#022054',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                {savingKey === 'change-pw' ? 'Guardando...' : 'Actualizar contraseña'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default ConfiguracionAdminScreen;
