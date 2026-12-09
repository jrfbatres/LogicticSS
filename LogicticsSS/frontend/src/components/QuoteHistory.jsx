import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect } from 'react';
import { Clock, Phone, MapPin, CheckCircle, Circle, Loader2, MessageCircle, Trash2, Edit2, X } from 'lucide-react';

const QuoteHistory = () => {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingQuote, setEditingQuote] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchQuotes = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/quotes/menaje`);
      const json = await response.json();
      if (json.success) {
        setQuotes(json.data);
      }
    } catch (error) {
      console.error('Error fetching quotes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotes();
  }, []);

  const toggleSeguimiento = async (id, currentState) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/quotes/menaje/${id}/seguimiento`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seguimiento: !currentState })
      });
      const json = await response.json();
      if (json.success) {
        setQuotes(prev => prev.map(q => q.id === id ? { ...q, seguimiento: !currentState } : q));
      }
    } catch (error) {
      console.error('Error toggling seguimiento:', error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas ocultar esta cotización? (Podrás restaurarla desde la base de datos)')) {
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/quotes/menaje/${id}`, {
          method: 'DELETE'
        });
        const json = await response.json();
        if (json.success) {
          setQuotes(prev => prev.filter(q => q.id !== id));
        }
      } catch (error) {
        console.error('Error deleting quote:', error);
      }
    }
  };

  const handleSaveEdit = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/quotes/menaje/${editingQuote.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingQuote)
      });
      const json = await response.json();
      if (json.success) {
        setQuotes(prev => prev.map(q => q.id === editingQuote.id ? json.data : q));
        setEditingQuote(null);
      } else {
        alert(json.error || 'Error al actualizar');
      }
    } catch (error) {
      console.error('Error saving quote edit:', error);
      alert('Error de red al actualizar');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        <Loader2 size={32} className="spin-animation" />
        <span style={{ marginLeft: '10px' }}>Cargando histórico...</span>
      </div>
    );
  }

  if (quotes.length === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-secondary)', flexDirection: 'column' }}>
        <Clock size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
        <h3>No hay cotizaciones registradas</h3>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', height: '100%', overflowY: 'auto', background: 'var(--bg-color)' }}>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: 0, marginBottom: '2rem', color: 'var(--text-primary)' }}>
        <Clock size={24} color="var(--accent-color)" />
        Histórico de Solicitudes
      </h2>

      <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
        {quotes.map(quote => (
          <div key={quote.id || quote.dui} style={{ background: 'var(--panel-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
            
            {/* Cabecera del Card */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{quote.nombre}</h3>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {quote.dui && (
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', background: 'var(--bg-color)', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                      DUI: {quote.dui}
                    </span>
                  )}
                  {quote.estatus_migratorio && (
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', background: 'var(--bg-color)', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                      {quote.estatus_migratorio}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  onClick={() => toggleSeguimiento(quote.id, quote.seguimiento)}
                  title={quote.seguimiento ? "Marcar como pendiente" : "Marcar como contactado"}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: quote.seguimiento ? '#3fb950' : 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: '0.7rem', gap: '4px' }}>
                  {quote.seguimiento ? <CheckCircle size={24} /> : <Circle size={24} />}
                  {quote.seguimiento ? 'Contactado' : 'Pendiente'}
                </button>
                <button
                  onClick={() => {
                    const dateStr = quote.fecha_cotizacion ? new Date(quote.fecha_cotizacion).toISOString().split('T')[0] : '';
                    setEditingQuote({...quote, fecha_cotizacion: dateStr});
                  }}
                  title="Editar"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#3b82f6', display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: '0.7rem', gap: '4px' }}>
                  <Edit2 size={24} />
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(quote.id)}
                  title="Eliminar (ocultar)"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: '0.7rem', gap: '4px' }}>
                  <Trash2 size={24} />
                  Ocultar
                </button>
              </div>
            </div>

            {/* Datos de contacto y ubicación */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              {quote.telefono && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Phone size={14} /> {quote.telefono}
                  <a 
                    href={`https://wa.me/${quote.telefono.replace(/\D/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    title="Chatear en WhatsApp"
                    style={{ display: 'flex', alignItems: 'center', color: '#25D366', textDecoration: 'none', marginLeft: 'auto', background: 'rgba(37, 211, 102, 0.1)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', gap: '4px', fontWeight: 'bold' }}>
                    <MessageCircle size={14} /> Chatear
                  </a>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={14} /> {quote.ciudad}, {quote.estado} {quote.zip}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={14} /> {new Date(quote.fecha_cotizacion).toLocaleString()}
              </div>
            </div>

            {/* Vehículos y Contenedores */}
            <div style={{ background: 'rgba(0,0,0,0.05)', borderRadius: '8px', padding: '1rem', marginTop: 'auto' }}>
              <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--accent-color)', marginBottom: '0.5rem' }}>
                Requerimientos
              </div>
              
              {quote.tipo_contenedor && (
                <div style={{ fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--accent-color)', fontWeight: 500 }}>
                  <strong>Contenedor Deseado:</strong> {quote.tipo_contenedor === '20 o 40' ? "20' o 40'" : quote.tipo_contenedor + "'"}
                </div>
              )}
              {quote.contenedores && (
                <div style={{ fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  <strong>Contenedores:</strong> {quote.contenedores}
                </div>
              )}
              
              {quote.espacio_solicitado && (
                <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
                  <strong>Espacio:</strong> {quote.espacio_solicitado}
                </div>
              )}

              {quote.vehiculos && quote.vehiculos.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <strong style={{ fontSize: '0.85rem' }}>Vehículos ({quote.vehiculos.length}):</strong>
                  {quote.vehiculos.map((v, i) => (
                    <div key={i} style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', paddingLeft: '0.5rem', borderLeft: '2px solid var(--border-color)' }}>
                      {v.anio} {v.marca} {v.modelo} (L: {v.largo}, A: {v.alto}) {v.defensa ? '[Con Defensa]' : ''}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        ))}
      </div>

      {/* MODAL DE EDICIÓN */}
      {editingQuote && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--accent-color)', borderRadius: '12px', padding: '2rem', width: '90%', maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Edit2 size={24} color="var(--accent-color)"/> Editar Cotización
              </h2>
              <button onClick={() => setEditingQuote(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                <X size={24} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Fecha de Cotización</label>
                  <input type="date" value={editingQuote.fecha_cotizacion || ''} onChange={e => setEditingQuote({...editingQuote, fecha_cotizacion: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Nombre Completo</label>
                  <input type="text" value={editingQuote.nombre || ''} onChange={e => setEditingQuote({...editingQuote, nombre: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Teléfono</label>
                  <input type="text" value={editingQuote.telefono || ''} onChange={e => setEditingQuote({...editingQuote, telefono: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>DUI</label>
                  <input type="text" value={editingQuote.dui || ''} onChange={e => setEditingQuote({...editingQuote, dui: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Estatus Migratorio</label>
                  <input type="text" value={editingQuote.estatus_migratorio || ''} onChange={e => setEditingQuote({...editingQuote, estatus_migratorio: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Ubicación Actual</label>
                  <input type="text" value={editingQuote.ubicacion_actual || ''} onChange={e => setEditingQuote({...editingQuote, ubicacion_actual: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>¿Desea contenedor de 20 o 40?</label>
                  <select 
                    value={editingQuote.tipo_contenedor || ''} 
                    onChange={e => setEditingQuote({...editingQuote, tipo_contenedor: e.target.value})} 
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }}
                  >
                    <option value="">Seleccione...</option>
                    <option value="20">Contenedor de 20'</option>
                    <option value="40">Contenedor de 40'</option>
                    <option value="20 o 40">20' o 40' (Indiferente)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Contacto Alterno Nombre</label>
                  <input type="text" value={editingQuote.contacto_alterno_nombre || ''} onChange={e => setEditingQuote({...editingQuote, contacto_alterno_nombre: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Contacto Alterno Teléfono</label>
                  <input type="text" value={editingQuote.contacto_alterno_telefono || ''} onChange={e => setEditingQuote({...editingQuote, contacto_alterno_telefono: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Ciudad Origen</label>
                  <input type="text" value={editingQuote.ciudad || ''} onChange={e => setEditingQuote({...editingQuote, ciudad: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Estado Origen</label>
                  <input type="text" value={editingQuote.estado || ''} onChange={e => setEditingQuote({...editingQuote, estado: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>ZIP Origen</label>
                  <input type="text" value={editingQuote.zip || ''} onChange={e => setEditingQuote({...editingQuote, zip: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }} />
                </div>
              </div>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2.5rem', gap: '1rem' }}>
              <button 
                onClick={() => setEditingQuote(null)}
                style={{ background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '0.75rem 1.5rem', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                Cancelar
              </button>
              <button 
                onClick={handleSaveEdit}
                disabled={isSaving}
                style={{ background: 'var(--accent-color)', color: '#fff', border: 'none', padding: '0.75rem 2rem', borderRadius: '8px', fontWeight: 'bold', cursor: isSaving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: isSaving ? 0.7 : 1 }}>
                {isSaving ? <Loader2 size={18} className="spin-animation"/> : null}
                {isSaving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuoteHistory;
