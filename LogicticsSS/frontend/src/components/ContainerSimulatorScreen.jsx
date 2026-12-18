import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowLeft, RotateCw, ArrowUpDown, Trash2, Copy, Sparkles,
  Box, Layers, Eye, Maximize2, Plus, AlertTriangle, CheckCircle2,
  Container, RefreshCw, Calculator
} from 'lucide-react';

const FT_PER_M = 3.28084;
const M_PER_FT = 0.3048;

// Dimensiones interiores exactas basadas en metros: 3m / 6m / 12m de largo × 2.25m ancho × 2.30m alto
const CONTAINERS = {
  '10': {
    id: '10',
    label: "10 Pies (3 m)",
    Lm: 3.0,
    Wm: 2.25,
    Hm: 2.3,
    L: Number((3.0 * FT_PER_M).toFixed(2)),
    W: Number((2.25 * FT_PER_M).toFixed(2)),
    H: Number((2.3 * FT_PER_M).toFixed(2))
  },
  '20': {
    id: '20',
    label: "20 Pies (6 m)",
    Lm: 6.0,
    Wm: 2.25,
    Hm: 2.3,
    L: Number((6.0 * FT_PER_M).toFixed(2)),
    W: Number((2.25 * FT_PER_M).toFixed(2)),
    H: Number((2.3 * FT_PER_M).toFixed(2))
  },
  '40': {
    id: '40',
    label: "40 Pies (12 m)",
    Lm: 12.0,
    Wm: 2.25,
    Hm: 2.3,
    L: Number((12.0 * FT_PER_M).toFixed(2)),
    W: Number((2.25 * FT_PER_M).toFixed(2)),
    H: Number((2.3 * FT_PER_M).toFixed(2))
  }
};

// Catálogo realista de artículos del hogar (Largo × Ancho × Alto en pies)
const CATALOG_CATEGORIES = [
  { id: 'all', label: 'Todos', icon: '📦' },
  { id: 'electro', label: 'Electrodomésticos', icon: '❄️' },
  { id: 'camas', label: 'Camas', icon: '🛏️' },
  { id: 'muebles', label: 'Sofás y Muebles', icon: '🛋️' },
  { id: 'tv', label: 'TVs y Cómputo', icon: '📺' },
  { id: 'cajas', label: 'Cajas y Barriles', icon: '📦' },
  { id: 'otros', label: 'Herramientas y Bicis', icon: '🛠️' }
];

const CATALOG_ITEMS = [
  // Electrodomésticos
  { id: 'refri_sencillo', cat: 'electro', name: 'Refrigerador Sencillo', icon: '🧊', L: 2.5, W: 2.5, H: 5.5, color: '#38bdf8', canStand: false, sturdyTop: true },
  { id: 'refri_doble', cat: 'electro', name: 'Refrigerador Doble Puerta', icon: '❄️', L: 3.0, W: 2.8, H: 6.0, color: '#0284c7', canStand: false, sturdyTop: true },
  { id: 'refri_mini', cat: 'electro', name: 'Mini Refrigerador', icon: '🧊', L: 1.8, W: 1.8, H: 2.8, color: '#7dd3fc', canStand: false, sturdyTop: true },
  { id: 'cocina_30', cat: 'electro', name: 'Cocina / Estufa (30")', icon: '🔥', L: 2.5, W: 2.3, H: 3.0, color: '#fb923c', canStand: false, sturdyTop: true },
  { id: 'cocina_36', cat: 'electro', name: 'Cocina Grande (36")', icon: '🔥', L: 3.0, W: 2.5, H: 3.0, color: '#ea580c', canStand: false, sturdyTop: true },
  { id: 'lavadora', cat: 'electro', name: 'Lavadora', icon: '🌀', L: 2.3, W: 2.3, H: 3.3, color: '#60a5fa', canStand: false, sturdyTop: true },
  { id: 'secadora', cat: 'electro', name: 'Secadora', icon: '💨', L: 2.3, W: 2.3, H: 3.3, color: '#93c5fd', canStand: false, sturdyTop: true },
  { id: 'microondas', cat: 'electro', name: 'Microondas (caja)', icon: '📟', L: 1.8, W: 1.4, H: 1.2, color: '#a78bfa', canStand: false, sturdyTop: true },
  { id: 'licuadora', cat: 'electro', name: 'Licuadora / Pequeño Electro.', icon: '🥤', L: 1.1, W: 1.0, H: 1.3, color: '#c4b5fd', canStand: false, sturdyTop: true },
  { id: 'ventilador', cat: 'electro', name: 'Ventilador Pedestal / Piso', icon: '🌀', L: 2.0, W: 1.8, H: 1.2, color: '#38bdf8', canStand: false, sturdyTop: true },
  { id: 'ac_ventana', cat: 'electro', name: 'Aire Acondicionado Ventana', icon: '❄️', L: 2.0, W: 1.8, H: 1.5, color: '#22d3ee', canStand: false, sturdyTop: true },
  { id: 'ac_split', cat: 'electro', name: 'Aire Acondicionado Mini Split', icon: '🌬️', L: 3.0, W: 1.5, H: 2.2, color: '#06b6d4', canStand: false, sturdyTop: true },
  { id: 'ac_portatil', cat: 'electro', name: 'Aire Acondicionado Portátil', icon: '🧊', L: 1.6, W: 1.5, H: 2.7, color: '#0891b2', canStand: false, sturdyTop: true },

  // Camas (pueden ponerse verticales contra la pared!)
  { id: 'cama_twin', cat: 'camas', name: 'Cama Twin / Individual', icon: '🛏️', L: 6.3, W: 3.2, H: 1.6, color: '#818cf8', canStand: true, sturdyTop: true },
  { id: 'cama_full', cat: 'camas', name: 'Cama Full / Matrimonial', icon: '🛏️', L: 6.3, W: 4.5, H: 1.6, color: '#6366f1', canStand: true, sturdyTop: true },
  { id: 'cama_queen', cat: 'camas', name: 'Cama Queen', icon: '🛏️', L: 6.7, W: 5.0, H: 1.6, color: '#4f46e5', canStand: true, sturdyTop: true },
  { id: 'cama_king', cat: 'camas', name: 'Cama King', icon: '👑', L: 6.7, W: 6.3, H: 1.6, color: '#4338ca', canStand: true, sturdyTop: true },
  { id: 'comoda', cat: 'camas', name: 'Cómoda / Gavetero', icon: '🗄️', L: 4.0, W: 1.8, H: 3.0, color: '#b45309', canStand: false, sturdyTop: true },
  { id: 'mesa_noche', cat: 'camas', name: 'Mesa de Noche', icon: '🪑', L: 1.8, W: 1.6, H: 2.0, color: '#d97706', canStand: false, sturdyTop: true },

  // Sofás y Muebles (vertical u horizontal!)
  { id: 'sofa_3', cat: 'muebles', name: 'Sofá 3 Plazas', icon: '🛋️', L: 7.2, W: 3.0, H: 2.8, color: '#10b981', canStand: true, sturdyTop: false },
  { id: 'sofa_2', cat: 'muebles', name: 'Sofá 2 Plazas (Loveseat)', icon: '🛋️', L: 5.2, W: 3.0, H: 2.8, color: '#059669', canStand: true, sturdyTop: false },
  { id: 'sillon', cat: 'muebles', name: 'Sillón Individual / Reclinable', icon: '💺', L: 3.2, W: 3.0, H: 3.2, color: '#34d399', canStand: true, sturdyTop: false },
  { id: 'mesa_comedor', cat: 'muebles', name: 'Mesa Comedor (6 pers.)', icon: '🍽️', L: 6.0, W: 3.3, H: 2.5, color: '#92400e', canStand: true, sturdyTop: true },
  { id: 'silla_comedor', cat: 'muebles', name: 'Silla de Comedor', icon: '🪑', L: 1.6, W: 1.6, H: 3.0, color: '#b45309', canStand: false, sturdyTop: false },
  { id: 'mueble_tv', cat: 'muebles', name: 'Mueble de TV / Consola', icon: '🪵', L: 5.0, W: 1.6, H: 2.2, color: '#78350f', canStand: true, sturdyTop: true },

  // Televisores
  { id: 'tv_43', cat: 'tv', name: 'TV 32" – 43" (caja)', icon: '📺', L: 3.5, W: 0.6, H: 2.3, color: '#334155', canStand: false, sturdyTop: false },
  { id: 'tv_55', cat: 'tv', name: 'TV 50" – 55" (caja)', icon: '📺', L: 4.5, W: 0.7, H: 2.8, color: '#1e293b', canStand: false, sturdyTop: false },
  { id: 'tv_75', cat: 'tv', name: 'TV 65" – 75" (caja)', icon: '📺', L: 5.8, W: 0.8, H: 3.5, color: '#0f172a', canStand: false, sturdyTop: false },
  { id: 'tv_85', cat: 'tv', name: 'TV 85" (caja)', icon: '🖥️', L: 6.8, W: 0.9, H: 4.0, color: '#020617', canStand: false, sturdyTop: false },
  { id: 'computadora', cat: 'tv', name: 'Computadora + Monitor (caja)', icon: '🖥️', L: 2.2, W: 1.8, H: 1.8, color: '#475569', canStand: false, sturdyTop: true },
  { id: 'impresora', cat: 'tv', name: 'Impresora / Multifuncional', icon: '🖨️', L: 1.8, W: 1.6, H: 1.3, color: '#64748b', canStand: false, sturdyTop: true },
  { id: 'laptop', cat: 'tv', name: 'Laptop / Maletín', icon: '💻', L: 1.4, W: 1.1, H: 0.5, color: '#334155', canStand: false, sturdyTop: true },

  // Cajas y Barriles
  { id: 'caja_s', cat: 'cajas', name: 'Caja Pequeña (16×12×12")', icon: '📦', L: 1.3, W: 1.0, H: 1.0, color: '#f59e0b', canStand: false, sturdyTop: true },
  { id: 'caja_m', cat: 'cajas', name: 'Caja Mediana (18×18×16")', icon: '📦', L: 1.5, W: 1.5, H: 1.3, color: '#d97706', canStand: false, sturdyTop: true },
  { id: 'caja_l', cat: 'cajas', name: 'Caja Grande (24×18×18")', icon: '📦', L: 2.0, W: 1.5, H: 1.5, color: '#b45309', canStand: false, sturdyTop: true },
  { id: 'caja_xl', cat: 'cajas', name: 'Caja XL / Ropa (24×20×24")', icon: '🧳', L: 2.0, W: 1.7, H: 2.0, color: '#92400e', canStand: false, sturdyTop: true },
  { id: 'barril', cat: 'cajas', name: 'Barril / Tanque (55 gal)', icon: '🛢️', L: 2.0, W: 2.0, H: 3.0, color: '#2563eb', canStand: false, sturdyTop: true },

  // Herramientas, Escaleras, Bicicletas y Otros
  { id: 'escalera_tijera', cat: 'otros', name: 'Escalera de Tijera (6 ft)', icon: '🪜', L: 6.0, W: 1.8, H: 0.6, color: '#eab308', canStand: true, sturdyTop: false },
  { id: 'escalera_ext', cat: 'otros', name: 'Escalera Extensible (8 ft)', icon: '🪜', L: 8.0, W: 1.6, H: 0.7, color: '#ca8a04', canStand: true, sturdyTop: false },
  { id: 'taladro', cat: 'otros', name: 'Taladro / Maletín Eléctrico', icon: '🪛', L: 1.5, W: 1.2, H: 0.8, color: '#f97316', canStand: false, sturdyTop: true },
  { id: 'sierra_mesa', cat: 'otros', name: 'Sierra de Mesa / Cortadora', icon: '🪚', L: 3.0, W: 2.5, H: 3.0, color: '#ea580c', canStand: false, sturdyTop: false },
  { id: 'sierra_inglete', cat: 'otros', name: 'Cortadora de Banco / Inglete', icon: '⚙️', L: 2.2, W: 2.0, H: 1.8, color: '#c2410c', canStand: false, sturdyTop: false },
  { id: 'compresor', cat: 'otros', name: 'Compresor de Aire', icon: '🔧', L: 2.2, W: 1.5, H: 2.5, color: '#b91c1c', canStand: false, sturdyTop: false },
  { id: 'herramientas', cat: 'otros', name: 'Caja de Herramientas', icon: '🧰', L: 2.5, W: 1.5, H: 2.8, color: '#dc2626', canStand: false, sturdyTop: true },
  { id: 'bici_adulto', cat: 'otros', name: 'Bicicleta Adulto', icon: '🚲', L: 5.8, W: 1.8, H: 3.4, color: '#ef4444', canStand: true, sturdyTop: false },
  { id: 'bici_nino', cat: 'otros', name: 'Bicicleta Niño', icon: '🚲', L: 4.0, W: 1.5, H: 2.5, color: '#f87171', canStand: true, sturdyTop: false },
  { id: 'parrilla', cat: 'otros', name: 'Parrilla / Asador', icon: '🍖', L: 4.0, W: 2.0, H: 3.6, color: '#475569', canStand: false, sturdyTop: false }
];

// Grupos de iconos para el toolbar compacto (iconos vectoriales estilo iPhone/iOS + popup de tamaños)
const TOOLBAR_GROUPS = [
  { id: 'refri', cat: 'electro', label: 'Refrigeradores', icon: '❄️', color: '#0284c7', grad: 'linear-gradient(145deg, #38bdf8 0%, #0284c7 100%)', itemIds: ['refri_sencillo', 'refri_doble', 'refri_mini'] },
  { id: 'cocina', cat: 'electro', label: 'Cocinas / Estufas', icon: '🔥', color: '#ea580c', grad: 'linear-gradient(145deg, #fb923c 0%, #ea580c 100%)', itemIds: ['cocina_30', 'cocina_36'] },
  { id: 'lavado', cat: 'electro', label: 'Lavadora y Secadora', icon: '🌀', color: '#2563eb', grad: 'linear-gradient(145deg, #60a5fa 0%, #2563eb 100%)', itemIds: ['lavadora', 'secadora'] },
  { id: 'peq_electro', cat: 'electro', label: 'Microondas, Licuadora y Ventilador', icon: '📟', color: '#7c3aed', grad: 'linear-gradient(145deg, #a78bfa 0%, #7c3aed 100%)', itemIds: ['microondas', 'licuadora', 'ventilador'] },
  { id: 'aires', cat: 'electro', label: 'Aires Acondicionados', icon: '🌬️', color: '#0891b2', grad: 'linear-gradient(145deg, #22d3ee 0%, #0891b2 100%)', itemIds: ['ac_ventana', 'ac_split', 'ac_portatil'] },
  { id: 'camas', cat: 'camas', label: 'Camas (Twin, Full, Queen, King)', icon: '🛏️', color: '#4f46e5', grad: 'linear-gradient(145deg, #818cf8 0%, #4338ca 100%)', itemIds: ['cama_twin', 'cama_full', 'cama_queen', 'cama_king'] },
  { id: 'dormitorio', cat: 'camas', label: 'Cómoda y Mesa de Noche', icon: '🗄️', color: '#b45309', grad: 'linear-gradient(145deg, #f59e0b 0%, #b45309 100%)', itemIds: ['comoda', 'mesa_noche'] },
  { id: 'sofas', cat: 'muebles', label: 'Sofás y Sillones', icon: '🛋️', color: '#059669', grad: 'linear-gradient(145deg, #34d399 0%, #059669 100%)', itemIds: ['sofa_3', 'sofa_2', 'sillon'] },
  { id: 'comedor', cat: 'muebles', label: 'Comedor y Mueble TV', icon: '🍽️', color: '#92400e', grad: 'linear-gradient(145deg, #d97706 0%, #92400e 100%)', itemIds: ['mesa_comedor', 'silla_comedor', 'mueble_tv'] },
  { id: 'tvs', cat: 'tv', label: 'Televisores (32" a 85")', icon: '📺', color: '#1e293b', grad: 'linear-gradient(145deg, #475569 0%, #0f172a 100%)', itemIds: ['tv_43', 'tv_55', 'tv_75', 'tv_85'] },
  { id: 'computo', cat: 'tv', label: 'Computadoras e Impresoras', icon: '🖥️', color: '#334155', grad: 'linear-gradient(145deg, #64748b 0%, #334155 100%)', itemIds: ['computadora', 'impresora', 'laptop'] },
  { id: 'cajas', cat: 'cajas', label: 'Cajas y Barriles', icon: '📦', color: '#d97706', grad: 'linear-gradient(145deg, #fbbf24 0%, #b45309 100%)', itemIds: ['caja_s', 'caja_m', 'caja_l', 'caja_xl', 'barril'] },
  { id: 'herramientas', cat: 'otros', label: 'Escaleras y Herramientas', icon: '🛠️', color: '#dc2626', grad: 'linear-gradient(145deg, #f87171 0%, #dc2626 100%)', itemIds: ['escalera_tijera', 'escalera_ext', 'taladro', 'sierra_mesa', 'sierra_inglete', 'compresor', 'herramientas'] },
  { id: 'bicis', cat: 'otros', label: 'Bicicletas y Parrilla', icon: '🚲', color: '#e11d48', grad: 'linear-gradient(145deg, #fb7185 0%, #e11d48 100%)', itemIds: ['bici_adulto', 'bici_nino', 'parrilla'] }
];

