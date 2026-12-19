import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect } from 'react';
import {
  Ship,
  Package,
  Truck,
  ShieldCheck,
  Car,
  Scale,
  MapPin,
  MessageCircle,
  Menu,
  X,
  Settings,
  Lock,
  CheckCircle2,
  Map as MapIcon,
  Bot,
  Box
} from 'lucide-react';
import LandingConfigEditor from './LandingConfigEditor';

const DEFAULT_LANDING_CONFIG = {
  brand: {
    name: 'TRAMITADORA DE VEHÍCULOS SAN SALVADOR & OFICINA JURÍDICA',
    footerTagline: 'Confianza y respaldo legal en cada trámite.',
    whatsappNumber: '50368469277',
    whatsappDisplay: '+503 6846 9277',
    googleMapsUrl: 'https://share.google/f0WKChdt0JRTxLYL1',
    facebookUrl: 'https://www.facebook.com/profile.php?id=61592483084267&locale=es_LA',
    instagramUrl: 'https://www.instagram.com/tramitadorasansalvador/',
    tiktokUrl: 'https://www.tiktok.com/@tramitadoradevehiculosv'
  },
  images: {
    logoHeader: '/landing/stitch_img_1.png',
    heroBackground: '/landing/stitch_img_2.jpg',
    beneficioBackground: '/landing/stitch_img_3.jpg',
    serviciosCollage: '/landing/stitch_img_4.jpg',
    contactoBackground: '/landing/stitch_img_5.jpg',
    logoFooter: '/landing/stitch_img_6.png'
  },
  buttons: {
    vehiculoLabel: 'Cotizar envío de vehículo',
    contenedorLabel: 'Cotizar contenedor completo',
    leyCeroLabel: '¿Dudas de la Ley Cero Impuestos?'
  },
  hero: {
    badge: 'Estados Unidos — El Salvador',
    title: '¡De Estados Unidos a El Salvador o Guatemala, nosotros te ayudamos!',
    subtitle: 'Somos especialistas en transporte marítimo, importación de vehículos, mudanzas internacionales y un apoyo legal en todo momento.'
  },
  beneficio: {
    badge: 'Beneficio Principal para El Salvador',
    title: '¡Envía hasta 2 vehículos y $100,000 en artículos del hogar SIN PAGAR IMPUESTOS!',
    paragraph1: 'En El Salvador, la ley contempla estos beneficios para salvadoreños que retornan a nuestro país y cumplen los requisitos establecidos.',
    paragraph2: 'Nosotros te ayudamos a gestionar tu proceso y coordinar todo el envío.'
  },
  servicios: {
    badge: 'Nuestros Servicios',
    title: '¡Tenemos la solución para tu envío!',
    items: [
      { icon: 'ship', text: 'Transporte marítimo de vehículos.' },
      { icon: 'package', text: 'Alquiler de contenedores completos.' },
      { icon: 'truck', text: 'Mudanzas desde Estados Unidos a El Salvador.' },
      { icon: 'shield', text: 'Trámites aduanales y gestión de importación.' },
      { icon: 'car', text: 'Te entregamos tu vehículo con placas y tarjeta de circulación.' },
      { icon: 'scale', text: 'Servicios jurídicos y notariales.' }
    ]
  },
  conocenos: {
    badge: 'CONÓCENOS',
    title: 'Transporte, logística y respaldo legal en un solo lugar.',
    paragraph1: 'Somos Tramitadora de Vehículos San Salvador & Oficina Jurídica. Integramos servicios de transporte internacional, gestión aduanal y asesoría jurídica para acompañarte en cada etapa del envío de tus vehículos y pertenencias a El Salvador.',
    paragraph2: 'Nuestro equipo te brinda soluciones logísticas y respaldo legal para que realices tus trámites con mayor seguridad y confianza.'
  },
  contacto: {
    title: '¡No tienes que encargarte de todo por tu cuenta!',
    paragraph1: 'Coordinamos tu transporte y te acompañamos con la gestión logística, aduanal y legal, desde Estados Unidos hasta El Salvador.',
    paragraph2: '¿Tienes dudas? Escríbenos y con gusto te asesoramos en todo el proceso.'
  },
  ubicacion: {
    badge: 'NUESTRA UBICACIÓN',
    title: 'Desde San Salvador coordinamos toda tu logística y gestión legal para tus envíos.',
    address: 'Col. Buenos Aires, Av. Santa Mónica, casa 14, local #8, distrito de San Salvador. A 100 metros de las Tres Torres MH.',
    mapsButtonLabel: 'Abrir en Google Maps'
  }
};

