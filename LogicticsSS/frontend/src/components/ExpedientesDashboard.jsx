import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect } from 'react';
import { FolderOpen, FileText, Upload, Plus, ChevronLeft, Clock, CheckCircle2, Circle } from 'lucide-react';

const ExpedientesDashboard = () => {
  const [expedientes, setExpedientes] = useState([]);
  const [selectedExpediente, setSelectedExpediente] = useState(null);
  const [activeTab, setActiveTab] = useState('resumen');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExpedientes();
  }, []);

  const fetchExpedientes = () => {
    setLoading(true);
    fetch(`${API_BASE_URL}/api/v1/expedientes`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setExpedientes(data.data);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const loadExpedienteDetails = (id) => {
    setLoading(true);
    fetch(`${API_BASE_URL}/api/v1/expedientes/${id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setSelectedExpediente(data.data);
          setActiveTab('resumen');
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  if (loading && expedientes.length === 0) return <div style={{ padding: '20px', color: 'white' }}>Cargando expedientes...</div>;

  // Vista de Detalles
  if (selectedExpediente) {
    const e = selectedExpediente;
    return (
      <div style={{ padding: '20px', height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
          <button 
            onClick={() => setSelectedExpediente(null)} 
            style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)', padding: '8px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <ChevronLeft size={18} />
          </button>
          <div>
            <h2 style={{ margin: 0, color: 'var(--text-primary)' }}>{e.numero_expediente}</h2>
            <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{e.tipo_expediente_nombre} - Estado: <strong style={{ color: e.estado === 'ABIERTO' ? '#3fb950' : 'var(--text-secondary)' }}>{e.estado}</strong></span>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '10px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', marginBottom: '20px' }}>
          {['resumen', 'documentos', 'archivos', 'tareas', 'timeline'].map(tab => (
            <button 
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{ 
                background: activeTab === tab ? 'var(--accent-color)' : 'transparent', 
                border: 'none', 
                color: activeTab === tab ? '#fff' : 'var(--text-secondary)', 
                padding: '8px 15px', 
                borderRadius: '6px', 
                cursor: 'pointer',
                fontWeight: activeTab === tab ? 'bold' : 'normal',
                textTransform: 'capitalize'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Contenido de Tabs */}
        <div style={{ flex: 1 }}>
          {activeTab === 'resumen' && (
            <div style={{ background: 'var(--panel-bg)', padding: '20px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <h3 style={{ color: 'var(--text-primary)', marginTop: 0 }}>Resumen del Expediente</h3>
              <p style={{ color: 'var(--text-secondary)' }}><strong>Descripción:</strong> {e.descripcion || 'Sin descripción'}</p>
              <p style={{ color: 'var(--text-secondary)' }}><strong>Documentos Requeridos:</strong> {e.documentos?.length || 0}</p>
              <p style={{ color: 'var(--text-secondary)' }}><strong>Tareas Pendientes:</strong> {e.tareas?.filter(t => t.estado !== 'COMPLETADA').length || 0}</p>
            </div>
          )}

          {activeTab === 'documentos' && (
            <div>
               <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '15px' }}>
                  {e.documentos?.map(doc => {
                    // Find thumbnails for this document
                    const thumbs = e.archivos?.filter(a => a.expediente_documento_id === doc.id) || [];
                    
                    return (
                      <div key={doc.id} style={{ background: 'var(--panel-bg)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                          <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>{doc.tipo_doc_nombre}</h4>
                          <span style={{ fontSize: '12px', padding: '3px 6px', borderRadius: '4px', background: doc.estado === 'RECIBIDO' ? 'rgba(35,134,54,0.2)' : 'rgba(255,255,255,0.1)', color: doc.estado === 'RECIBIDO' ? '#3fb950' : 'var(--text-secondary)' }}>
                            {doc.estado}
                          </span>
                        </div>
                        
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', overflowX: 'auto', paddingBottom: '5px' }}>
                          {thumbs.map(thumb => (
                            <div key={thumb.id} style={{ width: '60px', height: '60px', borderRadius: '4px', overflow: 'hidden', border: '1px solid #333', flexShrink: 0, background: '#111' }}>
                              <img src={`${API_BASE_URL}/api/v1/expedientes/archivos/${thumb.id}/thumbnail`} alt="thumb" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(ev) => ev.target.style.display = 'none'} />
                            </div>
                          ))}
                          {thumbs.length === 0 && (
                            <div style={{ width: '60px', height: '60px', borderRadius: '4px', border: '1px dashed #555', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555' }}>
                              <FileText size={20} />
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                          <button style={{ flex: 1, background: '#0d1117', border: '1px solid var(--border-color)', color: 'var(--text-primary)', padding: '6px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                            Subir Archivo
                          </button>
                        </div>
                      </div>
                    )
                  })}
               </div>
            </div>
          )}

          {activeTab === 'archivos' && (
            <div style={{ background: 'var(--panel-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', color: 'var(--text-primary)' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.05)', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '12px 15px' }}>Nombre Original</th>
                    <th style={{ padding: '12px 15px' }}>Tipo</th>
                    <th style={{ padding: '12px 15px' }}>Tamaño</th>
                    <th style={{ padding: '12px 15px' }}>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {e.archivos?.map(a => (
                    <tr key={a.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 15px' }}>
                        <a href={`${API_BASE_URL}/api/v1/expedientes/archivos/${a.id}/descargar`} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-color)', textDecoration: 'none' }}>
                          {a.nombre_original}
                        </a>
                      </td>
                      <td style={{ padding: '12px 15px', color: 'var(--text-secondary)' }}>{a.extension}</td>
                      <td style={{ padding: '12px 15px', color: 'var(--text-secondary)' }}>{(a.tamano_bytes / 1024).toFixed(1)} KB</td>
                      <td style={{ padding: '12px 15px', color: 'var(--text-secondary)' }}>{new Date(a.fecha_creacion).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {(!e.archivos || e.archivos.length === 0) && (
                    <tr><td colSpan="4" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>No hay archivos físicos</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'tareas' && (
             <div style={{ background: 'var(--panel-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', padding: '20px', color: 'var(--text-secondary)' }}>
                {e.tareas?.length > 0 ? (
                  <ul style={{ paddingLeft: '20px' }}>
                    {e.tareas.map(t => (
                      <li key={t.id} style={{ marginBottom: '10px', color: t.estado === 'COMPLETADA' ? '#3fb950' : 'var(--text-primary)' }}>
                        <strong>{t.titulo}</strong> - {t.estado}
                      </li>
                    ))}
                  </ul>
                ) : 'No hay tareas asociadas a este expediente'}
             </div>
          )}

          {activeTab === 'timeline' && (
             <div style={{ background: 'var(--panel-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', padding: '20px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', position: 'relative' }}>
                  {e.timeline?.map((ev, i) => (
                    <div key={ev.id} style={{ display: 'flex', gap: '15px' }}>
                      <div style={{ width: '150px', color: 'var(--text-secondary)', fontSize: '12px', paddingTop: '2px' }}>
                        {new Date(ev.fecha_creacion).toLocaleString()}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-color)', zIndex: 2 }}></div>
                        {i !== e.timeline.length - 1 && <div style={{ width: '2px', height: '100%', background: 'var(--border-color)', marginTop: '5px' }}></div>}
                      </div>
                      <div style={{ flex: 1, paddingBottom: '20px' }}>
                        <h5 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>{ev.tipo_evento.replace(/_/g, ' ')}</h5>
                        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '13px' }}>{ev.descripcion}</p>
                      </div>
                    </div>
                  ))}
                </div>
             </div>
          )}
        </div>
      </div>
    );
  }

  // Listado Principal
  return (
    <div style={{ padding: '20px', height: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ color: 'var(--text-primary)', margin: 0 }}>Expedientes</h2>
        <button style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'var(--accent-color)', border: 'none', color: '#fff', padding: '8px 15px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
          <Plus size={16} /> Nuevo Expediente
        </button>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
        {expedientes.map(exp => (
          <div 
            key={exp.id} 
            onClick={() => loadExpedienteDetails(exp.id)}
            style={{ 
              background: 'var(--panel-bg)', 
              borderRadius: '8px', 
              border: '1px solid var(--border-color)', 
              padding: '20px',
              cursor: 'pointer',
              transition: 'transform 0.2s, border-color 0.2s'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent-color)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.transform = 'translateY(0)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <FolderOpen color="var(--accent-color)" size={24} />
                <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{exp.numero_expediente}</h3>
              </div>
              <span style={{ fontSize: '12px', padding: '4px 8px', borderRadius: '12px', background: exp.estado === 'ABIERTO' ? 'rgba(35,134,54,0.2)' : 'rgba(255,255,255,0.1)', color: exp.estado === 'ABIERTO' ? '#3fb950' : 'var(--text-secondary)' }}>
                {exp.estado}
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: '0 0 15px 0' }}>{exp.tipo_expediente_nombre}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '12px' }}>
              <span>{new Date(exp.fecha_creacion).toLocaleDateString()}</span>
              <span>{exp.descripcion || 'Sin descripción'}</span>
            </div>
          </div>
        ))}
        {expedientes.length === 0 && !loading && (
          <div style={{ color: 'var(--text-secondary)' }}>No hay expedientes registrados.</div>
        )}
      </div>
    </div>
  );
};

export default ExpedientesDashboard;