// Iconos vectoriales nítidos estilo iOS / iPhone (reconocibles al instante)
function renderGroupSvgIcon(groupId, size = 26) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: '#ffffff', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (groupId) {
    case 'refri':
      return (
        <svg {...common}>
          <rect x="6" y="2.5" width="12" height="19" rx="2" fill="rgba(255,255,255,0.16)" />
          <line x1="6" y1="9.5" x2="18" y2="9.5" />
          <line x1="9" y1="5.5" x2="9" y2="7.5" strokeWidth="2.2" />
          <line x1="9" y1="12" x2="9" y2="16" strokeWidth="2.2" />
        </svg>
      );
    case 'cocina':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="17" rx="2" fill="rgba(255,255,255,0.14)" />
          <line x1="4" y1="8.5" x2="20" y2="8.5" />
          <circle cx="8" cy="6.2" r="0.9" fill="#ffffff" />
          <circle cx="12" cy="6.2" r="0.9" fill="#ffffff" />
          <circle cx="16" cy="6.2" r="0.9" fill="#ffffff" />
          <rect x="7" y="11.5" width="10" height="6.5" rx="1" fill="rgba(255,255,255,0.22)" />
          <line x1="9" y1="10" x2="15" y2="10" />
        </svg>
      );
    case 'lavado':
      return (
        <svg {...common}>
          <rect x="4" y="3" width="16" height="18" rx="2" fill="rgba(255,255,255,0.14)" />
          <line x1="4" y1="7.5" x2="20" y2="7.5" />
          <circle cx="7.5" cy="5.2" r="0.8" fill="#ffffff" />
          <circle cx="10.5" cy="5.2" r="0.8" fill="#ffffff" />
          <circle cx="12" cy="14" r="4.3" fill="rgba(255,255,255,0.2)" />
          <path d="M9.5 14.3c1-1.2 2 1.2 3 0s2 0 2 0" />
        </svg>
      );
    case 'peq_electro':
      return (
        <svg {...common}>
          <rect x="2.5" y="6" width="19" height="12" rx="2" fill="rgba(255,255,255,0.15)" />
          <rect x="5" y="8.5" width="10" height="7" rx="1" fill="rgba(255,255,255,0.22)" />
          <circle cx="18.2" cy="10" r="0.9" fill="#ffffff" />
          <circle cx="18.2" cy="13.5" r="0.9" fill="#ffffff" />
        </svg>
      );
    case 'aires':
      return (
        <svg {...common}>
          <rect x="2.5" y="4.5" width="19" height="8" rx="2" fill="rgba(255,255,255,0.18)" />
          <line x1="6" y1="10" x2="18" y2="10" />
          <path d="M7 15.5c0 1.8-1 2.8-1 4" />
          <path d="M12 15.5c0 1.8 0 2.8 0 4" />
          <path d="M17 15.5c0 1.8 1 2.8 1 4" />
        </svg>
      );
    case 'camas':
      return (
        <svg {...common}>
          <path d="M3 18v-9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9" />
          <path d="M3 13h18" />
          <rect x="5.5" y="9" width="4.5" height="3.5" rx="1" fill="rgba(255,255,255,0.28)" />
          <path d="M3 16h18" />
        </svg>
      );
    case 'dormitorio':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="15" rx="2" fill="rgba(255,255,255,0.15)" />
          <line x1="4" y1="9" x2="20" y2="9" />
          <line x1="4" y1="14" x2="20" y2="14" />
          <line x1="10.5" y1="6.5" x2="13.5" y2="6.5" />
          <line x1="10.5" y1="11.5" x2="13.5" y2="11.5" />
          <line x1="10.5" y1="16.5" x2="13.5" y2="16.5" />
          <line x1="6.5" y1="19" x2="6.5" y2="21" />
          <line x1="17.5" y1="19" x2="17.5" y2="21" />
        </svg>
      );
    case 'sofas':
      return (
        <svg {...common}>
          <path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" fill="rgba(255,255,255,0.16)" />
          <path d="M3 12a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v2h10v-2a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v5H3v-5z" fill="rgba(255,255,255,0.24)" />
          <line x1="5" y1="17" x2="5" y2="19.5" />
          <line x1="19" y1="17" x2="19" y2="19.5" />
        </svg>
      );
    case 'comedor':
      return (
        <svg {...common}>
          <rect x="3" y="9" width="18" height="3" rx="1" fill="rgba(255,255,255,0.25)" />
          <line x1="6" y1="12" x2="6" y2="19" />
          <line x1="18" y1="12" x2="18" y2="19" />
          <line x1="12" y1="12" x2="12" y2="19" />
        </svg>
      );
    case 'tvs':
      return (
        <svg {...common}>
          <rect x="2.5" y="4.5" width="19" height="12.5" rx="2" fill="rgba(255,255,255,0.18)" />
          <line x1="8" y1="20" x2="16" y2="20" />
          <line x1="12" y1="17" x2="12" y2="20" />
          <path d="M6 8l3-1.5" strokeOpacity="0.7" />
        </svg>
      );
    case 'computo':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="11" rx="1.8" fill="rgba(255,255,255,0.18)" />
          <path d="M2 18.5h20" strokeWidth="2.2" />
          <line x1="10" y1="15" x2="14" y2="15" />
        </svg>
      );
    case 'cajas':
      return (
        <svg {...common}>
          <path d="M12 3L3.5 7.5v9L12 21l8.5-4.5v-9L12 3z" fill="rgba(255,255,255,0.18)" />
          <polyline points="3.5 7.5 12 12 20.5 7.5" />
          <line x1="12" y1="12" x2="12" y2="21" />
          <line x1="7.8" y1="5.2" x2="16.2" y2="9.8" strokeOpacity="0.8" />
        </svg>
      );
    case 'herramientas':
      return (
        <svg {...common}>
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5 5 0 0 1-6.9 6.9l-6.6 6.6a2 2 0 0 1-2.8-2.8l6.6-6.6a5 5 0 0 1 6.9-6.9l-3.3 2.9z" fill="rgba(255,255,255,0.18)" />
        </svg>
      );
    case 'bicis':
      return (
        <svg {...common}>
          <circle cx="6" cy="16.5" r="3.5" fill="rgba(255,255,255,0.15)" />
          <circle cx="18" cy="16.5" r="3.5" fill="rgba(255,255,255,0.15)" />
          <path d="M6 16.5L10.5 9h4l3.5 7.5" />
          <path d="M10.5 9L12 16.5h6" />
          <line x1="9" y1="9" x2="12" y2="9" />
          <path d="M14.5 9l1.5-2.5h2" />
        </svg>
      );
    default:
      return null;
  }
}

const EPS = 0.001;

// Dimensiones efectivas según rotación en piso (rot90) y orientación vertical (vertical)
function getDims(item) {
  let l = item.L;
  let w = item.W;
  let h = item.H;
  if (item.vertical) {
    // Parar verticalmente: intercambia Largo (L) y Alto (H)
    const tmp = l;
    l = h;
    h = tmp;
  }
  if (item.rot90) {
    const tmp = l;
    l = w;
    w = tmp;
  }
  return { l, w, h };
}

function boxesOverlap2D(ax, ay, al, aw, bx, by, bl, bw) {
  return ax < bx + bl - EPS && ax + al > bx + EPS && ay < by + bw - EPS && ay + aw > by + EPS;
}

function boxesOverlap3D(a, ad, b, bd) {
  return (
    a.x < b.x + bd.l - EPS && a.x + ad.l > b.x + EPS &&
    a.y < b.y + bd.w - EPS && a.y + ad.w > b.y + EPS &&
    a.z < b.z + bd.h - EPS && a.z + ad.h > b.z + EPS
  );
}

function overlapArea2D(ax, ay, al, aw, bx, by, bl, bw) {
  const ox = Math.max(0, Math.min(ax + al, bx + bl) - Math.max(ax, bx));
  const oy = Math.max(0, Math.min(ay + aw, by + bw) - Math.max(ay, by));
  return ox * oy;
}

// Calcula la altura Z de soporte en (x, y) garantizando apoyo sólido (mínimo 80% de la base apoyada sobre objetos resistentes; NUNCA flotando en el aire)
function findSupportZ(x, y, dims, existingItems, ignoreUid, containerH) {
  const overlapping = [];
  let supportZ = 0;

  for (const other of existingItems) {
    if (other.uid === ignoreUid) continue;
    const od = getDims(other);
    if (boxesOverlap2D(x, y, dims.l, dims.w, other.x, other.y, od.l, od.w)) {
      const topZ = Number((other.z + od.h).toFixed(2));
      overlapping.push({ other, od, topZ });
      if (topZ > supportZ) supportZ = topZ;
    }
  }

  if (supportZ + dims.h > containerH + EPS) return null;

  // Si está encima de otros objetos (supportZ > 0), exigir soporte físico real:
  // 1) Solo se puede apoyar sobre objetos con sturdyTop === true (nunca sobre TVs, bicis, sofás, escaleras, etc.)
  // 2) Al menos el 80% del área de la base debe descansar sobre superficies a esa misma altura supportZ
  // 3) El centro de gravedad (cx, cy) debe caer sobre una superficie sólida de soporte
  if (supportZ > EPS) {
    const baseArea = dims.l * dims.w;
    let supportedArea = 0;
    const cx = x + dims.l / 2;
    const cy = y + dims.w / 2;
    let centerSupported = false;

    for (const { other, od, topZ } of overlapping) {
      if (Math.abs(topZ - supportZ) <= 0.08) {
        if (!other.sturdyTop) return null;
        supportedArea += overlapArea2D(x, y, dims.l, dims.w, other.x, other.y, od.l, od.w);
        if (cx >= other.x - EPS && cx <= other.x + od.l + EPS && cy >= other.y - EPS && cy <= other.y + od.w + EPS) {
          centerSupported = true;
        }
      }
    }

    if (!centerSupported || supportedArea / baseArea < 0.80) {
      return null;
    }
  }

  // Verificar que no choque en 3D con ningún otro objeto
  const candidate = { x, y, z: supportZ };
  for (const other of existingItems) {
    if (other.uid === ignoreUid) continue;
    const od = getDims(other);
    if (boxesOverlap3D(candidate, dims, other, od)) return null;
  }
  return Number(supportZ.toFixed(2));
}

// Aplica gravedad a todos los artículos tras mover o quitar uno, para que ninguno quede flotando
function settleGravity(allItems, container) {
  const ordered = [...allItems].sort((a, b) => a.z - b.z);
  const settled = [];
  for (const it of ordered) {
    const d = getDims(it);
    const zHere = findSupportZ(it.x, it.y, d, settled, it.uid, container.H);
    if (zHere !== null) {
      settled.push({ ...it, z: zHere });
    } else {
      // Si perdió su soporte sólido, reubicar en el mejor espacio disponible
      const spot = findBestSpot(it, settled, container, it.uid);
      if (spot) {
        settled.push({ ...it, ...spot });
      } else {
        settled.push({ ...it, z: 0 });
      }
    }
  }
  return settled;
}

// Encuentra la mejor posición libre (x, y, z) dentro del contenedor (preferencia: fondo primero, luego piso, luego apilado)
function findBestSpot(item, existingItems, container, ignoreUid = null) {
  const dims = getDims(item);
  if (dims.l > container.L + EPS || dims.w > container.W + EPS || dims.h > container.H + EPS) {
    return null;
  }

  const xSet = new Set([0]);
  const ySet = new Set([0]);
  for (const other of existingItems) {
    if (other.uid === ignoreUid) continue;
    const od = getDims(other);
    if (other.x + od.l <= container.L - dims.l + EPS) xSet.add(Number((other.x + od.l).toFixed(2)));
    if (other.x <= container.L - dims.l + EPS) xSet.add(Number(other.x.toFixed(2)));
    if (other.y + od.w <= container.W - dims.w + EPS) ySet.add(Number((other.y + od.w).toFixed(2)));
    if (other.y <= container.W - dims.w + EPS) ySet.add(Number(other.y.toFixed(2)));
  }

  // También agregar una cuadrícula fina de respaldo cada 0.5 ft si hace falta
  for (let gx = 0; gx <= container.L - dims.l + EPS; gx += 1.0) xSet.add(Number(gx.toFixed(2)));
  for (let gy = 0; gy <= container.W - dims.w + EPS; gy += 0.8) ySet.add(Number(gy.toFixed(2)));

  const xs = Array.from(xSet).filter((v) => v >= -EPS && v <= container.L - dims.l + EPS).sort((a, b) => a - b);
  const ys = Array.from(ySet).filter((v) => v >= -EPS && v <= container.W - dims.w + EPS).sort((a, b) => a - b);

  let best = null;
  for (const x of xs) {
    for (const y of ys) {
      const z = findSupportZ(x, y, dims, existingItems, ignoreUid, container.H);
      if (z === null) continue;
      // Score: priorizar fondo del contenedor (x pequeño), luego piso o apilado compacto
      const score = x * 10 + z * 1.6 + y * 0.4;
      if (!best || score < best.score) {
        best = { x, y, z, score };
      }
    }
  }
  return best ? { x: best.x, y: best.y, z: best.z } : null;
}

