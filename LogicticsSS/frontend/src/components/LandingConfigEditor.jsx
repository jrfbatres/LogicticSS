import { API_BASE_URL } from '../config/api';
import React, { useState } from 'react';
import { X, Upload, Save, RotateCcw, Image as ImageIcon, Type, Globe, Check, Loader2 } from 'lucide-react';

const API_BASE = `${API_BASE_URL}/api/v1/landing-config`;

export default function LandingConfigEditor({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  onResetDefaults
}) {
  const [activeTab, setActiveTab] = useState('imagenes'); // 'imagenes' | 'textos' | 'marca'
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [uploadingKey, setUploadingKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !config) return null;

  const updatePath = (section, key, value) => {
    onChangeConfig({
      ...config,
      [section]: {
        ...config[section],
        [key]: value
      }
    });
    setSavedOk(false);
  };

  const updateServiceItem = (idx, text) => {
    const items = (config.servicios?.items || []).map((item, i) =>
      i === idx ? { ...item, text } : item
    );
    updatePath('servicios', 'items', items);
  };

  const handleImageUpload = async (imageKey, file) => {
    if (!file) return;
    setUploadingKey(imageKey);
    setErrorMsg('');
    try {
      const formData = new FormData();
      formData.append('image', file);
      const token = localStorage.getItem('tss_admin_jwt') || '';
      const res = await fetch(`${API_BASE}/upload-image`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.url) {
        throw new Error(json.error || 'No se pudo subir la imagen');
      }
      updatePath('images', imageKey, json.url);
    } catch (err) {
      setErrorMsg(err.message || 'Error subiendo la imagen');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      const token = localStorage.getItem('tss_admin_jwt') || '';
      const res = await fetch(API_BASE, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ config })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Error guardando cambios');
      }
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 3000);
    } catch (err) {
      setErrorMsg(err.message || 'Error guardando en servidor');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '0.52rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid #C5C6D1',
    background: '#FFFFFF',
    color: '#191C1E',
    fontSize: '0.84rem',
    fontFamily: "'Open Sans', sans-serif",
    boxSizing: 'border-box',
    outline: 'none'
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#022054',
    fontFamily: "'Montserrat', sans-serif",
    marginBottom: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.3px'
  };

  const imageFields = [
    { key: 'logoHeader', label: 'Logo del Encabezado' },
    { key: 'heroBackground', label: 'Fondo de Portada (Inicio)' },
    { key: 'beneficioBackground', label: 'Fondo de Beneficio Principal' },
    { key: 'serviciosCollage', label: 'Imagen / Collage de Servicios' },
    { key: 'contactoBackground', label: 'Fondo de Nosotros te Ayudamos' },
    { key: 'logoFooter', label: 'Logo del Pie de Página (Blanco)' }
  ];

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      right: 0,
      bottom: 0,
      width: 'min(440px, 100vw)',
      background: '#F8FAFC',
      borderLeft: '2px solid #022054',
      boxShadow: '-10px 0 36px rgba(2, 32, 84, 0.22)',
      zIndex: 2000,
      display: 'flex',
      flexDirection: 'column',
      fontFamily: "'Open Sans', sans-serif"
    }}>
      {/* Header del Editor */}
      <div style={{
        background: '#022054',
        color: '#FFFFFF',
        padding: '0.9rem 1.1rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem'
      }}>
        <div>
          <div style={{ fontFamily: "'Montserrat', sans-serif", fontWeight: 700, fontSize: '0.95rem' }}>
            Editor en Tiempo Real
          </div>
          <div style={{ fontSize: '0.74rem', color: '#B4CBE6' }}>
            Cambia textos e imágenes y míralo al instante
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Cerrar editor"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '9999px',
            border: '1px solid rgba(180, 203, 230, 0.45)',
            background: 'rgba(255,255,255,0.1)',
            color: '#FFFFFF',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Tabs del Editor */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: '4px',
        padding: '0.6rem 0.75rem',
        background: '#FFFFFF',
        borderBottom: '1px solid #C5C6D1'
      }}>
        {[
          { key: 'imagenes', label: 'Imágenes', icon: ImageIcon },
          { key: 'textos', label: 'Textos', icon: Type },
          { key: 'marca', label: 'Marca / Redes', icon: Globe }
        ].map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                padding: '0.45rem 0.35rem',
                borderRadius: '6px',
                border: active ? '1px solid #022054' : '1px solid transparent',
                background: active ? '#EBF1FF' : 'transparent',
                color: active ? '#022054' : '#444749',
                fontFamily: "'Montserrat', sans-serif",
                fontWeight: 700,
                fontSize: '0.74rem',
                cursor: 'pointer'
              }}
            >
              <Icon size={14} /> {label}
            </button>
          );
        })}
      </div>

      {/* Contenido scrollable */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        {errorMsg && (
          <div style={{ padding: '0.6rem 0.75rem', borderRadius: '6px', background: '#FEE2E2', color: '#BA1A1A', fontSize: '0.8rem', fontWeight: 600 }}>
            {errorMsg}
          </div>
        )}

        {activeTab === 'imagenes' && imageFields.map((f) => (
          <div key={f.key} style={{ background: '#FFFFFF', border: '1px solid #C5C6D1', borderRadius: '8px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={labelStyle}>{f.label}</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{
                width: '76px',
                height: '52px',
                borderRadius: '6px',
                border: '1px solid #B4CBE6',
                background: f.key === 'logoFooter' ? '#022054' : '#F8FAFC',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <img
                  src={config.images?.[f.key] || ''}
                  alt={f.label}
                  style={{ width: '100%', height: '100%', objectFit: f.key.includes('logo') ? 'contain' : 'cover' }}
                />
              </div>
              <label style={{
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '0.5rem 0.7rem',
                borderRadius: '9999px',
                background: '#EBF1FF',
                border: '1px solid #2865AF',
                color: '#022054',
                fontFamily: "'Montserrat', sans-serif",
                fontWeight: 700,
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}>
                {uploadingKey === f.key ? <Loader2 size={14} className="spin-animation" /> : <Upload size={14} />}
                <span>{uploadingKey === f.key ? 'Subiendo...' : 'Subir archivo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleImageUpload(f.key, e.target.files?.[0])}
                />
              </label>
            </div>
            <input
              type="text"
              value={config.images?.[f.key] || ''}
              onChange={(e) => updatePath('images', f.key, e.target.value)}
              placeholder="URL o ruta de imagen"
              style={inputStyle}
            />
          </div>
        ))}

        {activeTab === 'textos' && (
          <>
            <div style={{ background: '#FFFFFF', border: '1px solid #C5C6D1', borderRadius: '8px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <div style={{ ...labelStyle, color: '#2865AF' }}>1. Portada (Inicio)</div>
              <div>
                <label style={labelStyle}>Etiqueta superior</label>
                <input style={inputStyle} value={config.hero?.badge || ''} onChange={(e) => updatePath('hero', 'badge', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Título principal</label>
                <textarea rows={2} style={inputStyle} value={config.hero?.title || ''} onChange={(e) => updatePath('hero', 'title', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Descripción</label>
                <textarea rows={3} style={inputStyle} value={config.hero?.subtitle || ''} onChange={(e) => updatePath('hero', 'subtitle', e.target.value)} />
              </div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #C5C6D1', borderRadius: '8px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <div style={{ ...labelStyle, color: '#2865AF' }}>2. Beneficio Principal</div>
              <div>
                <label style={labelStyle}>Etiqueta</label>
                <input style={inputStyle} value={config.beneficio?.badge || ''} onChange={(e) => updatePath('beneficio', 'badge', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Título</label>
                <textarea rows={2} style={inputStyle} value={config.beneficio?.title || ''} onChange={(e) => updatePath('beneficio', 'title', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Párrafo 1</label>
                <textarea rows={2} style={inputStyle} value={config.beneficio?.paragraph1 || ''} onChange={(e) => updatePath('beneficio', 'paragraph1', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Párrafo 2</label>
                <textarea rows={2} style={inputStyle} value={config.beneficio?.paragraph2 || ''} onChange={(e) => updatePath('beneficio', 'paragraph2', e.target.value)} />
              </div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #C5C6D1', borderRadius: '8px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <div style={{ ...labelStyle, color: '#2865AF' }}>3. Nuestros Servicios</div>
              <div>
                <label style={labelStyle}>Título</label>
                <input style={inputStyle} value={config.servicios?.title || ''} onChange={(e) => updatePath('servicios', 'title', e.target.value)} />
              </div>
              {(config.servicios?.items || []).map((item, idx) => (
                <div key={idx}>
                  <label style={labelStyle}>Servicio {idx + 1}</label>
                  <input style={inputStyle} value={item.text} onChange={(e) => updateServiceItem(idx, e.target.value)} />
                </div>
              ))}
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #C5C6D1', borderRadius: '8px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <div style={{ ...labelStyle, color: '#2865AF' }}>4. Conócenos</div>
              <div>
                <label style={labelStyle}>Título</label>
                <textarea rows={2} style={inputStyle} value={config.conocenos?.title || ''} onChange={(e) => updatePath('conocenos', 'title', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Párrafo 1</label>
                <textarea rows={3} style={inputStyle} value={config.conocenos?.paragraph1 || ''} onChange={(e) => updatePath('conocenos', 'paragraph1', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Párrafo 2</label>
                <textarea rows={2} style={inputStyle} value={config.conocenos?.paragraph2 || ''} onChange={(e) => updatePath('conocenos', 'paragraph2', e.target.value)} />
              </div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #C5C6D1', borderRadius: '8px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <div style={{ ...labelStyle, color: '#2865AF' }}>5. Contacto y Ubicación</div>
              <div>
                <label style={labelStyle}>Título Contacto</label>
                <input style={inputStyle} value={config.contacto?.title || ''} onChange={(e) => updatePath('contacto', 'title', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Texto Contacto 1</label>
                <textarea rows={2} style={inputStyle} value={config.contacto?.paragraph1 || ''} onChange={(e) => updatePath('contacto', 'paragraph1', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Texto Contacto 2</label>
                <input style={inputStyle} value={config.contacto?.paragraph2 || ''} onChange={(e) => updatePath('contacto', 'paragraph2', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Título Ubicación</label>
                <textarea rows={2} style={inputStyle} value={config.ubicacion?.title || ''} onChange={(e) => updatePath('ubicacion', 'title', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Dirección</label>
                <textarea rows={2} style={inputStyle} value={config.ubicacion?.address || ''} onChange={(e) => updatePath('ubicacion', 'address', e.target.value)} />
              </div>
            </div>
          </>
        )}

        {activeTab === 'marca' && (
          <div style={{ background: '#FFFFFF', border: '1px solid #C5C6D1', borderRadius: '8px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div>
              <label style={labelStyle}>Nombre de la empresa</label>
              <input style={inputStyle} value={config.brand?.name || ''} onChange={(e) => updatePath('brand', 'name', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Eslogan del footer</label>
              <input style={inputStyle} value={config.brand?.footerTagline || ''} onChange={(e) => updatePath('brand', 'footerTagline', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Botón Vehículo</label>
              <input style={inputStyle} value={config.buttons?.vehiculoLabel || ''} onChange={(e) => updatePath('buttons', 'vehiculoLabel', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Botón Contenedor</label>
              <input style={inputStyle} value={config.buttons?.contenedorLabel || ''} onChange={(e) => updatePath('buttons', 'contenedorLabel', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>WhatsApp (solo dígitos, ej. 50368469277)</label>
              <input style={inputStyle} value={config.brand?.whatsappNumber || ''} onChange={(e) => updatePath('brand', 'whatsappNumber', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>WhatsApp visible</label>
              <input style={inputStyle} value={config.brand?.whatsappDisplay || ''} onChange={(e) => updatePath('brand', 'whatsappDisplay', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Enlace Google Maps</label>
              <input style={inputStyle} value={config.brand?.googleMapsUrl || ''} onChange={(e) => updatePath('brand', 'googleMapsUrl', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Facebook URL</label>
              <input style={inputStyle} value={config.brand?.facebookUrl || ''} onChange={(e) => updatePath('brand', 'facebookUrl', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Instagram URL</label>
              <input style={inputStyle} value={config.brand?.instagramUrl || ''} onChange={(e) => updatePath('brand', 'instagramUrl', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>TikTok URL</label>
              <input style={inputStyle} value={config.brand?.tiktokUrl || ''} onChange={(e) => updatePath('brand', 'tiktokUrl', e.target.value)} />
            </div>
          </div>
        )}
      </div>

      {/* Footer de acciones */}
      <div style={{
        padding: '0.8rem 1rem',
        background: '#FFFFFF',
        borderTop: '1px solid #C5C6D1',
        display: 'flex',
        alignItems: 'center',
        gap: '0.55rem'
      }}>
        <button
          type="button"
          onClick={onResetDefaults}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.6rem 0.85rem',
            borderRadius: '9999px',
            border: '1px solid #C5C6D1',
            background: '#FFFFFF',
            color: '#444749',
            fontFamily: "'Montserrat', sans-serif",
            fontWeight: 700,
            fontSize: '0.76rem',
            cursor: 'pointer'
          }}
        >
          <RotateCcw size={14} /> Restaurar
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{
            flex: 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            padding: '0.62rem 1rem',
            borderRadius: '9999px',
            border: 'none',
            background: savedOk ? '#1B5E20' : '#009929',
            color: '#FFFFFF',
            fontFamily: "'Montserrat', sans-serif",
            fontWeight: 700,
            fontSize: '0.82rem',
            cursor: saving ? 'wait' : 'pointer'
          }}
        >
          {saving ? <Loader2 size={15} className="spin-animation" /> : (savedOk ? <Check size={15} /> : <Save size={15} />)}
          <span>{saving ? 'Guardando...' : (savedOk ? '¡Cambios guardados!' : 'Guardar cambios')}</span>
        </button>
      </div>
    </div>
  );
}