// Paleta oficial del Design System de Stitch
const PALETTE = {
  primary: '#022054',
  primaryHover: '#152E62',
  secondary: '#2865AF',
  iceBlue: '#B4CBE6',
  iceBlueSoft: '#EBF1FF',
  surface: '#FFFFFF',
  surfaceSlate: '#F8FAFC',
  onSurface: '#191C1E',
  onSurfaceMuted: '#444749',
  borderSubtle: '#C5C6D1',
  borderIce: '#B4CBE6',
  ctaGreen: '#009929',
  ctaGreenHover: '#007a21',
  ctaGreenSoft: '#e8f7ec'
};

const FONT_HEADING = "'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const FONT_BODY = "'Open Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

function renderServiceIcon(iconKey) {
  const props = { size: 22, color: PALETTE.primary, strokeWidth: 2 };
  switch (iconKey) {
    case 'ship': return <Ship {...props} />;
    case 'package': return <Package {...props} />;
    case 'truck': return <Truck {...props} />;
    case 'shield': return <ShieldCheck {...props} />;
    case 'car': return <Car {...props} />;
    case 'scale': return <Scale {...props} />;
    default: return <CheckCircle2 {...props} />;
  }
}

export default function LandingPage({
  onNavigate,
  onNavigateToContenedor,
  onNavigateToVehiculos,
  onNavigateToLeyCero,
  onNavigateToConfig,
  onNavigateToSimulador
}) {
  const [config, setConfig] = useState(DEFAULT_LANDING_CONFIG);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('tss_admin_jwt');
    if (!token) {
      setIsAdminLoggedIn(false);
      return;
    }
    fetch(`${API_BASE_URL}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json && json.success && json.user && json.user.rol === 'ADMIN') {
          setIsAdminLoggedIn(true);
        } else {
          setIsAdminLoggedIn(false);
        }
      })
      .catch(() => setIsAdminLoggedIn(false));
  }, []);
  const [viewportWidth, setViewportWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1280);

  const isMobile = viewportWidth < 768;
  const isDesktopLg = viewportWidth >= 1024;
  const isDesktopXl = viewportWidth >= 1200;

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Cargar configuración persistida desde PostgreSQL (en tiempo real)
  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/api/v1/landing-config`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json && json.success && json.data && typeof json.data === 'object') {
          setConfig((prev) => ({
            ...prev,
            ...json.data,
            brand: { ...prev.brand, ...(json.data.brand || {}) },
            images: { ...prev.images, ...(json.data.images || {}) },
            buttons: { ...prev.buttons, ...(json.data.buttons || {}) },
            hero: { ...prev.hero, ...(json.data.hero || {}) },
            beneficio: { ...prev.beneficio, ...(json.data.beneficio || {}) },
            servicios: {
              ...prev.servicios,
              ...(json.data.servicios || {}),
              items: Array.isArray(json.data.servicios?.items) ? json.data.servicios.items : prev.servicios.items
            },
            conocenos: { ...prev.conocenos, ...(json.data.conocenos || {}) },
            contacto: { ...prev.contacto, ...(json.data.contacto || {}) },
            ubicacion: { ...prev.ubicacion, ...(json.data.ubicacion || {}) }
          }));
        }
      })
      .catch((err) => console.warn('[LandingPage] Usando configuración local por defecto:', err.message));
    return () => { cancelled = true; };
  }, []);

  const goVehiculos = () => {
    setMobileMenuOpen(false);
    if (onNavigateToVehiculos) onNavigateToVehiculos();
    else if (onNavigate) onNavigate('vehiculos');
  };

  const goContenedores = () => {
    setMobileMenuOpen(false);
    if (onNavigateToContenedor) onNavigateToContenedor();
    else if (onNavigate) onNavigate('contenedor');
  };

  const goLeyCero = () => {
    setMobileMenuOpen(false);
    if (onNavigateToLeyCero) onNavigateToLeyCero();
    else if (onNavigate) onNavigate('ley_cero_impuestos');
  };

  const goSimulador = () => {
    setMobileMenuOpen(false);
    if (onNavigateToSimulador) onNavigateToSimulador();
    else if (onNavigate) onNavigate('simulador');
    else window.location.hash = '#/simulador';
  };

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const waHref = `https://wa.me/${(config.brand?.whatsappNumber || '50368469277').replace(/\D/g, '')}`;

  const containerStyle = {
    maxWidth: '1280px',
    width: '100%',
    margin: '0 auto',
    padding: isDesktopLg ? '0 3rem' : '0 1.5rem',
    boxSizing: 'border-box'
  };

  const primaryBtnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.45rem',
    background: PALETTE.ctaGreen,
    color: '#FFFFFF',
    border: '1px solid transparent',
    padding: isMobile ? '0.78rem 1.25rem' : '0.75rem 1.5rem',
    borderRadius: '9999px',
    fontFamily: FONT_HEADING,
    fontSize: '0.8rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background 150ms ease-out, transform 150ms ease-out'
  };

  const secondaryBtnStyle = {
    ...primaryBtnStyle,
    background: PALETTE.surface,
    color: PALETTE.ctaGreen,
    border: `1.5px solid ${PALETTE.ctaGreen}`
  };

  const badgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.35rem 0.75rem',
    borderRadius: '4px',
    border: `1px solid ${PALETTE.borderIce}`,
    background: PALETTE.iceBlueSoft,
    color: PALETTE.primary,
    fontFamily: FONT_HEADING,
    fontSize: '0.75rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.6px'
  };

  const navLinks = [
    { id: 'inicio', label: 'Inicio' },
    { id: 'beneficio', label: 'Beneficio principal' },
    { id: 'servicios', label: 'Nuestros servicios' },
    { id: 'conocenos', label: 'Conócenos' },
    { id: 'contacto', label: 'Contacto' }
  ];

  return (
    <div style={{
      width: '100%',
      minHeight: '100vh',
      background: PALETTE.surface,
      color: PALETTE.onSurface,
      fontFamily: FONT_BODY,
      display: 'flex',
      flexDirection: 'column',
      WebkitFontSmoothing: 'antialiased'
    }}>
      {/* =====================================================================
          HEADER & NAVEGACIÓN (FIDELIDAD STITCH)
         ===================================================================== */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        background: PALETTE.surface,
        borderBottom: `1px solid ${PALETTE.borderSubtle}`
      }}>
        <div style={{
          ...containerStyle,
          height: '80px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem'
        }}>
          {/* Logo + Nombre */}
          <a
            href="#inicio"
            onClick={(e) => { e.preventDefault(); scrollToSection('inicio'); }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', flexShrink: 0 }}
          >
            <img
              src={config.images?.logoHeader || '/landing/stitch_img_1.png'}
              alt="Logo Tramitadora de Vehículos San Salvador"
              style={{ height: isMobile ? '44px' : '56px', width: 'auto', objectFit: 'contain', flexShrink: 0 }}
            />
            <span style={{
              fontFamily: FONT_HEADING,
              fontSize: isMobile ? '0.68rem' : '0.74rem',
              fontWeight: 700,
              color: PALETTE.primary,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              lineHeight: 1.25,
              maxWidth: isMobile ? '170px' : '225px'
            }}>
              {config.brand?.name}
            </span>
          </a>

          {/* Navegación Desktop */}
          {isDesktopXl && (
            <nav aria-label="Navegación principal" style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
              {navLinks.map((lnk) => (
                <a
                  key={lnk.id}
                  href={`#${lnk.id}`}
                  onClick={(e) => { e.preventDefault(); scrollToSection(lnk.id); }}
                  style={{
                    fontFamily: FONT_BODY,
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    color: PALETTE.onSurfaceMuted,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {lnk.label}
                </a>
              ))}
            </nav>
          )}

          {/* Acciones derecha */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
            {isDesktopLg && (
              <>
                <button
                  type="button"
                  onClick={goVehiculos}
                  style={{ ...primaryBtnStyle, padding: '0.52rem 0.9rem', fontSize: '0.72rem' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = PALETTE.ctaGreenHover; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = PALETTE.ctaGreen; }}
                >
                  <Car size={15} /> {config.buttons?.vehiculoLabel}
                </button>
                <button
                  type="button"
                  onClick={goContenedores}
                  style={{ ...secondaryBtnStyle, padding: '0.52rem 0.9rem', fontSize: '0.72rem' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = PALETTE.ctaGreenSoft; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = PALETTE.surface; }}
                >
                  <Package size={15} /> {config.buttons?.contenedorLabel}
                </button>
                <button
                  type="button"
                  onClick={goSimulador}
                  style={{
                    ...secondaryBtnStyle,
                    padding: '0.52rem 0.85rem',
                    fontSize: '0.72rem',
                    borderColor: PALETTE.primary,
                    color: PALETTE.primary,
                    background: PALETTE.iceBlueSoft
                  }}
                  title="Simula el llenado de contenedores de 10', 20' y 40'"
                >
                  <Box size={15} /> Simulador 3D
                </button>
              </>
            )}

            {/* Botón discreto para Panel de Configuración (Tarifas y Costos — Admin JWT) */}
            <button
              type="button"
              onClick={() => (onNavigateToConfig ? onNavigateToConfig() : (window.location.hash = '#/configuracion'))}
              title="Configuración de tarifas y costos (Admin)"
              aria-label="Configuración de tarifas y costos"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9999px',
                border: `1px solid ${PALETTE.borderIce}`,
                background: PALETTE.iceBlueSoft,
                color: PALETTE.primary,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              <Lock size={16} />
            </button>

            {/* Botón discreto para abrir el Editor en Tiempo Real (solo visible si está logueado como Admin JWT) */}
            {isAdminLoggedIn && (
              <button
                type="button"
                onClick={() => setIsEditorOpen((v) => !v)}
                title="Configurar textos e imágenes en tiempo real"
                aria-label="Configurar textos e imágenes"
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '9999px',
                  border: `1px solid ${PALETTE.borderIce}`,
                  background: isEditorOpen ? PALETTE.primary : PALETTE.iceBlueSoft,
                  color: isEditorOpen ? '#FFFFFF' : PALETTE.primary,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Settings size={17} />
              </button>
            )}

            {/* Botón menú móvil */}
            {!isDesktopXl && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Abrir menú de navegación"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '9999px',
                  border: `1px solid ${PALETTE.borderSubtle}`,
                  background: PALETTE.surface,
                  color: PALETTE.primary,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            )}
          </div>
        </div>

        {/* Drawer móvil */}
        {mobileMenuOpen && !isDesktopXl && (
          <div style={{
            borderTop: `1px solid ${PALETTE.borderSubtle}`,
            background: PALETTE.surface,
            padding: '1.25rem 1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem'
          }}>
            {navLinks.map((lnk) => (
              <a
                key={lnk.id}
                href={`#${lnk.id}`}
                onClick={(e) => { e.preventDefault(); scrollToSection(lnk.id); }}
                style={{ fontSize: '0.92rem', color: PALETTE.onSurface, textDecoration: 'none', fontWeight: 500 }}
              >
                {lnk.label}
              </a>
            ))}
            <button type="button" onClick={goVehiculos} style={{ ...primaryBtnStyle, width: '100%' }}>
              <Car size={16} /> {config.buttons?.vehiculoLabel}
            </button>
            <button type="button" onClick={goContenedores} style={{ ...secondaryBtnStyle, width: '100%' }}>
              <Package size={16} /> {config.buttons?.contenedorLabel}
            </button>
            <button
              type="button"
              onClick={goSimulador}
              style={{
                ...secondaryBtnStyle,
                width: '100%',
                borderColor: PALETTE.primary,
                color: '#FFFFFF',
                background: PALETTE.primary
              }}
            >
              <Box size={16} /> Calcula tu Contenedor
            </button>
            <button
              type="button"
              onClick={goLeyCero}
              style={{
                ...secondaryBtnStyle,
                width: '100%',
                borderColor: PALETTE.primary,
                color: PALETTE.primary,
                background: PALETTE.iceBlueSoft
              }}
            >
              <Bot size={16} /> {config.buttons?.leyCeroLabel}
            </button>
          </div>
        )}
      </header>

      <main style={{ flex: 1 }}>
        {/* ===================================================================
            1. PORTADA (HERO)
           =================================================================== */}
        <section
          id="inicio"
          style={{
            position: 'relative',
            overflow: 'hidden',
            background: PALETTE.surface,
            padding: isDesktopLg ? '7.5rem 0' : '4.5rem 0',
            borderBottom: `1px solid ${PALETTE.borderSubtle}`
          }}
        >
          <img
            src={config.images?.heroBackground || '/landing/stitch_img_2.jpg'}
            alt="Contenedor con vehículo y artículos del hogar"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'right center'
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: isDesktopLg
                ? 'linear-gradient(90deg, #FFFFFF 0%, rgba(255,255,255,0.92) 48%, rgba(255,255,255,0.08) 100%)'
                : 'linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.88) 70%, rgba(255,255,255,0.72) 100%)'
            }}
          />

          <div style={{ ...containerStyle, position: 'relative', zIndex: 10 }}>
            <div style={{ maxWidth: '670px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '1.35rem' }}>
              <div style={badgeStyle}>
                <Ship size={15} color={PALETTE.secondary} />
                <span>{config.hero?.badge}</span>
              </div>

              <h1 style={{
                margin: 0,
                fontFamily: FONT_HEADING,
                fontSize: isDesktopLg ? '2.75rem' : '1.9rem',
                lineHeight: isDesktopLg ? '3.25rem' : '2.3rem',
                letterSpacing: '-0.6px',
                fontWeight: 700,
                color: PALETTE.primary
              }}>
                {config.hero?.title}
              </h1>

              <p style={{
                margin: 0,
                fontSize: '1rem',
                lineHeight: '1.65rem',
                color: PALETTE.onSurface,
                maxWidth: '58ch'
              }}>
                {config.hero?.subtitle}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.85rem', paddingTop: '0.25rem', width: isMobile ? '100%' : 'auto' }}>
                <button
                  type="button"
                  onClick={goVehiculos}
                  style={{ ...primaryBtnStyle, width: isMobile ? '100%' : 'auto' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = PALETTE.ctaGreenHover; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = PALETTE.ctaGreen; }}
                >
                  <Car size={18} />
                  <span>{config.buttons?.vehiculoLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={goContenedores}
                  style={{ ...secondaryBtnStyle, width: isMobile ? '100%' : 'auto' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = PALETTE.ctaGreenSoft; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = PALETTE.surface; }}
                >
                  <Package size={18} />
                  <span>{config.buttons?.contenedorLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={goLeyCero}
                  style={{
                    ...secondaryBtnStyle,
                    borderColor: PALETTE.secondary,
                    color: PALETTE.primary,
                    background: PALETTE.iceBlueSoft,
                    width: isMobile ? '100%' : 'auto'
                  }}
                >
                  <img
                    src="/asistente-lexia.jpg"
                    alt="Asistente Ley Cero Impuestos"
                    style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center' }}
                  />
                  <span>{config.buttons?.leyCeroLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={goSimulador}
                  style={{
                    ...primaryBtnStyle,
                    background: PALETTE.primary,
                    color: '#FFFFFF',
                    width: isMobile ? '100%' : 'auto',
                    boxShadow: '0 8px 20px rgba(2, 32, 84, 0.22)'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = PALETTE.primary; }}
                >
                  <Box size={18} />
                  <span>Calcula tu Contenedor</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            2. BENEFICIO PRINCIPAL
           =================================================================== */}
        <section
          id="beneficio"
          style={{
            position: 'relative',
            overflow: 'hidden',
            padding: isDesktopLg ? '5.5rem 0' : '4rem 0',
            borderBottom: `1px solid ${PALETTE.borderSubtle}`
          }}
        >
          <img
            src={config.images?.beneficioBackground || '/landing/stitch_img_3.jpg'}
            alt="Contenedor rojo de mudanza internacional"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'rgba(2, 32, 84, 0.48)' }} />

          <div style={{ ...containerStyle, position: 'relative', zIndex: 10 }}>
            <div style={{
              background: PALETTE.surface,
              border: `1px solid ${PALETTE.borderSubtle}`,
              borderRadius: '6px',
              padding: isDesktopLg ? '3rem' : '1.5rem',
              maxWidth: '900px',
              margin: '0 auto',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '1.35rem'
            }}>
              <div style={badgeStyle}>
                <ShieldCheck size={15} color={PALETTE.primary} />
                <span>{config.beneficio?.badge}</span>
              </div>

              <h2 style={{
                margin: 0,
                fontFamily: FONT_HEADING,
                fontSize: isDesktopLg ? '2.15rem' : '1.55rem',
                lineHeight: isDesktopLg ? '2.65rem' : '2rem',
                letterSpacing: '-0.4px',
                fontWeight: 700,
                color: PALETTE.primary
              }}>
                {config.beneficio?.title}
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxWidth: '65ch' }}>
                <p style={{ margin: 0, fontSize: '1rem', lineHeight: '1.6rem', color: PALETTE.onSurfaceMuted }}>
                  {config.beneficio?.paragraph1}
                </p>
                <p style={{ margin: 0, fontSize: '1rem', lineHeight: '1.6rem', color: PALETTE.onSurface, fontWeight: 600 }}>
                  {config.beneficio?.paragraph2}
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.85rem', paddingTop: '0.25rem', width: isMobile ? '100%' : 'auto' }}>
                <button
                  type="button"
                  onClick={goVehiculos}
                  style={{ ...primaryBtnStyle, width: isMobile ? '100%' : 'auto' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = PALETTE.ctaGreenHover; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = PALETTE.ctaGreen; }}
                >
                  {config.buttons?.vehiculoLabel}
                </button>
                <button
                  type="button"
                  onClick={goContenedores}
                  style={{ ...secondaryBtnStyle, width: isMobile ? '100%' : 'auto' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = PALETTE.ctaGreenSoft; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = PALETTE.surface; }}
                >
                  {config.buttons?.contenedorLabel}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            3. NUESTROS SERVICIOS
           =================================================================== */}
        <section
          id="servicios"
          style={{
            background: PALETTE.surfaceSlate,
            padding: isDesktopLg ? '5.5rem 0' : '4rem 0',
            borderBottom: `1px solid ${PALETTE.borderSubtle}`
          }}
        >
          <div style={{ ...containerStyle, display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.6rem' }}>
              <div style={badgeStyle}>
                <CheckCircle2 size={15} color={PALETTE.primary} />
                <span>{config.servicios?.badge}</span>
              </div>
              <h2 style={{
                margin: 0,
                fontFamily: FONT_HEADING,
                fontSize: isDesktopLg ? '2.15rem' : '1.6rem',
                lineHeight: isDesktopLg ? '2.65rem' : '2rem',
                fontWeight: 700,
                color: PALETTE.primary
              }}>
                {config.servicios?.title}
              </h2>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: isDesktopLg ? '1fr 1fr' : '1fr',
              gap: isDesktopLg ? '2.5rem' : '1.5rem',
              alignItems: 'stretch'
            }}>
              <div style={{
                border: `1px solid ${PALETTE.borderSubtle}`,
                borderRadius: '6px',
                padding: '0.6rem',
                background: PALETTE.surface,
                display: 'flex',
                alignItems: 'center'
              }}>
                <img
                  src={config.images?.serviciosCollage || '/landing/stitch_img_4.jpg'}
                  alt="Clientes recibiendo placas y tarjetas de circulación en El Salvador"
                  style={{ width: '100%', height: 'auto', objectFit: 'cover', borderRadius: '3px', display: 'block' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.65rem' }}>
                {(config.servicios?.items || []).map((svc, idx) => (
                  <article
                    key={idx}
                    style={{
                      flex: 1,
                      background: PALETTE.surface,
                      border: `1px solid ${PALETTE.borderSubtle}`,
                      borderRadius: '6px',
                      padding: isDesktopLg ? '0.95rem 1.35rem' : '0.9rem 1rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.95rem'
                    }}
                  >
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '6px',
                      background: PALETTE.iceBlueSoft,
                      border: `1px solid ${PALETTE.borderIce}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {renderServiceIcon(svc.icon)}
                    </div>
                    <h3 style={{
                      margin: 0,
                      fontFamily: FONT_HEADING,
                      fontSize: isDesktopLg ? '1.1rem' : '0.98rem',
                      lineHeight: 1.35,
                      fontWeight: 600,
                      color: PALETTE.primary
                    }}>
                      {svc.text}
                    </h3>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            4. CONÓCENOS
           =================================================================== */}
        <section
          id="conocenos"
          style={{
            background: PALETTE.surface,
            padding: isDesktopLg ? '5.5rem 0' : '4rem 0',
            borderBottom: `1px solid ${PALETTE.borderSubtle}`
          }}
        >
          <div style={{
            ...containerStyle,
            display: 'grid',
            gridTemplateColumns: isDesktopLg ? '5fr 7fr' : '1fr',
            gap: isDesktopLg ? '3rem' : '1.5rem',
            alignItems: 'center'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.9rem' }}>
              <div style={badgeStyle}>
                <Scale size={15} color={PALETTE.primary} />
                <span>{config.conocenos?.badge}</span>
              </div>
              <h2 style={{
                margin: 0,
                fontFamily: FONT_HEADING,
                fontSize: isDesktopLg ? '2.15rem' : '1.6rem',
                lineHeight: isDesktopLg ? '2.65rem' : '2rem',
                fontWeight: 700,
                color: PALETTE.primary
              }}>
                {config.conocenos?.title}
              </h2>
            </div>

            <div style={{
              background: PALETTE.surfaceSlate,
              border: `1px solid ${PALETTE.borderSubtle}`,
              borderRadius: '6px',
              padding: isDesktopLg ? '2rem' : '1.35rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              <p style={{ margin: 0, fontSize: '1rem', lineHeight: '1.65rem', color: PALETTE.onSurface }}>
                {config.conocenos?.paragraph1}
              </p>
              <p style={{ margin: 0, fontSize: '1rem', lineHeight: '1.65rem', color: PALETTE.onSurfaceMuted }}>
                {config.conocenos?.paragraph2}
              </p>
            </div>
          </div>
        </section>

        {/* ===================================================================
            5. NOSOTROS TE AYUDAMOS (CONTACTO)
           =================================================================== */}
        <section
          id="contacto"
          style={{
            position: 'relative',
            overflow: 'hidden',
            background: PALETTE.primary,
            color: '#FFFFFF',
            padding: isDesktopLg ? '5.5rem 0' : '4rem 0'
          }}
        >
          <img
            src={config.images?.contactoBackground || '/landing/stitch_img_5.jpg'}
            alt="Asesoría logística y legal"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }}
          />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'rgba(2, 32, 84, 0.74)' }} />

          <div style={{
            ...containerStyle,
            maxWidth: '900px',
            position: 'relative',
            zIndex: 10,
            display: 'flex',
            flexDirection: 'column',
            alignItems: isDesktopLg ? 'center' : 'flex-start',
            textAlign: isDesktopLg ? 'center' : 'left',
            gap: '1.35rem'
          }}>
            <h2 style={{
              margin: 0,
              fontFamily: FONT_HEADING,
              fontSize: isDesktopLg ? '2.15rem' : '1.6rem',
              lineHeight: isDesktopLg ? '2.65rem' : '2rem',
              fontWeight: 700,
              color: '#FFFFFF'
            }}>
              {config.contacto?.title}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', maxWidth: '640px' }}>
              <p style={{ margin: 0, fontSize: '1rem', lineHeight: '1.65rem', color: PALETTE.iceBlue }}>
                {config.contacto?.paragraph1}
              </p>
              <p style={{ margin: 0, fontSize: '1rem', lineHeight: '1.65rem', color: '#FFFFFF', fontWeight: 600 }}>
                {config.contacto?.paragraph2}
              </p>
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                ...secondaryBtnStyle,
                textDecoration: 'none',
                textTransform: 'none',
                fontSize: '0.88rem'
              }}
            >
              <MessageCircle size={18} />
              <span>WhatsApp: {config.brand?.whatsappDisplay}</span>
            </a>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: isDesktopLg ? 'center' : 'flex-start', gap: '0.85rem', width: isMobile ? '100%' : 'auto' }}>
              <button
                type="button"
                onClick={goVehiculos}
                style={{ ...primaryBtnStyle, width: isMobile ? '100%' : 'auto' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = PALETTE.ctaGreenHover; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = PALETTE.ctaGreen; }}
              >
                <Car size={16} /> {config.buttons?.vehiculoLabel}
              </button>
              <button
                type="button"
                onClick={goContenedores}
                style={{ ...primaryBtnStyle, width: isMobile ? '100%' : 'auto' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = PALETTE.ctaGreenHover; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = PALETTE.ctaGreen; }}
              >
                <Package size={16} /> {config.buttons?.contenedorLabel}
              </button>
            </div>
          </div>
        </section>

        {/* ===================================================================
            6. NUESTRA UBICACIÓN
           =================================================================== */}
        <section
          id="ubicacion"
          style={{
            background: PALETTE.surfaceSlate,
            padding: isDesktopLg ? '5.5rem 0' : '4rem 0',
            borderTop: `1px solid ${PALETTE.borderSubtle}`
          }}
        >
          <div style={{
            ...containerStyle,
            display: 'grid',
            gridTemplateColumns: isDesktopLg ? '5fr 7fr' : '1fr',
            gap: isDesktopLg ? '3rem' : '1.5rem',
            alignItems: 'center'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.9rem' }}>
              <div style={badgeStyle}>
                <MapPin size={15} color={PALETTE.primary} />
                <span>{config.ubicacion?.badge}</span>
              </div>
              <h2 style={{
                margin: 0,
                fontFamily: FONT_HEADING,
                fontSize: isDesktopLg ? '2.15rem' : '1.6rem',
                lineHeight: isDesktopLg ? '2.65rem' : '2rem',
                fontWeight: 700,
                color: PALETTE.primary
              }}>
                {config.ubicacion?.title}
              </h2>
            </div>

            <div style={{
              background: PALETTE.surface,
              border: `1px solid ${PALETTE.borderSubtle}`,
              borderRadius: '6px',
              padding: isDesktopLg ? '1.5rem' : '1.15rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'stretch',
              gap: '1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', flex: '1 1 260px' }}>
                  <MapPin size={20} color={PALETTE.secondary} style={{ flexShrink: 0, marginTop: '3px' }} />
                  <p style={{ margin: 0, fontSize: '0.96rem', lineHeight: '1.55rem', color: PALETTE.onSurface }}>
                    {config.ubicacion?.address}
                  </p>
                </div>
                <a
                  href={config.brand?.googleMapsUrl || 'https://www.google.com/maps/place/Tramitadora+de+Veh%C3%ADculos+San+Salvador+%26+Oficina+Jur%C3%ADdica/@13.7129575,-89.2116594,17z/data=!3m1!4b1!4m6!3m5!1s0x8f63318a1f60825b:0xb45507c00925eaf7!8m2!3d13.7129575!4d-89.2090845!16s%2Fg%2F11l28zmv09'}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ ...primaryBtnStyle, textDecoration: 'none', padding: '0.6rem 1.15rem', fontSize: '0.76rem' }}
                >
                  <MapIcon size={15} /> {config.ubicacion?.mapsButtonLabel || 'Abrir en Google Maps'}
                </a>
              </div>

              <div style={{
                width: '100%',
                height: isMobile ? '280px' : '340px',
                borderRadius: '6px',
                overflow: 'hidden',
                border: `1px solid ${PALETTE.borderIce}`
              }}>
                <iframe
                  title="Ubicación Tramitadora de Vehículos San Salvador & Oficina Jurídica"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3876.0827250426464!2d-89.2116594!3d13.7129575!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8f63318a1f60825b%3A0xb45507c00925eaf7!2sTramitadora%20de%20Veh%C3%ADculos%20San%20Salvador%20%26%20Oficina%20Jur%C3%ADdica!5e0!3m2!1ses!2ssv!4v1700000000000!5m2!1ses!2ssv"
                  width="100%"
                  height="100%"
                  style={{ border: 0, display: 'block' }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          FOOTER
         ===================================================================== */}
      <footer style={{
        background: PALETTE.primary,
        borderTop: '1px solid rgba(180, 203, 230, 0.22)',
        color: '#FFFFFF',
        padding: '2rem 0'
      }}>
        <div style={{
          ...containerStyle,
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'flex-start' : 'center',
          justifyContent: 'space-between',
          gap: '1.25rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
            <img
              src={config.images?.logoFooter || '/landing/stitch_img_6.png'}
              alt="Logo Tramitadora de Vehículos San Salvador"
              style={{ height: '54px', width: 'auto', objectFit: 'contain', flexShrink: 0 }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              <span style={{ fontFamily: FONT_HEADING, fontSize: '0.84rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#FFFFFF' }}>
                {config.brand?.name}
              </span>
              <span style={{ fontSize: '0.85rem', color: PALETTE.iceBlue }}>
                {config.brand?.footerTagline}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {[
                {
                  href: config.brand?.facebookUrl,
                  label: 'Facebook',
                  svg: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 9H16V6h-2.5C11.57 6 10 7.57 10 9.5V11H8v3h2v7h3v-7h2.4l.6-3H13v-1.5c0-.28.22-.5.5-.5z" /></svg>
                },
                {
                  href: config.brand?.instagramUrl,
                  label: 'Instagram',
                  svg: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
                },
                {
                  href: config.brand?.tiktokUrl,
                  label: 'TikTok',
                  svg: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.16z" /></svg>
                }
              ].map((soc) => (
                <a
                  key={soc.label}
                  href={soc.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={soc.label}
                  title={soc.label}
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '9999px',
                    background: PALETTE.secondary,
                    border: '1px solid rgba(180, 203, 230, 0.45)',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textDecoration: 'none'
                  }}
                >
                  {soc.svg}
                </a>
              ))}
            </div>
            <span style={{ fontSize: '0.82rem', color: PALETTE.iceBlue, fontWeight: 600 }}>
              WhatsApp: {config.brand?.whatsappDisplay}
            </span>
          </div>
        </div>
      </footer>

      {/* Editor en tiempo real de contenido e imágenes */}
      <LandingConfigEditor
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        config={config}
        onChangeConfig={setConfig}
        onResetDefaults={() => setConfig(DEFAULT_LANDING_CONFIG)}
      />
    </div>
  );
}