// Re-empaca todos los artículos inteligentemente (más grandes abajo, cajas arriba)
function autoPackAll(items, container) {
  const sorted = [...items].sort((a, b) => {
    const da = getDims(a);
    const db = getDims(b);
    const volA = da.l * da.w * da.h;
    const volB = db.l * db.w * db.h;
    if (a.sturdyTop !== b.sturdyTop) return a.sturdyTop ? -1 : 1;
    return volB - volA;
  });

  const placed = [];
  const overflow = [];

  for (const raw of sorted) {
    // Intentar orientación actual, luego rotado 90°
    let spot = findBestSpot(raw, placed, container);
    let chosen = raw;
    if (!spot) {
      const rotated = { ...raw, rot90: !raw.rot90 };
      spot = findBestSpot(rotated, placed, container);
      if (spot) chosen = rotated;
    }
    if (spot) {
      placed.push({ ...chosen, x: spot.x, y: spot.y, z: spot.z });
    } else {
      overflow.push(raw);
    }
  }
  return { placed, overflow };
}

// Utilidad para oscurecer/aclarar color hex en caras 3D
function shadeHex(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + percent));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + percent));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + percent));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export default function ContainerSimulatorScreen({ onBackToLanding, onNavigateToContenedor, isLightMode }) {
  const [containerSize, setContainerSize] = useState('40');
  const [unit, setUnit] = useState('m'); // 'm' | 'ft'
  const [activeCategory, setActiveCategory] = useState('all');

  const fmtLen = (ftVal) => (unit === 'm' ? `${(ftVal * M_PER_FT).toFixed(2)} m` : `${Number(ftVal).toFixed(1)}'`);
  const fmtDimTriple = (lFt, wFt, hFt) =>
    unit === 'm'
      ? `${(lFt * M_PER_FT).toFixed(2)} × ${(wFt * M_PER_FT).toFixed(2)} × ${(hFt * M_PER_FT).toFixed(2)} m`
      : `${lFt.toFixed(1)}' × ${wFt.toFixed(1)}' × ${hFt.toFixed(1)}'`;
  const fmtContSubtitle = (c) => {
    const volM3 = (c.Lm * c.Wm * c.Hm).toFixed(1);
    const volFt3 = Math.round(c.L * c.W * c.H).toLocaleString('en-US');
    return unit === 'm'
      ? `${c.Lm.toFixed(2)} × ${c.Wm.toFixed(2)} × ${c.Hm.toFixed(2)} m (${volM3} m³)`
      : `${c.L.toFixed(1)}' × ${c.W.toFixed(1)}' × ${c.H.toFixed(1)}' (${volFt3} ft³)`;
  };
  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'top' | 'side'
  const [items, setItems] = useState([]);
  const [overflowItems, setOverflowItems] = useState([]);
  const [selectedUid, setSelectedUid] = useState(null);
  const [hoveredCatalogItem, setHoveredCatalogItem] = useState(null);
  const [activeGroupPopup, setActiveGroupPopup] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 900 : false);

  // Dragging state en Vista Planta (2D Top) y Vista 3D Isométrica
  const topSvgRef = useRef(null);
  const isoSvgRef = useRef(null);
  const [dragState, setDragState] = useState(null);
  const [drag3DState, setDrag3DState] = useState(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const container = CONTAINERS[containerSize];

  const notify = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg((prev) => (prev === msg ? '' : prev)), 3600);
  };

  // Cambiar tamaño de contenedor y re-empacar automáticamente
  const handleContainerChange = (newSize) => {
    setContainerSize(newSize);
    const nextCont = CONTAINERS[newSize];
    const allCurrent = [...items, ...overflowItems];
    if (allCurrent.length === 0) return;
    const { placed, overflow } = autoPackAll(allCurrent, nextCont);
    setItems(placed);
    setOverflowItems(overflow);
    if (overflow.length > 0) {
      notify(`⚠ ${overflow.length} artículo(s) no cupieron en ${nextCont.label}.`);
    } else {
      notify(`✓ Todos los artículos acomodados en ${nextCont.label}.`);
    }
  };

  // Agregar artículo del catálogo
  const handleAddItem = (catalogItem) => {
    const baseItem = {
      ...catalogItem,
      uid: `${catalogItem.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      rot90: false,
      vertical: false
    };
    let spot = findBestSpot(baseItem, items, container);
    let finalItem = baseItem;
    if (!spot) {
      const rotItem = { ...baseItem, rot90: true };
      spot = findBestSpot(rotItem, items, container);
      if (spot) finalItem = rotItem;
    }
    if (!spot && baseItem.canStand) {
      const vertItem = { ...baseItem, vertical: true };
      spot = findBestSpot(vertItem, items, container);
      if (spot) finalItem = vertItem;
    }
    if (spot) {
      const placedItem = { ...finalItem, x: spot.x, y: spot.y, z: spot.z };
      setItems((prev) => [...prev, placedItem]);
      setSelectedUid(placedItem.uid);
      notify(`+ ${catalogItem.name} agregado${spot.z > 0 ? ' (apilado)' : ''}.`);
    } else {
      setOverflowItems((prev) => [...prev, baseItem]);
      notify(`⚠ No hay espacio libre para ${catalogItem.name} en ${container.label}. Prueba "Auto-Organizar" o cambia a un contenedor más grande.`);
    }
  };

  // Cargar un ejemplo prearmado de mudanza típica
  const handleLoadPreset = () => {
    const presetIds = [
      'refri_doble', 'cocina_30', 'lavadora', 'secadora',
      'cama_queen', 'cama_twin', 'sofa_3', 'sofa_2',
      'mesa_comedor', 'tv_65', 'microondas', 'licuadora',
      'bici_adulto', 'caja_xl', 'caja_xl', 'caja_l', 'caja_l', 'caja_l', 'caja_m', 'caja_m', 'barril'
    ];
    const presetItems = presetIds
      .map((id, idx) => {
        const found = CATALOG_ITEMS.find((c) => c.id === id);
        if (!found) return null;
        return {
          ...found,
          uid: `preset_${id}_${idx}_${Date.now()}`,
          rot90: false,
          vertical: id === 'sofa_3' || id === 'cama_queen'
        };
      })
      .filter(Boolean);

    const { placed, overflow } = autoPackAll(presetItems, container);
    setItems(placed);
    setOverflowItems(overflow);
    setSelectedUid(placed[0]?.uid || null);
    notify(`✨ Mudanza de ejemplo cargada (${placed.length} artículos en ${container.label}).`);
  };

  const handleAutoOrganize = () => {
    const allCurrent = [...items, ...overflowItems];
    if (allCurrent.length === 0) return;
    const { placed, overflow } = autoPackAll(allCurrent, container);
    setItems(placed);
    setOverflowItems(overflow);
    if (overflow.length === 0) {
      notify(`✨ Espacio optimizado: los ${placed.length} artículos caben perfectamente.`);
    } else {
      notify(`⚠ Se acomodaron ${placed.length}, pero ${overflow.length} no caben en ${container.label}.`);
    }
  };

  const handleClearAll = () => {
    setItems([]);
    setOverflowItems([]);
    setSelectedUid(null);
    notify('Contenedor vaciado.');
  };

  const selectedItem = useMemo(
    () => items.find((it) => it.uid === selectedUid) || null,
    [items, selectedUid]
  );

  // Rotar 90° en piso
  const handleRotateSelected = () => {
    if (!selectedItem) return;
    const toggled = { ...selectedItem, rot90: !selectedItem.rot90 };
    const td = getDims(toggled);
    const nx = Math.min(Math.max(0, selectedItem.x), Math.max(0, container.L - td.l));
    const ny = Math.min(Math.max(0, selectedItem.y), Math.max(0, container.W - td.w));
    const zHere = findSupportZ(nx, ny, td, items, selectedItem.uid, container.H);
    if (zHere !== null) {
      setItems((prev) => settleGravity(prev.map((it) => (it.uid === selectedItem.uid ? { ...toggled, x: nx, y: ny, z: zHere } : it)), container));
      return;
    }
    const alt = findBestSpot(toggled, items, container, selectedItem.uid);
    if (alt) {
      setItems((prev) => settleGravity(prev.map((it) => (it.uid === selectedItem.uid ? { ...toggled, ...alt } : it)), container));
    } else {
      notify('⚠ No cabe rotado en este espacio.');
    }
  };

  // Parar vertical / acostar horizontal (sofás, camas, bicis, etc.)
  const handleToggleVerticalSelected = () => {
    if (!selectedItem) return;
    const toggled = { ...selectedItem, vertical: !selectedItem.vertical };
    const td = getDims(toggled);
    if (td.h > container.H + EPS) {
      notify(`⚠ En posición vertical mide ${fmtLen(td.h)} de alto y supera el techo (${fmtLen(container.H)}).`);
      return;
    }
    const nx = Math.min(Math.max(0, selectedItem.x), Math.max(0, container.L - td.l));
    const ny = Math.min(Math.max(0, selectedItem.y), Math.max(0, container.W - td.w));
    const zHere = findSupportZ(nx, ny, td, items, selectedItem.uid, container.H);
    if (zHere !== null) {
      setItems((prev) => settleGravity(prev.map((it) => (it.uid === selectedItem.uid ? { ...toggled, x: nx, y: ny, z: zHere } : it)), container));
      notify(toggled.vertical ? `⬆️ ${selectedItem.name} puesto VERTICAL.` : `⬇️ ${selectedItem.name} puesto HORIZONTAL.`);
      return;
    }
    const alt = findBestSpot(toggled, items, container, selectedItem.uid);
    if (alt) {
      setItems((prev) => settleGravity(prev.map((it) => (it.uid === selectedItem.uid ? { ...toggled, ...alt } : it)), container));
      notify(toggled.vertical ? `⬆️ ${selectedItem.name} puesto VERTICAL.` : `⬇️ ${selectedItem.name} puesto HORIZONTAL.`);
    } else {
      notify('⚠ No hay espacio libre para cambiar su orientación.');
    }
  };

  const handleDuplicateSelected = () => {
    if (!selectedItem) return;
    const orig = CATALOG_ITEMS.find((c) => c.id === selectedItem.id) || selectedItem;
    handleAddItem(orig);
  };

  const handleDeleteSelected = () => {
    if (!selectedItem) return;
    setItems((prev) => settleGravity(prev.filter((it) => it.uid !== selectedItem.uid), container));
    setSelectedUid(null);
  };

  // Mover con flechas o botones paso a paso
  const nudgeSelected = (dx, dy) => {
    if (!selectedItem) return;
    const d = getDims(selectedItem);
    const nx = Number(Math.min(Math.max(0, selectedItem.x + dx), Math.max(0, container.L - d.l)).toFixed(2));
    const ny = Number(Math.min(Math.max(0, selectedItem.y + dy), Math.max(0, container.W - d.w)).toFixed(2));
    const nz = findSupportZ(nx, ny, d, items, selectedItem.uid, container.H);
    if (nz !== null) {
      setItems((prev) => settleGravity(prev.map((it) => (it.uid === selectedItem.uid ? { ...it, x: nx, y: ny, z: nz } : it)), container));
    }
  };

  // Drag & drop en Vista Planta (2D Top)
  const getTopCoords = (clientX, clientY) => {
    const svg = topSvgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const padL = 40;
    const padT = 36;
    const vbW = 760;
    const vbH = 300;
    const innerW = vbW - padL - 24;
    const innerH = vbH - padT - 34;
    const sx = ((clientX - rect.left) / rect.width) * vbW;
    const sy = ((clientY - rect.top) / rect.height) * vbH;
    const fx = ((sx - padL) / innerW) * container.L;
    const fy = ((sy - padT) / innerH) * container.W;
    return { fx, fy };
  };

  const handleTopPointerDown = (e, item) => {
    e.stopPropagation();
    setSelectedUid(item.uid);
    const pt = getTopCoords(e.clientX, e.clientY);
    if (!pt) return;
    setDragState({ uid: item.uid, offX: pt.fx - item.x, offY: pt.fy - item.y });
  };

  const handleTopPointerMove = (e) => {
    if (!dragState) return;
    const pt = getTopCoords(e.clientX, e.clientY);
    if (!pt) return;
    const moving = items.find((it) => it.uid === dragState.uid);
    if (!moving) return;
    const d = getDims(moving);
    const rawX = pt.fx - dragState.offX;
    const rawY = pt.fy - dragState.offY;
    const nx = Number(Math.min(Math.max(0, Math.round(rawX * 4) / 4), Math.max(0, container.L - d.l)).toFixed(2));
    const ny = Number(Math.min(Math.max(0, Math.round(rawY * 4) / 4), Math.max(0, container.W - d.w)).toFixed(2));
    const nz = findSupportZ(nx, ny, d, items, moving.uid, container.H);
    if (nz !== null) {
      setItems((prev) => prev.map((it) => (it.uid === moving.uid ? { ...it, x: nx, y: ny, z: nz } : it)));
    }
  };

  const handleTopPointerUp = () => {
    if (dragState) {
      setDragState(null);
      setItems((prev) => settleGravity(prev, container));
    }
  };

  // Conversión inversa de coordenadas de pantalla -> (x, y) en pies dentro de la Vista 3D Isométrica
  const get3DFloorCoords = (clientX, clientY, zPlane = 0) => {
    const svg = isoSvgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const W_SVG = 880;
    const H_SVG = 500;
    const scale = containerSize === '40' ? 14.0 : (containerSize === '20' ? 23.0 : 30.5);
    const cosA = 0.86;
    const sinA = 0.42;
    const projLocal = (x, y, z) => [
      (x - y * 1.15) * cosA * scale,
      (x * 0.55 + y * 0.72) * sinA * scale - z * scale * 0.92
    ];
    const corners = [
      projLocal(0, 0, 0),
      projLocal(container.L, 0, 0),
      projLocal(0, container.W, 0),
      projLocal(container.L, container.W, 0),
      projLocal(0, 0, container.H),
      projLocal(container.L, container.W, container.H)
    ];
    const minX = Math.min(...corners.map((c) => c[0]));
    const maxX = Math.max(...corners.map((c) => c[0]));
    const minY = Math.min(...corners.map((c) => c[1]));
    const maxY = Math.max(...corners.map((c) => c[1]));
    const ox = (W_SVG - (maxX - minX)) / 2 - minX + 10;
    const oy = (H_SVG - (maxY - minY)) / 2 - minY - 8;

    const sx = ((clientX - rect.left) / rect.width) * W_SVG;
    const sy = ((clientY - rect.top) / rect.height) * H_SVG;
    const dx = (sx - ox) / (cosA * scale);
    const dy = (sy - oy + zPlane * scale * 0.92) / (sinA * scale);
    const det = 1.3525; // 1 * 0.72 - (-1.15) * 0.55
    const fx = (0.72 * dx + 1.15 * dy) / det;
    const fy = (-0.55 * dx + 1.0 * dy) / det;
    return { fx, fy };
  };

  const handle3DPointerDown = (e, item) => {
    e.stopPropagation();
    setSelectedUid(item.uid);
    const pt = get3DFloorCoords(e.clientX, e.clientY, item.z || 0);
    if (!pt) return;
    setDrag3DState({ uid: item.uid, offX: pt.fx - item.x, offY: pt.fy - item.y, zPlane: item.z || 0 });
  };

  const handle3DPointerMove = (e) => {
    if (!drag3DState) return;
    const pt = get3DFloorCoords(e.clientX, e.clientY, drag3DState.zPlane);
    if (!pt) return;
    const moving = items.find((it) => it.uid === drag3DState.uid);
    if (!moving) return;
    const d = getDims(moving);
    const rawX = pt.fx - drag3DState.offX;
    const rawY = pt.fy - drag3DState.offY;
    const nx = Number(Math.min(Math.max(0, Math.round(rawX * 4) / 4), Math.max(0, container.L - d.l)).toFixed(2));
    const ny = Number(Math.min(Math.max(0, Math.round(rawY * 4) / 4), Math.max(0, container.W - d.w)).toFixed(2));
    const nz = findSupportZ(nx, ny, d, items, moving.uid, container.H);
    if (nz !== null) {
      setItems((prev) => prev.map((it) => (it.uid === moving.uid ? { ...it, x: nx, y: ny, z: nz } : it)));
    }
  };

  const handle3DPointerUp = () => {
    if (drag3DState) {
      setDrag3DState(null);
      setItems((prev) => settleGravity(prev, container));
    }
  };

  // Métricas en vivo
  const stats = useMemo(() => {
    let usedVolFt3 = 0;
    let maxUsedLength = 0;
    for (const it of items) {
      const d = getDims(it);
      usedVolFt3 += d.l * d.w * d.h;
      if (it.x + d.l > maxUsedLength) maxUsedLength = it.x + d.l;
    }
    const totalVolFt3 = container.L * container.W * container.H;
    const pctVol = Math.min(100, (usedVolFt3 / totalVolFt3) * 100);
    const pctLen = Math.min(100, (maxUsedLength / container.L) * 100);
    return {
      usedVolFt3: Number(usedVolFt3.toFixed(1)),
      freeVolFt3: Number(Math.max(0, totalVolFt3 - usedVolFt3).toFixed(1)),
      usedVolM3: Number((usedVolFt3 * 0.0283168).toFixed(2)),
      freeVolM3: Number((Math.max(0, totalVolFt3 - usedVolFt3) * 0.0283168).toFixed(2)),
      pctVol: Number(pctVol.toFixed(1)),
      maxUsedLength: Number(maxUsedLength.toFixed(2)),
      pctLen: Number(pctLen.toFixed(1))
    };
  }, [items, container]);

  const filteredGroups = useMemo(
    () => (activeCategory === 'all' ? TOOLBAR_GROUPS : TOOLBAR_GROUPS.filter((g) => g.cat === activeCategory)),
    [activeCategory]
  );

  const popupGroupItems = useMemo(() => {
    if (!activeGroupPopup) return [];
    return activeGroupPopup.itemIds
      .map((id) => CATALOG_ITEMS.find((c) => c.id === id))
      .filter(Boolean);
  }, [activeGroupPopup]);

  // =========================================================================
  // RENDERIZADOR 3D ISOMÉTRICO (SVG)
  // =========================================================================
  const render3DView = () => {
    const W_SVG = 880;
    const H_SVG = 500;
    // Escala dinámica para que 10', 20' y 40' llenen bien el lienzo
    const scale = containerSize === '40' ? 14.0 : (containerSize === '20' ? 23.0 : 30.5);
    const cosA = 0.86;
    const sinA = 0.42;

    // Proyección isométrica: x va hacia abajo-derecha, y va hacia abajo-izquierda, z va hacia arriba
    const proj = (x, y, z) => {
      const isoX = (x - y * 1.15) * cosA * scale;
      const isoY = (x * 0.55 + y * 0.72) * sinA * scale - z * scale * 0.92;
      return [isoX, isoY];
    };

    // Calcular centro del contenedor para centrarlo en el SVG
    const corners = [
      proj(0, 0, 0),
      proj(container.L, 0, 0),
      proj(0, container.W, 0),
      proj(container.L, container.W, 0),
      proj(0, 0, container.H),
      proj(container.L, container.W, container.H)
    ];
    const minX = Math.min(...corners.map((c) => c[0]));
    const maxX = Math.max(...corners.map((c) => c[0]));
    const minY = Math.min(...corners.map((c) => c[1]));
    const maxY = Math.max(...corners.map((c) => c[1]));
    const ox = (W_SVG - (maxX - minX)) / 2 - minX + 10;
    const oy = (H_SVG - (maxY - minY)) / 2 - minY - 8;

    const p = (x, y, z) => {
      const [ix, iy] = proj(x, y, z);
      return `${(ix + ox).toFixed(1)},${(iy + oy).toFixed(1)}`;
    };

    // Ordenar artículos con Painter's algorithm (atrás -> adelante, abajo -> arriba)
    const sortedItems = [...items].sort((a, b) => {
      const da = getDims(a);
      const db = getDims(b);
      if (Math.abs(a.z - b.z) > 0.05) return a.z - b.z;
      return (a.x + a.y + (da.l + da.w) * 0.25) - (b.x + b.y + (db.l + db.w) * 0.25);
    });

    const floorPts = `${p(0, 0, 0)} ${p(container.L, 0, 0)} ${p(container.L, container.W, 0)} ${p(0, container.W, 0)}`;
    const backWallPts = `${p(0, 0, 0)} ${p(0, container.W, 0)} ${p(0, container.W, container.H)} ${p(0, 0, container.H)}`;
    const leftWallPts = `${p(0, 0, 0)} ${p(container.L, 0, 0)} ${p(container.L, 0, container.H)} ${p(0, 0, container.H)}`;

    // Líneas de cuadrícula en el piso cada 2 pies
    const gridLines = [];
    for (let gx = 2; gx < container.L; gx += 2) {
      gridLines.push({ a: p(gx, 0, 0), b: p(gx, container.W, 0) });
    }
    for (let gy = 2; gy < container.W; gy += 2) {
      gridLines.push({ a: p(0, gy, 0), b: p(container.L, gy, 0) });
    }

    return (
      <div style={{ width: '100%' }}>
        <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.35rem', textAlign: 'center', fontWeight: 600 }}>
          ✋ Arrastra cualquier objeto con el mouse para moverlo o apilarlo · Toca un objeto para ver sus botones de <strong>↻ Girar Horizontal</strong> y <strong>↕ Parar Vertical</strong>.
        </div>
      <svg
        ref={isoSvgRef}
        viewBox={`0 0 ${W_SVG} ${H_SVG}`}
        style={{ width: '100%', height: '100%', maxHeight: '490px', display: 'block', userSelect: 'none', touchAction: 'none' }}
        onPointerMove={handle3DPointerMove}
        onPointerUp={handle3DPointerUp}
        onPointerLeave={handle3DPointerUp}
        onClick={() => setSelectedUid(null)}
      >
        <defs>
          <linearGradient id="contFloor" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="contWallBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.34" />
          </linearGradient>
          <linearGradient id="contWallSide" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.08" />
          </linearGradient>
        </defs>

        {/* Etiqueta de tamaño del contenedor visible dentro del canvas 3D */}
        <g transform="translate(18, 16)" style={{ pointerEvents: 'none' }}>
          <rect x="0" y="0" width="248" height="44" rx="10" fill="#022054" fillOpacity="0.94" stroke="#60a5fa" strokeWidth="1.2" />
          <text x="14" y="19" fontSize="13.5" fontWeight="900" fill="#ffffff" letterSpacing="0.3">
            CONTENEDOR {container.label.toUpperCase()}
          </text>
          <text x="14" y="35" fontSize="10.5" fontWeight="700" fill="#bfdbfe">
            {fmtContSubtitle(container)}
          </text>
        </g>

        {/* Paredes traseras y piso del contenedor */}
        <polygon points={backWallPts} fill="url(#contWallBack)" stroke="#1e3a8a" strokeWidth="1.4" />
        <polygon points={leftWallPts} fill="url(#contWallSide)" stroke="#1e3a8a" strokeWidth="1.4" />
        <polygon points={floorPts} fill="url(#contFloor)" stroke="#1e293b" strokeWidth="1.8" />

        {/* Cuadrícula en pies */}
        {gridLines.map((ln, idx) => (
          <line
            key={idx}
            x1={ln.a.split(',')[0]}
            y1={ln.a.split(',')[1]}
            x2={ln.b.split(',')[0]}
            y2={ln.b.split(',')[1]}
            stroke="#94a3b8"
            strokeOpacity="0.45"
            strokeWidth="0.8"
            strokeDasharray="3 3"
          />
        ))}

        {/* EJE ALTO (vertical a la izquierda del frente) */}
        {(() => {
          const [x1, y1] = proj(0, container.W, 0);
          const [x2, y2] = proj(0, container.W, container.H);
          const ax = x1 + ox - 26;
          const ay1 = y1 + oy;
          const ay2 = y2 + oy;
          const midY = (ay1 + ay2) / 2;
          return (
            <g style={{ pointerEvents: 'none' }}>
              <line x1={x1 + ox - 6} y1={ay1} x2={ax - 4} y2={ay1} stroke="#d97706" strokeWidth="1" strokeDasharray="2 2" />
              <line x1={x2 + ox - 6} y1={ay2} x2={ax - 4} y2={ay2} stroke="#d97706" strokeWidth="1" strokeDasharray="2 2" />
              <line x1={ax} y1={ay1} x2={ax} y2={ay2} stroke="#d97706" strokeWidth="2" />
              <circle cx={ax} cy={ay1} r="3" fill="#d97706" />
              <circle cx={ax} cy={ay2} r="3" fill="#d97706" />
              <g transform={`translate(${ax - 12}, ${midY}) rotate(-90)`}>
                <rect x="-54" y="-10" width="108" height="20" rx="5" fill="#fffbeb" stroke="#d97706" strokeWidth="1.2" />
                <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="900" fill="#b45309">
                  ALTO: {fmtLen(container.H)}
                </text>
              </g>
            </g>
          );
        })()}

        {/* EJE LARGO (borde inferior frontal) */}
        {(() => {
          const [x1, y1] = proj(0, container.W, 0);
          const [x2, y2] = proj(container.L, container.W, 0);
          const lx1 = x1 + ox - 10;
          const ly1 = y1 + oy + 22;
          const lx2 = x2 + ox - 10;
          const ly2 = y2 + oy + 22;
          const midX = (lx1 + lx2) / 2;
          const midY = (ly1 + ly2) / 2;
          const angle = (Math.atan2(ly2 - ly1, lx2 - lx1) * 180) / Math.PI;
          return (
            <g style={{ pointerEvents: 'none' }}>
              <line x1={x1 + ox} y1={y1 + oy + 4} x2={lx1} y2={ly1 + 4} stroke="#1d4ed8" strokeWidth="1" strokeDasharray="2 2" />
              <line x1={x2 + ox} y1={y2 + oy + 4} x2={lx2} y2={ly2 + 4} stroke="#1d4ed8" strokeWidth="1" strokeDasharray="2 2" />
              <line x1={lx1} y1={ly1} x2={lx2} y2={ly2} stroke="#1d4ed8" strokeWidth="2" />
              <circle cx={lx1} cy={ly1} r="3" fill="#1d4ed8" />
              <circle cx={lx2} cy={ly2} r="3" fill="#1d4ed8" />
              <g transform={`translate(${midX}, ${midY + 14}) rotate(${angle.toFixed(1)})`}>
                <rect x="-62" y="-10" width="124" height="20" rx="5" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.2" />
                <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1e3a8a">
                  LARGO: {fmtLen(container.L)}
                </text>
              </g>
            </g>
          );
        })()}

        {/* EJE ANCHO (borde inferior derecho - lado puertas) */}
        {(() => {
          const [x1, y1] = proj(container.L, container.W, 0);
          const [x2, y2] = proj(container.L, 0, 0);
          const wx1 = x1 + ox + 16;
          const wy1 = y1 + oy + 14;
          const wx2 = x2 + ox + 16;
          const wy2 = y2 + oy + 14;
          const midX = (wx1 + wx2) / 2;
          const midY = (wy1 + wy2) / 2;
          const angle = (Math.atan2(wy2 - wy1, wx2 - wx1) * 180) / Math.PI;
          return (
            <g style={{ pointerEvents: 'none' }}>
              <line x1={x1 + ox + 4} y1={y1 + oy + 4} x2={wx1 + 4} y2={wy1 + 4} stroke="#0f766e" strokeWidth="1" strokeDasharray="2 2" />
              <line x1={x2 + ox + 4} y1={y2 + oy + 4} x2={wx2 + 4} y2={wy2 + 4} stroke="#0f766e" strokeWidth="1" strokeDasharray="2 2" />
              <line x1={wx1} y1={wy1} x2={wx2} y2={wy2} stroke="#0f766e" strokeWidth="2" />
              <circle cx={wx1} cy={wy1} r="3" fill="#0f766e" />
              <circle cx={wx2} cy={wy2} r="3" fill="#0f766e" />
              <g transform={`translate(${midX + 18}, ${midY + 12}) rotate(${angle.toFixed(1)})`}>
                <rect x="-58" y="-10" width="116" height="20" rx="5" fill="#f0fdfa" stroke="#0f766e" strokeWidth="1.2" />
                <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0f766e">
                  ANCHO: {fmtLen(container.W)}
                </text>
              </g>
            </g>
          );
        })()}

        {/* Etiquetas discretas FONDO y PUERTAS */}
        <text
          x={Number(p(0, container.W / 2, container.H + 0.65).split(',')[0])}
          y={Number(p(0, container.W / 2, container.H + 0.65).split(',')[1])}
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          fill="#475569"
        >
          FONDO
        </text>
        <text
          x={Number(p(container.L, container.W / 2, container.H + 0.65).split(',')[0])}
          y={Number(p(container.L, container.W / 2, container.H + 0.65).split(',')[1])}
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          fill="#0f766e"
        >
          🚪 PUERTAS
        </text>

        {/* Objetos 3D apilados con detalles realistas */}
        {sortedItems.map((it) => {
          const d = getDims(it);
          const isSel = it.uid === selectedUid;
          const topFace = `${p(it.x, it.y, it.z + d.h)} ${p(it.x + d.l, it.y, it.z + d.h)} ${p(it.x + d.l, it.y + d.w, it.z + d.h)} ${p(it.x, it.y + d.w, it.z + d.h)}`;
          const rightFace = `${p(it.x + d.l, it.y, it.z)} ${p(it.x + d.l, it.y + d.w, it.z)} ${p(it.x + d.l, it.y + d.w, it.z + d.h)} ${p(it.x + d.l, it.y, it.z + d.h)}`;
          const frontFace = `${p(it.x, it.y + d.w, it.z)} ${p(it.x + d.l, it.y + d.w, it.z)} ${p(it.x + d.l, it.y + d.w, it.z + d.h)} ${p(it.x, it.y + d.w, it.z + d.h)}`;

          // Helpers UV en perspectiva isométrica para dibujar detalles realistas en cada cara
          const fPt = (u, v) => p(it.x + u * d.l, it.y + d.w, it.z + v * d.h);
          const rPt = (u, v) => p(it.x + d.l, it.y + (1 - u) * d.w, it.z + v * d.h);
          const tPt = (u, v) => p(it.x + u * d.l, it.y + v * d.w, it.z + d.h);

          const fQuad = (u1, v1, u2, v2) => `${fPt(u1, v1)} ${fPt(u2, v1)} ${fPt(u2, v2)} ${fPt(u1, v2)}`;
          const rQuad = (u1, v1, u2, v2) => `${rPt(u1, v1)} ${rPt(u2, v1)} ${rPt(u2, v2)} ${rPt(u1, v2)}`;
          const tQuad = (u1, v1, u2, v2) => `${tPt(u1, v1)} ${tPt(u2, v1)} ${tPt(u2, v2)} ${tPt(u1, v2)}`;

          const fCircle = (cu, cv, ru, rv, segs = 14) => {
            const pts = [];
            for (let i = 0; i < segs; i++) {
              const a = (i / segs) * Math.PI * 2;
              pts.push(fPt(cu + Math.cos(a) * ru, cv + Math.sin(a) * rv));
            }
            return pts.join(' ');
          };
          const tCircle = (cu, cv, ru, rv, segs = 12) => {
            const pts = [];
            for (let i = 0; i < segs; i++) {
              const a = (i / segs) * Math.PI * 2;
              pts.push(tPt(cu + Math.cos(a) * ru, cv + Math.sin(a) * rv));
            }
            return pts.join(' ');
          };

          const isRefriSencillo = it.id === 'refri_sencillo' || it.id === 'refri_mini';
          const isRefriDoble = it.id === 'refri_doble';
          const isCocina = it.id === 'cocina_30' || it.id === 'cocina_36';
          const isLavadora = it.id === 'lavadora';
          const isSecadora = it.id === 'secadora';
          const isTv = it.id === 'tv_43' || it.id === 'tv_55' || it.id === 'tv_75' || it.id === 'tv_85';
          const isCaja = it.id.startsWith('caja_');
          const isCama = it.id.startsWith('cama_');
          const isSofa = it.id === 'sofa_3' || it.id === 'sofa_2' || it.id === 'sillon';
          const isRealistic = isRefriSencillo || isRefriDoble || isCocina || isLavadora || isSecadora || isTv || isSofa || isCama;

          // Helper para dibujar sub-bloques 3D en coordenadas locales normalizadas (0..1) dentro del objeto
          const drawSubBox = (u1, v1, w1, u2, v2, w2, cFront, cRight, cTop, strokeC = '#0f172a', sw = 0.7) => {
            const x1 = it.x + u1 * d.l;
            const x2 = it.x + u2 * d.l;
            const y1 = it.y + v1 * d.w;
            const y2 = it.y + v2 * d.w;
            const z1 = it.z + w1 * d.h;
            const z2 = it.z + w2 * d.h;
            const sf = `${p(x1, y2, z1)} ${p(x2, y2, z1)} ${p(x2, y2, z2)} ${p(x1, y2, z2)}`;
            const sr = `${p(x2, y1, z1)} ${p(x2, y2, z1)} ${p(x2, y2, z2)} ${p(x2, y1, z2)}`;
            const st = `${p(x1, y1, z2)} ${p(x2, y1, z2)} ${p(x2, y2, z2)} ${p(x1, y2, z2)}`;
            return (
              <g>
                <polygon points={sf} fill={cFront} stroke={strokeC} strokeWidth={sw} />
                <polygon points={sr} fill={cRight} stroke={strokeC} strokeWidth={sw} />
                <polygon points={st} fill={cTop} stroke={strokeC} strokeWidth={sw} />
              </g>
            );
          };

          // Colores realistas por tipo de objeto
          let frontFill = shadeHex(it.color, -18);
          let rightFill = shadeHex(it.color, -36);
          let topFill = shadeHex(it.color, 18);

          if (isRefriSencillo || isRefriDoble) {
            frontFill = '#cbd5e1';
            rightFill = '#94a3b8';
            topFill = '#e2e8f0';
          } else if (isCocina) {
            frontFill = '#e2e8f0';
            rightFill = '#94a3b8';
            topFill = '#1e293b';
          } else if (isLavadora || isSecadora) {
            frontFill = '#f8fafc';
            rightFill = '#cbd5e1';
            topFill = '#ffffff';
          } else if (isTv) {
            frontFill = '#d4a373';
            rightFill = '#b07d4f';
            topFill = '#e6c29f';
          } else if (isCama && !it.vertical) {
            topFill = '#f8fafc';
          }

          const [cx, cy] = proj(it.x + d.l / 2, it.y + d.w / 2, it.z + d.h);
          const tvLabel = it.id === 'tv_43' ? '43"' : it.id === 'tv_55' ? '55"' : it.id === 'tv_75' ? '75"' : '85"';
          // Para TVs, dibujar la pantalla en la cara más ancha (frente si l >= w, derecha si rotada)
          const tvOnFront = d.l >= d.w;
          const [tvCx, tvCy] = tvOnFront
            ? proj(it.x + d.l * 0.5, it.y + d.w, it.z + d.h * 0.54)
            : proj(it.x + d.l, it.y + d.w * 0.5, it.z + d.h * 0.54);

          return (
            <g
              key={it.uid}
              onPointerDown={(e) => handle3DPointerDown(e, it)}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedUid(it.uid);
              }}
              style={{ cursor: drag3DState?.uid === it.uid ? 'grabbing' : 'grab' }}
            >
              {/* Caras base 3D (para sofás y camas horizontales se dibujan con geometría 3D propia) */}
              {!(isSofa && !it.vertical) && !(isCama && !it.vertical) && (
                <>
                  <polygon
                    points={frontFace}
                    fill={frontFill}
                    stroke={isSel ? '#facc15' : '#0f172a'}
                    strokeWidth={isSel ? 2.4 : 0.9}
                  />
                  <polygon
                    points={rightFace}
                    fill={rightFill}
                    stroke={isSel ? '#facc15' : '#0f172a'}
                    strokeWidth={isSel ? 2.4 : 0.9}
                  />
                  <polygon
                    points={topFace}
                    fill={topFill}
                    stroke={isSel ? '#facc15' : '#0f172a'}
                    strokeWidth={isSel ? 2.4 : 0.9}
                  />
                </>
              )}

              {/* 1. REFRIGERADOR SENCILLO / MINI (acero inoxidable + 2 puertas + manijas) */}
              {isRefriSencillo && (
                <g style={{ pointerEvents: 'none' }}>
                  {/* Línea divisoria freezer / refrigerador */}
                  <polyline points={`${fPt(0.02, 0.68)} ${fPt(0.98, 0.68)}`} stroke="#475569" strokeWidth="1.5" />
                  {/* Manija freezer superior */}
                  <polygon points={fQuad(0.10, 0.72, 0.16, 0.93)} fill="#475569" stroke="#1e293b" strokeWidth="0.5" />
                  {/* Manija puerta inferior */}
                  <polygon points={fQuad(0.10, 0.36, 0.16, 0.64)} fill="#475569" stroke="#1e293b" strokeWidth="0.5" />
                  {/* Brillo vertical metálico */}
                  <polygon points={fQuad(0.62, 0.04, 0.76, 0.96)} fill="#ffffff" fillOpacity="0.28" />
                  {/* Placa de marca */}
                  <polygon points={fQuad(0.42, 0.86, 0.62, 0.90)} fill="#334155" />
                </g>
              )}

              {/* 2. REFRIGERADOR DOBLE PUERTA (French Door + dispensador de agua/hielo) */}
              {isRefriDoble && (
                <g style={{ pointerEvents: 'none' }}>
                  {/* División gaveta congelador inferior */}
                  <polyline points={`${fPt(0.02, 0.28)} ${fPt(0.98, 0.28)}`} stroke="#334155" strokeWidth="1.6" />
                  {/* División vertical doble puerta */}
                  <polyline points={`${fPt(0.50, 0.28)} ${fPt(0.50, 0.99)}`} stroke="#334155" strokeWidth="1.6" />
                  {/* Manijas gemelas verticales */}
                  <polygon points={fQuad(0.41, 0.36, 0.46, 0.82)} fill="#475569" stroke="#1e293b" strokeWidth="0.5" />
                  <polygon points={fQuad(0.54, 0.36, 0.59, 0.82)} fill="#475569" stroke="#1e293b" strokeWidth="0.5" />
                  {/* Manija horizontal gaveta inferior */}
                  <polygon points={fQuad(0.16, 0.20, 0.84, 0.24)} fill="#475569" stroke="#1e293b" strokeWidth="0.5" />
                  {/* Dispensador de agua y hielo en puerta izquierda */}
                  <polygon points={fQuad(0.12, 0.46, 0.34, 0.74)} fill="#1e293b" stroke="#0f172a" strokeWidth="0.8" />
                  <polygon points={fQuad(0.16, 0.50, 0.30, 0.66)} fill="#334155" />
                  <polygon points={fQuad(0.20, 0.68, 0.26, 0.72)} fill="#38bdf8" />
                  {/* Brillo metálico */}
                  <polygon points={fQuad(0.72, 0.30, 0.86, 0.96)} fill="#ffffff" fillOpacity="0.25" />
                </g>
              )}

              {/* 3. COCINA / ESTUFA (4 quemadores arriba + perillas + ventana de horno) */}
              {isCocina && (
                <g style={{ pointerEvents: 'none' }}>
                  {/* 4 Quemadores en la superficie superior */}
                  <polygon points={tCircle(0.28, 0.30, 0.14, 0.14)} fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                  <polygon points={tCircle(0.72, 0.30, 0.16, 0.16)} fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                  <polygon points={tCircle(0.28, 0.72, 0.16, 0.16)} fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                  <polygon points={tCircle(0.72, 0.72, 0.13, 0.13)} fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                  {/* Centros de quemadores */}
                  <polygon points={tCircle(0.28, 0.30, 0.05, 0.05)} fill="#f97316" />
                  <polygon points={tCircle(0.72, 0.30, 0.05, 0.05)} fill="#f97316" />
                  <polygon points={tCircle(0.28, 0.72, 0.05, 0.05)} fill="#f97316" />
                  <polygon points={tCircle(0.72, 0.72, 0.05, 0.05)} fill="#f97316" />
                  {/* Panel de perillas frontal */}
                  <polygon points={fQuad(0.03, 0.84, 0.97, 0.97)} fill="#334155" />
                  {[0.18, 0.38, 0.62, 0.82].map((ku) => (
                    <polygon key={ku} points={fCircle(ku, 0.90, 0.045, 0.045, 8)} fill="#e2e8f0" stroke="#0f172a" strokeWidth="0.6" />
                  ))}
                  {/* Manija del horno */}
                  <polygon points={fQuad(0.14, 0.72, 0.86, 0.77)} fill="#475569" stroke="#0f172a" strokeWidth="0.6" />
                  {/* Ventana de vidrio oscuro del horno */}
                  <polygon points={fQuad(0.14, 0.24, 0.86, 0.67)} fill="#0f172a" stroke="#475569" strokeWidth="1" />
                  <polygon points={fQuad(0.20, 0.30, 0.42, 0.62)} fill="#38bdf8" fillOpacity="0.16" />
                  {/* Gaveta inferior */}
                  <polyline points={`${fPt(0.06, 0.16)} ${fPt(0.94, 0.16)}`} stroke="#64748b" strokeWidth="1" />
                </g>
              )}

              {/* 4. LAVADORA (tablero superior + tambor circular frontal con vidrio azul) */}
              {isLavadora && (
                <g style={{ pointerEvents: 'none' }}>
                  {/* Consola superior */}
                  <polygon points={fQuad(0.02, 0.80, 0.98, 0.98)} fill="#e2e8f0" stroke="#64748b" strokeWidth="0.7" />
                  {/* Cajón de detergente */}
                  <polygon points={fQuad(0.08, 0.84, 0.34, 0.94)} fill="#ffffff" stroke="#94a3b8" strokeWidth="0.7" />
                  {/* Perilla central */}
                  <polygon points={fCircle(0.55, 0.89, 0.07, 0.065, 10)} fill="#334155" stroke="#0f172a" strokeWidth="0.6" />
                  {/* Pantalla LED */}
                  <polygon points={fQuad(0.70, 0.85, 0.90, 0.93)} fill="#0f172a" />
                  <polygon points={fQuad(0.73, 0.88, 0.84, 0.91)} fill="#38bdf8" />
                  {/* Puerta circular de tambor */}
                  <polygon points={fCircle(0.50, 0.44, 0.33, 0.30, 16)} fill="#94a3b8" stroke="#334155" strokeWidth="1.1" />
                  <polygon points={fCircle(0.50, 0.44, 0.25, 0.22, 14)} fill="#0c4a6e" stroke="#1e293b" strokeWidth="0.8" />
                  <polygon points={fCircle(0.46, 0.48, 0.12, 0.10, 10)} fill="#38bdf8" fillOpacity="0.35" />
                </g>
              )}

              {/* 5. SECADORA (tablero superior + puerta grande redonda oscura con manija) */}
              {isSecadora && (
                <g style={{ pointerEvents: 'none' }}>
                  {/* Consola superior */}
                  <polygon points={fQuad(0.02, 0.80, 0.98, 0.98)} fill="#dbeafe" stroke="#64748b" strokeWidth="0.7" />
                  {/* Perilla */}
                  <polygon points={fCircle(0.48, 0.89, 0.075, 0.065, 10)} fill="#1e293b" stroke="#0f172a" strokeWidth="0.6" />
                  {/* Indicador naranja */}
                  <polygon points={fQuad(0.68, 0.86, 0.88, 0.93)} fill="#1e293b" />
                  <polygon points={fQuad(0.71, 0.88, 0.80, 0.91)} fill="#fb923c" />
                  {/* Puerta circular de secadora */}
                  <polygon points={fCircle(0.50, 0.44, 0.35, 0.31, 16)} fill="#64748b" stroke="#1e293b" strokeWidth="1.1" />
                  <polygon points={fCircle(0.50, 0.44, 0.26, 0.23, 14)} fill="#1e293b" stroke="#0f172a" strokeWidth="0.8" />
                  <polygon points={fCircle(0.52, 0.46, 0.14, 0.12, 10)} fill="#fed7aa" fillOpacity="0.28" />
                  {/* Manija lateral de puerta */}
                  <polygon points={fQuad(0.76, 0.36, 0.83, 0.52)} fill="#cbd5e1" stroke="#334155" strokeWidth="0.6" />
                </g>
              )}

              {/* 6. CAJA DE TELEVISOR (caja de cartón + ilustración de TV + tamaño en pulgadas) */}
              {isTv && (
                <g style={{ pointerEvents: 'none' }}>
                  {/* Cinta de empaque superior */}
                  <polygon points={tQuad(0.02, 0.40, 0.98, 0.60)} fill="#fef3c7" fillOpacity="0.7" />
                  {tvOnFront ? (
                    <>
                      {/* Marco del televisor impreso en la caja */}
                      <polygon points={fQuad(0.11, 0.26, 0.89, 0.86)} fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
                      {/* Pantalla colorida */}
                      <polygon points={fQuad(0.15, 0.31, 0.85, 0.81)} fill="#1d4ed8" />
                      <polygon points={fQuad(0.15, 0.31, 0.54, 0.81)} fill="#38bdf8" fillOpacity="0.45" />
                      {/* Base / patas del TV */}
                      <polygon points={fQuad(0.45, 0.17, 0.55, 0.26)} fill="#0f172a" />
                      <polygon points={fQuad(0.30, 0.13, 0.70, 0.18)} fill="#0f172a" />
                    </>
                  ) : (
                    <>
                      <polygon points={rQuad(0.11, 0.26, 0.89, 0.86)} fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
                      <polygon points={rQuad(0.15, 0.31, 0.85, 0.81)} fill="#1d4ed8" />
                      <polygon points={rQuad(0.15, 0.31, 0.54, 0.81)} fill="#38bdf8" fillOpacity="0.45" />
                      <polygon points={rQuad(0.45, 0.17, 0.55, 0.26)} fill="#0f172a" />
                      <polygon points={rQuad(0.30, 0.13, 0.70, 0.18)} fill="#0f172a" />
                    </>
                  )}
                  <text
                    x={tvCx + ox}
                    y={tvCy + oy + 3}
                    textAnchor="middle"
                    fontSize={containerSize === '40' ? '8' : '10'}
                    fontWeight="900"
                    fill="#ffffff"
                  >
                    TV {tvLabel}
                  </text>
                </g>
              )}

              {/* Detalle sutil en cajas de cartón (cinta adhesiva + etiqueta) */}
              {isCaja && (
                <g style={{ pointerEvents: 'none' }}>
                  <polygon points={tQuad(0.02, 0.42, 0.98, 0.58)} fill="#fef3c7" fillOpacity="0.72" />
                  <polygon points={fQuad(0.64, 0.58, 0.90, 0.84)} fill="#ffffff" fillOpacity="0.82" />
                </g>
              )}

              {/* 7. SOFÁS Y SILLONES 3D REALISTAS (respaldo, brazos, cojines de asiento y base de madera) */}
              {isSofa && !it.vertical && (() => {
                const cMain = it.id === 'sofa_3' ? '#0f766e' : (it.id === 'sofa_2' ? '#1d4ed8' : '#7c3aed');
                const cFront = shadeHex(cMain, -10);
                const cRight = shadeHex(cMain, -28);
                const cTop = shadeHex(cMain, 18);
                const cCushTop = shadeHex(cMain, 30);
                const cCushFront = shadeHex(cMain, 4);
                const selStroke = isSel ? '#facc15' : '#0f172a';
                const selSw = isSel ? 1.8 : 0.7;
                const seats = it.id === 'sofa_3' ? 3 : (it.id === 'sofa_2' ? 2 : 1);
                const alongX = d.l >= d.w;
                if (alongX) {
                  // Sofá orientado a lo largo de X (respaldo atrás en y=0..0.30, brazos en x=0..0.13 y x=0.87..1)
                  const seatW = (0.87 - 0.13) / seats;
                  return (
                    <g>
                      {/* Base de madera */}
                      {drawSubBox(0.02, 0.04, 0.0, 0.98, 0.96, 0.18, '#78350f', '#451a03', '#92400e', selStroke, selSw)}
                      {/* Respaldo */}
                      {drawSubBox(0.0, 0.0, 0.18, 1.0, 0.30, 1.0, cFront, cRight, cTop, selStroke, selSw)}
                      {/* Brazo izquierdo */}
                      {drawSubBox(0.0, 0.28, 0.18, 0.13, 0.98, 0.68, cFront, cRight, cTop, selStroke, selSw)}
                      {/* Cojines de asiento */}
                      {Array.from({ length: seats }).map((_, idx) => {
                        const sx1 = 0.13 + idx * seatW;
                        const sx2 = sx1 + seatW;
                        return (
                          <React.Fragment key={idx}>
                            {drawSubBox(sx1 + 0.006, 0.29, 0.18, sx2 - 0.006, 0.98, 0.48, cCushFront, cRight, cCushTop, selStroke, 0.7)}
                          </React.Fragment>
                        );
                      })}
                      {/* Brazo derecho */}
                      {drawSubBox(0.87, 0.28, 0.18, 1.0, 0.98, 0.68, cFront, cRight, cTop, selStroke, selSw)}
                    </g>
                  );
                }
                // Sofá rotado 90° (a lo largo de Y: respaldo en x=0..0.30, brazos en y=0..0.13 y y=0.87..1)
                const seatW = (0.87 - 0.13) / seats;
                return (
                  <g>
                    {drawSubBox(0.04, 0.02, 0.0, 0.96, 0.98, 0.18, '#78350f', '#451a03', '#92400e', selStroke, selSw)}
                    {drawSubBox(0.0, 0.0, 0.18, 0.30, 1.0, 1.0, cFront, cRight, cTop, selStroke, selSw)}
                    {drawSubBox(0.28, 0.0, 0.18, 0.98, 0.13, 0.68, cFront, cRight, cTop, selStroke, selSw)}
                    {Array.from({ length: seats }).map((_, idx) => {
                      const sy1 = 0.13 + idx * seatW;
                      const sy2 = sy1 + seatW;
                      return (
                        <React.Fragment key={idx}>
                          {drawSubBox(0.29, sy1 + 0.006, 0.18, 0.98, sy2 - 0.006, 0.48, cCushFront, cRight, cCushTop, selStroke, 0.7)}
                        </React.Fragment>
                      );
                    })}
                    {drawSubBox(0.28, 0.87, 0.18, 0.98, 1.0, 0.68, cFront, cRight, cTop, selStroke, selSw)}
                  </g>
                );
              })()}

              {/* Sofá parado verticalmente (se ven los cojines apilados y el respaldo al costado) */}
              {isSofa && it.vertical && (
                <g style={{ pointerEvents: 'none' }}>
                  <polygon points={fQuad(0.04, 0.08, 0.32, 0.92)} fill={shadeHex(it.color, -32)} stroke="#0f172a" strokeWidth="0.7" />
                  <polygon points={fQuad(0.34, 0.08, 0.94, 0.34)} fill={shadeHex(it.color, 22)} stroke="#0f172a" strokeWidth="0.7" />
                  <polygon points={fQuad(0.34, 0.36, 0.94, 0.64)} fill={shadeHex(it.color, 22)} stroke="#0f172a" strokeWidth="0.7" />
                  <polygon points={fQuad(0.34, 0.66, 0.94, 0.92)} fill={shadeHex(it.color, 22)} stroke="#0f172a" strokeWidth="0.7" />
                </g>
              )}

              {/* 8. CAMAS 3D REALISTAS (base de madera, cabecera, colchón blanco, cubrecama y almohadas) */}
              {isCama && !it.vertical && (() => {
                const cQuilt = it.id === 'cama_king' ? '#3730a3' : (it.id === 'cama_queen' ? '#4f46e5' : (it.id === 'cama_full' ? '#0284c7' : '#0ea5e9'));
                const cQFront = shadeHex(cQuilt, -12);
                const cQRight = shadeHex(cQuilt, -28);
                const cQTop = shadeHex(cQuilt, 16);
                const selStroke = isSel ? '#facc15' : '#0f172a';
                const selSw = isSel ? 1.8 : 0.7;
                const twoPillows = it.id !== 'cama_twin';
                const alongX = d.l >= d.w;
                if (alongX) {
                  return (
                    <g>
                      {/* Base de madera */}
                      {drawSubBox(0.0, 0.0, 0.0, 1.0, 1.0, 0.34, '#92400e', '#78350f', '#b45309', selStroke, selSw)}
                      {/* Cabecera */}
                      {drawSubBox(0.0, 0.0, 0.34, 0.09, 1.0, 1.0, '#78350f', '#451a03', '#92400e', selStroke, selSw)}
                      {/* Colchón blanco acolchado */}
                      {drawSubBox(0.09, 0.03, 0.34, 0.98, 0.97, 0.76, '#e2e8f0', '#cbd5e1', '#ffffff', selStroke, 0.7)}
                      {/* Cubrecama / Edredón en los 2/3 inferiores */}
                      {drawSubBox(0.34, 0.01, 0.50, 0.99, 0.99, 0.80, cQFront, cQRight, cQTop, selStroke, 0.7)}
                      {/* Sábana doblada blanca */}
                      {drawSubBox(0.28, 0.02, 0.74, 0.36, 0.98, 0.82, '#f1f5f9', '#cbd5e1', '#ffffff', '#94a3b8', 0.6)}
                      {/* Almohadas */}
                      {twoPillows ? (
                        <>
                          {drawSubBox(0.11, 0.08, 0.76, 0.26, 0.46, 0.93, '#e0f2fe', '#bae6fd', '#ffffff', '#64748b', 0.6)}
                          {drawSubBox(0.11, 0.54, 0.76, 0.26, 0.92, 0.93, '#e0f2fe', '#bae6fd', '#ffffff', '#64748b', 0.6)}
                        </>
                      ) : (
                        drawSubBox(0.11, 0.16, 0.76, 0.26, 0.84, 0.93, '#e0f2fe', '#bae6fd', '#ffffff', '#64748b', 0.6)
                      )}
                    </g>
                  );
                }
                // Cama rotada 90° (cabecera en y=0..0.09)
                return (
                  <g>
                    {drawSubBox(0.0, 0.0, 0.0, 1.0, 1.0, 0.34, '#92400e', '#78350f', '#b45309', selStroke, selSw)}
                    {drawSubBox(0.0, 0.0, 0.34, 1.0, 0.09, 1.0, '#78350f', '#451a03', '#92400e', selStroke, selSw)}
                    {drawSubBox(0.03, 0.09, 0.34, 0.97, 0.98, 0.76, '#e2e8f0', '#cbd5e1', '#ffffff', selStroke, 0.7)}
                    {drawSubBox(0.01, 0.34, 0.50, 0.99, 0.99, 0.80, cQFront, cQRight, cQTop, selStroke, 0.7)}
                    {drawSubBox(0.02, 0.28, 0.74, 0.98, 0.36, 0.82, '#f1f5f9', '#cbd5e1', '#ffffff', '#94a3b8', 0.6)}
                    {twoPillows ? (
                      <>
                        {drawSubBox(0.08, 0.11, 0.76, 0.46, 0.26, 0.93, '#e0f2fe', '#bae6fd', '#ffffff', '#64748b', 0.6)}
                        {drawSubBox(0.54, 0.11, 0.76, 0.92, 0.26, 0.93, '#e0f2fe', '#bae6fd', '#ffffff', '#64748b', 0.6)}
                      </>
                    ) : (
                      drawSubBox(0.16, 0.11, 0.76, 0.84, 0.26, 0.93, '#e0f2fe', '#bae6fd', '#ffffff', '#64748b', 0.6)
                    )}
                  </g>
                );
              })()}

              {/* Cama / Colchón parado verticalmente contra la pared (acolchado blanco con rombos) */}
              {isCama && it.vertical && (
                <g style={{ pointerEvents: 'none' }}>
                  <polygon points={fQuad(0.06, 0.04, 0.94, 0.96)} fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.9" />
                  <polyline points={`${fPt(0.12, 0.25)} ${fPt(0.88, 0.25)}`} stroke="#cbd5e1" strokeWidth="0.9" strokeDasharray="3 3" />
                  <polyline points={`${fPt(0.12, 0.50)} ${fPt(0.88, 0.50)}`} stroke="#cbd5e1" strokeWidth="0.9" strokeDasharray="3 3" />
                  <polyline points={`${fPt(0.12, 0.75)} ${fPt(0.88, 0.75)}`} stroke="#cbd5e1" strokeWidth="0.9" strokeDasharray="3 3" />
                  <polygon points={rQuad(0.0, 0.0, 0.42, 1.0)} fill="#78350f" />
                </g>
              )}

              {/* Icono superior solo para artículos que no tienen gráfico realista propio */}
              {!isRealistic && (
                <text
                  x={cx + ox}
                  y={cy + oy + 4}
                  textAnchor="middle"
                  fontSize={containerSize === '40' ? '11' : '14'}
                  style={{ pointerEvents: 'none' }}
                >
                  {it.icon}
                </text>
              )}
            </g>
          );
        })}

        {/* Marco frontal transparente del contenedor */}
        <polyline
          points={`${p(0, container.W, 0)} ${p(0, container.W, container.H)} ${p(container.L, container.W, container.H)} ${p(container.L, 0, container.H)}`}
          fill="none"
          stroke="#1e3a8a"
          strokeWidth="1.3"
          strokeDasharray="5 4"
          strokeOpacity="0.6"
          style={{ pointerEvents: 'none' }}
        />
        <line
          x1={p(container.L, container.W, 0).split(',')[0]}
          y1={p(container.L, container.W, 0).split(',')[1]}
          x2={p(container.L, container.W, container.H).split(',')[0]}
          y2={p(container.L, container.W, container.H).split(',')[1]}
          stroke="#1e3a8a"
          strokeWidth="1.3"
          strokeDasharray="5 4"
          strokeOpacity="0.6"
          style={{ pointerEvents: 'none' }}
        />
        <line
          x1={p(container.L, 0, 0).split(',')[0]}
          y1={p(container.L, 0, 0).split(',')[1]}
          x2={p(container.L, 0, container.H).split(',')[0]}
          y2={p(container.L, 0, container.H).split(',')[1]}
          stroke="#1e3a8a"
          strokeWidth="1.3"
          strokeDasharray="5 4"
          strokeOpacity="0.6"
          style={{ pointerEvents: 'none' }}
        />

        {/* Botones flotantes de giro (↻ horizontal, ↕ vertical) sobre el objeto seleccionado en 3D */}
        {selectedItem && (() => {
          const sd = getDims(selectedItem);
          const [bx, by] = proj(selectedItem.x + sd.l / 2, selectedItem.y + sd.w / 2, selectedItem.z + sd.h);
          const anchorX = Math.min(W_SVG - 62, Math.max(62, bx + ox));
          const anchorY = Math.max(24, by + oy - 24);
          return (
            <g transform={`translate(${anchorX}, ${anchorY})`}>
              {/* Cápsula de fondo */}
              <rect x="-54" y="-17" width="108" height="34" rx="17" fill="#0f172a" fillOpacity="0.88" stroke="#facc15" strokeWidth="1.5" />
              {/* Botón Girar 90° Horizontal */}
              <g
                transform="translate(-32, 0)"
                style={{ cursor: 'pointer' }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); handleRotateSelected(); }}
              >
                <title>Girar 90° (Horizontal)</title>
                <circle r="13" fill="#2563eb" stroke="#ffffff" strokeWidth="1.2" />
                <text y="5" textAnchor="middle" fontSize="14" fontWeight="900" fill="#ffffff">↻</text>
              </g>
              {/* Botón Girar Vertical / Horizontal */}
              <g
                transform="translate(0, 0)"
                style={{ cursor: 'pointer' }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); handleToggleVerticalSelected(); }}
              >
                <title>{selectedItem.vertical ? 'Acostar Horizontal' : 'Parar Vertical'}</title>
                <circle r="13" fill={selectedItem.vertical ? '#16a34a' : '#0891b2'} stroke="#ffffff" strokeWidth="1.2" />
                <text y="5" textAnchor="middle" fontSize="14" fontWeight="900" fill="#ffffff">↕</text>
              </g>
              {/* Botón Quitar */}
              <g
                transform="translate(32, 0)"
                style={{ cursor: 'pointer' }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); handleDeleteSelected(); }}
              >
                <title>Quitar objeto</title>
                <circle r="13" fill="#dc2626" stroke="#ffffff" strokeWidth="1.2" />
                <text y="4" textAnchor="middle" fontSize="12" fontWeight="900" fill="#ffffff">✕</text>
              </g>
            </g>
          );
        })()}
      </svg>
      </div>
    );
  };

  // =========================================================================
  // RENDERIZADOR VISTA PLANTA (2D ARRIBA CON DRAG & DROP + APILADO AUTOMÁTICO)
  // =========================================================================
  const renderTopView = () => {
    const vbW = 760;
    const vbH = 300;
    const padL = 40;
    const padT = 36;
    const innerW = vbW - padL - 24;
    const innerH = vbH - padT - 34;

    const sx = (ftX) => padL + (ftX / container.L) * innerW;
    const sy = (ftY) => padT + (ftY / container.W) * innerH;
    const sw = (ftL) => (ftL / container.L) * innerW;
    const sh = (ftW) => (ftW / container.W) * innerH;

    const sortedByZ = [...items].sort((a, b) => a.z - b.z);
    const stepX = containerSize === '40' ? 5 : 2;
    const ticksX = [];
    for (let t = 0; t <= container.L; t += stepX) ticksX.push(t);

    return (
      <div style={{ width: '100%' }}>
        <div style={{ fontSize: '0.76rem', color: '#64748b', marginBottom: '0.4rem', textAlign: 'center', fontWeight: 600 }}>
          ✋ Arrastra cualquier objeto para moverlo. Si lo colocas sobre otro resistente, <strong>se apila automáticamente encima</strong>.
        </div>
        <svg
          ref={topSvgRef}
          viewBox={`0 0 ${vbW} ${vbH}`}
          style={{ width: '100%', height: 'auto', maxHeight: '340px', display: 'block', touchAction: 'none', userSelect: 'none' }}
          onPointerMove={handleTopPointerMove}
          onPointerUp={handleTopPointerUp}
          onPointerLeave={handleTopPointerUp}
          onClick={() => setSelectedUid(null)}
        >
          {/* Contenedor base */}
          <text x={padL} y="15" fontSize="12" fontWeight="900" fill="#022054">
            CONTENEDOR {container.label.toUpperCase()} — {fmtContSubtitle(container)}
          </text>
          <rect x={padL} y={padT} width={innerW} height={innerH} rx="6" fill="#f1f5f9" stroke="#0f172a" strokeWidth="2.5" />

          {/* Regla superior en pies */}
          {ticksX.map((t) => (
            <g key={t}>
              <line x1={sx(t)} y1={padT} x2={sx(t)} y2={padT + innerH} stroke="#cbd5e1" strokeDasharray="3 3" />
              <text x={sx(t)} y={padT - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
                {unit === 'm' ? `${(t * M_PER_FT).toFixed(1)}m` : `${t}'`}
              </text>
            </g>
          ))}

          {/* Etiquetas Fondo y Puertas */}
          <text x={padL - 8} y={padT + innerH / 2} textAnchor="end" fontSize="10" fontWeight="800" fill="#1e3a8a">
            FONDO
          </text>
          <text x={padL + innerW + 6} y={padT + innerH / 2} textAnchor="start" fontSize="10" fontWeight="800" fill="#0f766e">
            🚪
          </text>

          {/* Artículos arrastrables */}
          {sortedByZ.map((it) => {
            const d = getDims(it);
            const isSel = it.uid === selectedUid;
            const rx = sx(it.x);
            const ry = sy(it.y);
            const rw = sw(d.l);
            const rh = sh(d.w);
            return (
              <g
                key={it.uid}
                onPointerDown={(e) => handleTopPointerDown(e, it)}
                style={{ cursor: 'grab' }}
              >
                <rect
                  x={rx + 1}
                  y={ry + 1}
                  width={Math.max(8, rw - 2)}
                  height={Math.max(8, rh - 2)}
                  rx="4"
                  fill={it.color}
                  fillOpacity={it.z > 0 ? 0.92 : 0.84}
                  stroke={isSel ? '#facc15' : '#0f172a'}
                  strokeWidth={isSel ? 3 : 1.2}
                />
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 + 4}
                  textAnchor="middle"
                  fontSize={rw < 26 ? '10' : '14'}
                  style={{ pointerEvents: 'none' }}
                >
                  {it.icon}
                </text>
                {it.z > 0.1 && (
                  <g style={{ pointerEvents: 'none' }}>
                    <rect x={rx + 3} y={ry + 3} width="26" height="12" rx="3" fill="#0f172a" fillOpacity="0.82" />
                    <text x={rx + 16} y={ry + 12} textAnchor="middle" fontSize="8" fontWeight="800" fill="#fde047">
                      ↑{unit === 'm' ? `${(it.z * M_PER_FT).toFixed(1)}m` : `${it.z.toFixed(1)}'`}
                    </text>
                  </g>
                )}
                {it.vertical && (
                  <text x={rx + rw - 6} y={ry + 12} textAnchor="end" fontSize="9" fontWeight="900" fill="#ffffff" style={{ pointerEvents: 'none' }}>
                    V
                  </text>
                )}
              </g>
            );
          })}

          {/* Botones flotantes de giro (↻ horizontal, ↕ vertical) sobre el objeto seleccionado en Planta */}
          {selectedItem && (() => {
            const sd = getDims(selectedItem);
            const anchorX = Math.min(vbW - 60, Math.max(60, sx(selectedItem.x + sd.l / 2)));
            const anchorY = Math.max(20, sy(selectedItem.y) - 18);
            return (
              <g transform={`translate(${anchorX}, ${anchorY})`}>
                <rect x="-46" y="-14" width="92" height="28" rx="14" fill="#0f172a" fillOpacity="0.9" stroke="#facc15" strokeWidth="1.4" />
                <g
                  transform="translate(-26, 0)"
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); handleRotateSelected(); }}
                >
                  <title>Girar 90° (Horizontal)</title>
                  <circle r="11" fill="#2563eb" stroke="#ffffff" strokeWidth="1" />
                  <text y="4" textAnchor="middle" fontSize="13" fontWeight="900" fill="#ffffff">↻</text>
                </g>
                <g
                  transform="translate(0, 0)"
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); handleToggleVerticalSelected(); }}
                >
                  <title>{selectedItem.vertical ? 'Acostar Horizontal' : 'Parar Vertical'}</title>
                  <circle r="11" fill={selectedItem.vertical ? '#16a34a' : '#0891b2'} stroke="#ffffff" strokeWidth="1" />
                  <text y="4" textAnchor="middle" fontSize="13" fontWeight="900" fill="#ffffff">↕</text>
                </g>
                <g
                  transform="translate(26, 0)"
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); handleDeleteSelected(); }}
                >
                  <title>Quitar objeto</title>
                  <circle r="11" fill="#dc2626" stroke="#ffffff" strokeWidth="1" />
                  <text y="4" textAnchor="middle" fontSize="11" fontWeight="900" fill="#ffffff">✕</text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  // =========================================================================
  // RENDERIZADOR VISTA LATERAL (PERFIL DE ALTURA Y APILAMIENTO)
  // =========================================================================
  const renderSideView = () => {
    const vbW = 760;
    const vbH = 290;
    const padL = 44;
    const padT = 30;
    const innerW = vbW - padL - 24;
    const innerH = vbH - padT - 36;

    const sx = (ftX) => padL + (ftX / container.L) * innerW;
    const sz = (ftZ) => padT + innerH - (ftZ / container.H) * innerH;
    const sw = (ftL) => (ftL / container.L) * innerW;
    const sh = (ftH) => (ftH / container.H) * innerH;

    const sortedByY = [...items].sort((a, b) => a.y - b.y);

    return (
      <div style={{ width: '100%' }}>
        <div style={{ fontSize: '0.76rem', color: '#64748b', marginBottom: '0.4rem', textAlign: 'center', fontWeight: 600 }}>
          📐 Vista de perfil: revisa cuánto espacio vertical queda hasta el techo ({fmtLen(container.H)}).
        </div>
        <svg viewBox={`0 0 ${vbW} ${vbH}`} style={{ width: '100%', height: 'auto', maxHeight: '320px', display: 'block', userSelect: 'none' }} onClick={() => setSelectedUid(null)}>
          <rect x={padL} y={padT} width={innerW} height={innerH} rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.5" />
          {[2, 4, 6].filter((h) => h <= container.H).map((h) => (
            <g key={h}>
              <line x1={padL} y1={sz(h)} x2={padL + innerW} y2={sz(h)} stroke="#cbd5e1" strokeDasharray="3 3" />
              <text x={padL - 8} y={sz(h) + 3} textAnchor="end" fontSize="10" fontWeight="700" fill="#475569">
                {unit === 'm' ? `${(h * M_PER_FT).toFixed(1)}m` : `${h}'`}
              </text>
            </g>
          ))}
          <text x={padL + innerW / 2} y={padT - 10} textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#022054">
            CONTENEDOR {container.label.toUpperCase()} · TECHO ({fmtLen(container.H)} altura interior)
          </text>
          {sortedByY.map((it) => {
            const d = getDims(it);
            const isSel = it.uid === selectedUid;
            const rx = sx(it.x);
            const ry = sz(it.z + d.h);
            const rw = sw(d.l);
            const rh = sh(d.h);
            return (
              <g key={it.uid} onClick={(e) => { e.stopPropagation(); setSelectedUid(it.uid); }} style={{ cursor: 'pointer' }}>
                <rect
                  x={rx + 1}
                  y={ry + 1}
                  width={Math.max(8, rw - 2)}
                  height={Math.max(8, rh - 2)}
                  rx="4"
                  fill={it.color}
                  fillOpacity="0.82"
                  stroke={isSel ? '#facc15' : '#0f172a'}
                  strokeWidth={isSel ? 3 : 1.1}
                />
                <text x={rx + rw / 2} y={ry + rh / 2 + 4} textAnchor="middle" fontSize={rw < 26 ? '10' : '13'} style={{ pointerEvents: 'none' }}>
                  {it.icon}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  const barColor = stats.pctVol > 92 ? '#ef4444' : (stats.pctVol > 75 ? '#f59e0b' : '#16a34a');

  return (
    <div style={{
      minHeight: '100vh',
      background: isLightMode ? '#f1f5f9' : '#0b1120',
      color: isLightMode ? '#0f172a' : '#f8fafc',
      fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* HEADER SUPERIOR */}
      <header style={{
        background: 'linear-gradient(135deg, #022054 0%, #0f3d7a 100%)',
        color: '#ffffff',
        padding: isMobile ? '0.65rem 0.85rem' : '0.75rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.65rem',
        boxShadow: '0 4px 16px rgba(2, 32, 84, 0.25)',
        position: 'sticky',
        top: 0,
        zIndex: 40
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={onBackToLanding}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#f59e0b',
              color: '#000000',
              border: 'none',
              borderRadius: '999px',
              padding: '0.42rem 0.85rem',
              fontWeight: 800,
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={15} /> Inicio
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: isMobile ? '0.96rem' : '1.12rem', fontWeight: 900 }}>
              <Container size={20} color="#60a5fa" /> Simulador de Llenado de Contenedor
            </div>
            {!isMobile && (
              <div style={{ fontSize: '0.74rem', color: '#bfdbfe' }}>
                Arma tu mudanza, apila cajas, gira o para sofás/camas y calcula si necesitas 10', 20' o 40'
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {/* Selector de unidad: Metros / Pies */}
          <div style={{
            display: 'inline-flex',
            background: 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(255,255,255,0.28)',
            borderRadius: '8px',
            padding: '2px',
            gap: '2px'
          }}>
            {[
              { id: 'm', label: '📏 Metros (m)' },
              { id: 'ft', label: '📏 Pies (ft)' }
            ].map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setUnit(u.id)}
                style={{
                  background: unit === u.id ? '#ffffff' : 'transparent',
                  color: unit === u.id ? '#022054' : '#e2e8f0',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.32rem 0.6rem',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                {u.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleLoadPreset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: 'rgba(255,255,255,0.14)',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.28)',
              borderRadius: '8px',
              padding: '0.42rem 0.75rem',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Sparkles size={14} /> Cargar Ejemplo
          </button>
          <button
            type="button"
            onClick={onNavigateToContenedor}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: '#16a34a',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '0.45rem 0.85rem',
              fontSize: '0.8rem',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            <Calculator size={14} /> Cotizar Contenedor {containerSize}' →
          </button>
        </div>
      </header>

      {/* CUERPO PRINCIPAL: CANVAS A LA IZQUIERDA + TOOLBAR DE ICONOS A LA DERECHA (ARRIBA/ABAJO EN CELULAR) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1fr) 228px',
        gap: isMobile ? '0.65rem' : '0.9rem',
        padding: isMobile ? '0.55rem' : '0.85rem 1.1rem',
        flex: 1,
        maxWidth: '1440px',
        width: '100%',
        margin: '0 auto',
        boxSizing: 'border-box'
      }}>
        {/* PANEL IZQUIERDO (PRINCIPAL): CONTENEDOR INTERACTIVO + CONTROLES + MÉTRICAS */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: 0 }}>
          {/* SELECTOR DE TAMAÑO DE CONTENEDOR (10' / 20' / 40') + MÉTRICAS */}
          <div style={{
            background: isLightMode ? '#ffffff' : '#111827',
            border: `1px solid ${isLightMode ? '#e2e8f0' : '#1f2937'}`,
            borderRadius: '14px',
            padding: '0.85rem 1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem'
          }}>
            {/* Encabezado claro del tamaño de contenedor que se está cotizando */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.45rem' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 900, color: isLightMode ? '#022054' : '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.35px' }}>
                📦 Tamaño de Contenedor
              </div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.24rem 0.7rem',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #022054 0%, #1d4ed8 100%)',
                color: '#ffffff',
                fontSize: '0.78rem',
                fontWeight: 800,
                boxShadow: '0 2px 8px rgba(2, 32, 84, 0.25)'
              }}>
                <span>Cotizando: <strong>{container.label}</strong></span>
                <span style={{ opacity: 0.6 }}>·</span>
                <span>{items.length} artículo(s)</span>
              </div>
            </div>

            {/* Orden: 40 Pies -> 20 Pies -> 10 Pies */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.55rem' }}>
              {['40', '20', '10'].map((id) => {
                const c = CONTAINERS[id];
                const active = containerSize === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleContainerChange(c.id)}
                    style={{
                      position: 'relative',
                      padding: isMobile ? '0.55rem 0.5rem' : '0.68rem 0.85rem',
                      borderRadius: '11px',
                      border: active ? '2px solid #022054' : `1.5px solid ${isLightMode ? '#cbd5e1' : '#334155'}`,
                      background: active
                        ? 'linear-gradient(135deg, #022054 0%, #1d4ed8 100%)'
                        : (isLightMode ? '#f8fafc' : '#1e293b'),
                      color: active ? '#ffffff' : (isLightMode ? '#1e293b' : '#cbd5e1'),
                      boxShadow: active ? '0 8px 20px rgba(2, 32, 84, 0.28)' : 'none',
                      transform: active ? 'translateY(-1px)' : 'none',
                      transition: 'all 0.15s ease',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem' }}>
                      <div style={{ fontSize: isMobile ? '0.92rem' : '1.08rem', fontWeight: 900, letterSpacing: '-0.2px' }}>
                        {c.label}
                      </div>
                      {active && (
                        <span style={{
                          fontSize: '0.64rem',
                          fontWeight: 900,
                          background: '#22c55e',
                          color: '#ffffff',
                          padding: '2px 6px',
                          borderRadius: '999px',
                          letterSpacing: '0.3px',
                          flexShrink: 0
                        }}>
                          ✓ ACTIVO
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: active ? '#dbeafe' : '#64748b', fontWeight: 600, marginTop: '3px' }}>
                      {fmtContSubtitle(c)}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Barra de ocupación */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.3rem', fontSize: '0.8rem' }}>
                <span style={{ fontWeight: 800 }}>
                  Espacio ocupado: <span style={{ color: barColor, fontSize: '0.95rem' }}>{stats.pctVol}%</span>
                  {' '}· Volumen: <strong>{unit === 'm' ? `${stats.usedVolM3} m³` : `${stats.usedVolFt3} ft³`}</strong> · Libre: <strong>{unit === 'm' ? `${stats.freeVolM3} m³` : `${stats.freeVolFt3} ft³`}</strong>
                </span>
                <span style={{ color: '#64748b', fontWeight: 700 }}>
                  Largo usado: {fmtLen(stats.maxUsedLength)} / {fmtLen(container.L)} · {items.length} artículo(s)
                </span>
              </div>
              <div style={{ width: '100%', height: '11px', background: isLightMode ? '#e2e8f0' : '#1e293b', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${stats.pctVol}%`, height: '100%', background: barColor, borderRadius: '999px', transition: 'width 0.25s ease' }} />
              </div>
            </div>

            {/* Aviso de desborde si algún objeto no cupo */}
            {overflowItems.length > 0 && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
                padding: '0.55rem 0.75rem',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                borderRadius: '9px',
                fontSize: '0.78rem',
                color: '#dc2626',
                fontWeight: 700
              }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <AlertTriangle size={16} />
                  {overflowItems.length} artículo(s) no cupieron en {container.label}: {overflowItems.map((o) => o.name).join(', ')}
                </span>
                {containerSize !== '40' && (
                  <button
                    type="button"
                    onClick={() => handleContainerChange(containerSize === '10' ? '20' : '40')}
                    style={{
                      background: '#dc2626',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '7px',
                      padding: '0.32rem 0.65rem',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      cursor: 'pointer'
                    }}
                  >
                    Subir a Contenedor de {containerSize === '10' ? "20'" : "40'"} →
                  </button>
                )}
              </div>
            )}
          </div>

          {/* LIENZO INTERACTIVO (3D / PLANTA / LATERAL) */}
          <div style={{
            background: isLightMode ? '#ffffff' : '#111827',
            border: `1px solid ${isLightMode ? '#e2e8f0' : '#1f2937'}`,
            borderRadius: '14px',
            padding: '0.85rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.7rem'
          }}>
            {/* Barra de vistas y acciones globales */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'inline-flex', background: isLightMode ? '#f1f5f9' : '#1e293b', padding: '3px', borderRadius: '9px', gap: '3px' }}>
                {[
                  { id: '3d', label: '🧊 Vista 3D' },
                  { id: 'top', label: '✋ Planta (Mover y Apilar)' },
                  { id: 'side', label: '📐 Perfil (Altura)' }
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewMode(v.id)}
                    style={{
                      padding: '0.38rem 0.7rem',
                      borderRadius: '7px',
                      border: 'none',
                      background: viewMode === v.id ? '#2563eb' : 'transparent',
                      color: viewMode === v.id ? '#ffffff' : (isLightMode ? '#475569' : '#cbd5e1'),
                      fontWeight: 800,
                      fontSize: '0.77rem',
                      cursor: 'pointer'
                    }}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleAutoOrganize}
                  disabled={items.length === 0 && overflowItems.length === 0}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    background: '#0ea5e9',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    cursor: items.length === 0 ? 'not-allowed' : 'pointer',
                    opacity: items.length === 0 ? 0.5 : 1
                  }}
                >
                  <Layers size={14} /> Auto-Organizar
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  disabled={items.length === 0 && overflowItems.length === 0}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    background: isLightMode ? '#fee2e2' : '#450a0a',
                    color: '#dc2626',
                    border: '1px solid rgba(220,38,38,0.25)',
                    borderRadius: '8px',
                    padding: '0.4rem 0.7rem',
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    cursor: items.length === 0 ? 'not-allowed' : 'pointer',
                    opacity: items.length === 0 ? 0.5 : 1
                  }}
                >
                  <RefreshCw size={13} /> Vaciar
                </button>
              </div>
            </div>

            {statusMsg && (
              <div style={{
                padding: '0.42rem 0.75rem',
                borderRadius: '8px',
                background: statusMsg.includes('⚠') ? 'rgba(245, 158, 11, 0.14)' : 'rgba(22, 163, 74, 0.12)',
                color: statusMsg.includes('⚠') ? '#b45309' : '#15803d',
                fontSize: '0.78rem',
                fontWeight: 700
              }}>
                {statusMsg}
              </div>
            )}

            {/* Lienzo */}
            <div style={{
              background: isLightMode ? '#f8fafc' : '#0f172a',
              borderRadius: '10px',
              border: `1px solid ${isLightMode ? '#e2e8f0' : '#1e293b'}`,
              padding: '0.5rem',
              minHeight: '300px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {viewMode === '3d' && render3DView()}
              {viewMode === 'top' && renderTopView()}
              {viewMode === 'side' && renderSideView()}
            </div>

            {/* CONTROLES DEL ARTÍCULO SELECCIONADO */}
            <div style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              background: selectedItem ? (isLightMode ? '#eff6ff' : '#1e293b') : (isLightMode ? '#f8fafc' : '#0f172a'),
              border: `1px solid ${selectedItem ? '#93c5fd' : (isLightMode ? '#e2e8f0' : '#1f2937')}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.6rem'
            }}>
              {selectedItem ? (() => {
                const sd = getDims(selectedItem);
                return (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                      <span style={{ fontSize: '1.35rem' }}>{selectedItem.icon}</span>
                      <div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 900 }}>
                          {selectedItem.name} {selectedItem.vertical ? '(Vertical ⬆️)' : '(Horizontal)'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
                          Medidas actuales: {fmtDimTriple(sd.l, sd.w, sd.h)} · Altura desde piso: {fmtLen(selectedItem.z)}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={handleRotateSelected}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.38rem 0.65rem', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontWeight: 800, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        <RotateCw size={13} /> Girar 90°
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleVerticalSelected}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.38rem 0.65rem', borderRadius: '7px', border: '1px solid #2563eb', background: selectedItem.vertical ? '#2563eb' : '#ffffff', color: selectedItem.vertical ? '#ffffff' : '#1d4ed8', fontWeight: 800, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        <ArrowUpDown size={13} /> {selectedItem.vertical ? 'Acostar Horizontal' : 'Parar Vertical'}
                      </button>
                      <div style={{ display: 'inline-flex', gap: '2px' }}>
                        <button type="button" onClick={() => nudgeSelected(-0.5, 0)} title="Mover hacia el fondo" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer' }}>◀</button>
                        <button type="button" onClick={() => nudgeSelected(0.5, 0)} title="Mover hacia puertas" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer' }}>▶</button>
                        <button type="button" onClick={() => nudgeSelected(0, -0.5)} title="Mover arriba" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer' }}>▲</button>
                        <button type="button" onClick={() => nudgeSelected(0, 0.5)} title="Mover abajo" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer' }}>▼</button>
                      </div>
                      <button
                        type="button"
                        onClick={handleDuplicateSelected}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.38rem 0.6rem', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontWeight: 800, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        <Copy size={13} /> Duplicar
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteSelected}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.38rem 0.6rem', borderRadius: '7px', border: 'none', background: '#ef4444', color: '#ffffff', fontWeight: 800, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        <Trash2 size={13} /> Quitar
                      </button>
                    </div>
                  </>
                );
              })() : (
                <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                  💡 Toca cualquier objeto en el contenedor para <strong>girarlo 90°</strong>, <strong>ponerlo vertical u horizontal</strong>, moverlo, duplicarlo o quitarlo.
                </span>
              )}
            </div>

            {/* INVENTARIO RESUMIDO EN EL CONTENEDOR */}
            {items.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {items.map((it) => {
                  const isSel = it.uid === selectedUid;
                  return (
                    <button
                      key={it.uid}
                      type="button"
                      onClick={() => setSelectedUid(it.uid)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.26rem 0.55rem',
                        borderRadius: '999px',
                        border: isSel ? '1.5px solid #2563eb' : `1px solid ${isLightMode ? '#cbd5e1' : '#334155'}`,
                        background: isSel ? '#dbeafe' : (isLightMode ? '#f8fafc' : '#1e293b'),
                        color: isSel ? '#1e3a8a' : (isLightMode ? '#334155' : '#e2e8f0'),
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {it.icon} {it.name}
                      {it.z > 0.1 && <span style={{ color: '#0284c7', fontSize: '0.66rem' }}>↑apilado</span>}
                      {it.vertical && <span style={{ color: '#16a34a', fontSize: '0.66rem' }}>↕V</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </main>

        {/* TOOLBAR DE OBJETOS (ICONOS CON TOOLTIP — DERECHA EN PC / BARRA COMPACTA ABAJO EN CELULAR) */}
        <aside style={{
          background: isLightMode ? '#ffffff' : '#111827',
          border: `1px solid ${isLightMode ? '#e2e8f0' : '#1f2937'}`,
          borderRadius: '14px',
          padding: '0.7rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem',
          maxHeight: isMobile ? 'none' : 'calc(100vh - 92px)',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0, fontSize: '0.84rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Box size={15} color="#2563eb" /> Objetos
            </h2>
            <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>
              Toca para +
            </span>
          </div>

          {/* Categorías en iconos con tooltip */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.28rem', justifyContent: isMobile ? 'flex-start' : 'space-between' }}>
            {CATALOG_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  title={cat.label}
                  aria-label={cat.label}
                  onClick={() => setActiveCategory(cat.id)}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    border: active ? '1.5px solid #2563eb' : `1px solid ${isLightMode ? '#cbd5e1' : '#334155'}`,
                    background: active ? '#2563eb' : (isLightMode ? '#f8fafc' : '#1e293b'),
                    color: active ? '#ffffff' : (isLightMode ? '#334155' : '#e2e8f0'),
                    fontSize: '0.86rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  {cat.icon}
                </button>
              );
            })}
          </div>

          {/* Tooltip visible en vivo (ideal tanto en PC como en celular) */}
          <div style={{
            minHeight: '34px',
            padding: '0.32rem 0.48rem',
            borderRadius: '8px',
            background: isLightMode ? '#eff6ff' : '#1e293b',
            border: `1px solid ${isLightMode ? '#bfdbfe' : '#334155'}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            lineHeight: 1.2
          }}>
            {hoveredCatalogItem ? (
              <>
                <div style={{ fontSize: '0.73rem', fontWeight: 800, color: isLightMode ? '#1e3a8a' : '#93c5fd', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {hoveredCatalogItem.label}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 600 }}>
                  {hoveredCatalogItem.itemIds.length} tamaño(s) / modelos · Toca para elegir
                </div>
              </>
            ) : (
              <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600, textAlign: 'center' }}>
                Toca un icono para elegir tamaño
              </div>
            )}
          </div>

          {/* Grid compacto de iconos agrupados estilo iPhone/iOS (al tocar abre popup de tamaños) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? 'repeat(auto-fill, minmax(56px, 1fr))' : 'repeat(3, 1fr)',
            gap: '0.6rem',
            alignContent: 'start',
            overflowY: 'auto',
            padding: '6px 6px 6px 2px',
            flex: 1
          }}>
            {filteredGroups.map((g) => {
              const tip = `${g.label} (${g.itemIds.length} opciones)`;
              const isHov = hoveredCatalogItem?.id === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  title={tip}
                  aria-label={tip}
                  onMouseEnter={() => setHoveredCatalogItem(g)}
                  onFocus={() => setHoveredCatalogItem(g)}
                  onClick={() => {
                    setHoveredCatalogItem(g);
                    setActiveGroupPopup(g);
                  }}
                  style={{
                    position: 'relative',
                    height: '58px',
                    borderRadius: '15px',
                    border: isHov ? '2px solid #2563eb' : '1px solid rgba(15, 23, 42, 0.08)',
                    background: g.grad || g.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    padding: 0,
                    boxShadow: isHov
                      ? '0 8px 18px rgba(37, 99, 235, 0.30), inset 0 1px 0 rgba(255,255,255,0.45)'
                      : '0 4px 10px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255,255,255,0.38)',
                    transform: isHov ? 'translateY(-1px) scale(1.03)' : 'none',
                    transition: 'transform 0.12s ease, box-shadow 0.12s ease'
                  }}
                >
                  {renderGroupSvgIcon(g.id, 28)}
                  <span style={{
                    position: 'absolute',
                    right: '-4px',
                    top: '-4px',
                    minWidth: '18px',
                    height: '18px',
                    padding: '0 4px',
                    borderRadius: '999px',
                    background: '#0f172a',
                    color: '#ffffff',
                    border: '1.5px solid #ffffff',
                    fontSize: '10px',
                    fontWeight: 900,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1,
                    boxShadow: '0 2px 5px rgba(0,0,0,0.25)'
                  }}>
                    {g.itemIds.length}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* POPUP DE TAMAÑOS / MODELOS AL SELECCIONAR UN GRUPO DEL TOOLBAR */}
      {activeGroupPopup && (
        <div
          onClick={() => setActiveGroupPopup(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 16, 40, 0.58)',
            backdropFilter: 'blur(3px)',
            zIndex: 9800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              maxHeight: '85vh',
              overflowY: 'auto',
              background: isLightMode ? '#ffffff' : '#111827',
              color: isLightMode ? '#0f172a' : '#f8fafc',
              borderRadius: '16px',
              border: `1px solid ${isLightMode ? '#e2e8f0' : '#334155'}`,
              padding: '1rem 1.1rem',
              boxShadow: '0 22px 54px rgba(0,0,0,0.35)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <span style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: activeGroupPopup.grad || activeGroupPopup.color,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 10px rgba(15, 23, 42, 0.2)'
                }}>
                  {renderGroupSvgIcon(activeGroupPopup.id, 24)}
                </span>
                <div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 900 }}>{activeGroupPopup.label}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Toca uno o varios tamaños para agregarlos al contenedor</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveGroupPopup(null)}
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '999px',
                  border: 'none',
                  background: isLightMode ? '#f1f5f9' : '#1e293b',
                  color: isLightMode ? '#334155' : '#e2e8f0',
                  fontWeight: 900,
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {popupGroupItems.map((c) => {
                const countInCont = items.filter((it) => it.id === c.id).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleAddItem(c)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.6rem',
                      padding: '0.62rem 0.75rem',
                      borderRadius: '11px',
                      border: `1px solid ${isLightMode ? '#cbd5e1' : '#334155'}`,
                      background: isLightMode ? '#f8fafc' : '#1e293b',
                      color: isLightMode ? '#0f172a' : '#f8fafc',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                      <span style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '9px',
                        background: c.color,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.15rem',
                        flexShrink: 0
                      }}>
                        {c.icon}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.86rem', fontWeight: 800 }}>
                          {c.name}
                          {countInCont > 0 && (
                            <span style={{ marginLeft: '6px', fontSize: '0.7rem', background: '#dcfce7', color: '#15803d', padding: '1px 6px', borderRadius: '999px', fontWeight: 800 }}>
                              ×{countInCont}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
                          {fmtDimTriple(c.L, c.W, c.H)} {c.canStand ? '· ↕ Vertical / Horizontal' : ''}
                        </div>
                      </div>
                    </div>
                    <span style={{
                      padding: '0.35rem 0.65rem',
                      borderRadius: '8px',
                      background: '#2563eb',
                      color: '#ffffff',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      flexShrink: 0
                    }}>
                      + Agregar
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setActiveGroupPopup(null)}
              style={{
                marginTop: '0.85rem',
                width: '100%',
                padding: '0.6rem',
                borderRadius: '10px',
                border: 'none',
                background: '#022054',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.86rem',
                cursor: 'pointer'
              }}
            >
              Listo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
