import React from 'react';
import { FileText, Printer, X, MapPin, User, Anchor, Car } from 'lucide-react';

const QuoteDocumentModal = ({ quote, onClose }) => {
  if (!quote) return null;

  const { client, location, vehicles, rate, requirements } = quote;

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString('es-SV', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const quoteNumber = `COT-${Date.now().toString().slice(-6)}`;

  return (
    <div className="quote-modal-overlay" style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      backdropFilter: 'blur(5px)',
      zIndex: 9999,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '2rem'
    }}>
      {/* Styles for printing */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .quote-document-paper, .quote-document-paper * {
            visibility: visible;
          }
          .quote-document-paper {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: auto;
            margin: 0;
            padding: 20px;
            box-shadow: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Acciones flotantes */}
      <div className="no-print" style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', display: 'flex', gap: '1rem' }}>
        <button 
          onClick={handlePrint}
          style={{ background: '#3fb950', color: '#fff', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 6px rgba(0,0,0,0.2)' }}>
          <Printer size={20} />
          Imprimir / PDF
        </button>
        <button 
          onClick={onClose}
          style={{ background: 'var(--panel-bg)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', padding: '0.75rem 1.5rem', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 6px rgba(0,0,0,0.2)' }}>
          <X size={20} />
          Cerrar
        </button>
      </div>

      {/* Hoja de papel (Documento formal) */}
      <div className="quote-document-paper" style={{
        background: '#ffffff',
        color: '#1a1a1a',
        width: '100%',
        maxWidth: '850px',
        maxHeight: '90vh',
        overflowY: 'auto',
        borderRadius: '8px',
        boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
        padding: '3rem'
      }}>
        
        {/* Cabecera Comercial */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #333', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ margin: '0 0 0.5rem 0', color: '#0056b3', fontSize: '1.8rem', fontWeight: 800 }}>TRAMITADORA DE VEHÍCULOS</h1>
            <h2 style={{ margin: 0, color: '#333', fontSize: '1.2rem', fontWeight: 600 }}>SAN SALVADOR</h2>
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem', color: '#555' }}>Ley Especial de Menaje de Casa</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#333', fontSize: '1.4rem' }}>COTIZACIÓN</h3>
            <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem', fontWeight: 'bold' }}>Nº {quoteNumber}</p>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#666' }}>{currentDate}</p>
          </div>
        </div>

        {/* Sección de Cliente y Origen */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
          <div style={{ background: '#f8f9fa', padding: '1.5rem', borderRadius: '8px', border: '1px solid #e9ecef' }}>
            <h4 style={{ margin: '0 0 1rem 0', color: '#0056b3', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={18} /> Datos del Cliente
            </h4>
            <p style={{ margin: '0 0 0.5rem 0', fontWeight: 'bold', fontSize: '1.1rem' }}>{client.clientName || 'Cliente No Especificado'}</p>
            {client.dui && <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem' }}>DUI: {client.dui}</p>}
            {client.telefono && <p style={{ margin: '0', fontSize: '0.95rem' }}>Teléfono: {client.telefono}</p>}
          </div>

          <div style={{ background: '#f8f9fa', padding: '1.5rem', borderRadius: '8px', border: '1px solid #e9ecef' }}>
            <h4 style={{ margin: '0 0 1rem 0', color: '#0056b3', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={18} /> Ubicación de Origen
            </h4>
            <p style={{ margin: '0 0 0.5rem 0', fontWeight: 'bold', fontSize: '1.1rem' }}>{location.city}, {location.state}</p>
            <p style={{ margin: '0', fontSize: '0.95rem' }}>Código Postal: {location.zipCode}</p>
          </div>
        </div>

        {/* Sección de Vehículos */}
        <div style={{ marginBottom: '2.5rem' }}>
          <h4 style={{ margin: '0 0 1rem 0', color: '#0056b3', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid #e9ecef', paddingBottom: '0.5rem' }}>
            <Car size={18} /> Vehículos a Transportar
          </h4>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
            <thead>
              <tr style={{ background: '#f1f3f5', color: '#333' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Vehículo</th>
                <th style={{ padding: '0.75rem', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>Medidas (Largo x Alto)</th>
                <th style={{ padding: '0.75rem', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>Defensa Extra</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v, i) => (
                <tr key={v.id || i} style={{ borderBottom: '1px solid #e9ecef' }}>
                  <td style={{ padding: '0.75rem', fontWeight: 500 }}>
                    {v.anio} {v.marca} {v.modelo} {v.trim ? `(${v.trim})` : ''}
                  </td>
                  <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                    {v.largo}m x {v.alto}m
                  </td>
                  <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                    {v.defensa ? 'Sí (+30cm)' : 'No'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#e8f4f8', borderRadius: '6px', borderLeft: '4px solid #0056b3' }}>
            <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: '#0056b3' }}>
              Espacio Logístico Requerido: {requirements.contenedoresReq}
            </p>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: '#333' }}>
              Longitud Total Calculada: {requirements.espacioSol}
            </p>
          </div>
        </div>

        {/* Sección de Logística y Ruta */}
        <div style={{ marginBottom: '2.5rem' }}>
          <h4 style={{ margin: '0 0 1rem 0', color: '#0056b3', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid #e9ecef', paddingBottom: '0.5rem' }}>
            <Anchor size={18} /> Propuesta de Transporte Marítimo
          </h4>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1rem' }}>
            <div>
              <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: '#666' }}>Puerto de Salida (USA)</p>
              <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold' }}>{rate.originName} ({rate.originUnlocode})</p>
            </div>
            <div>
              <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: '#666' }}>Puerto de Destino (C.A.)</p>
              <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold' }}>{rate.destName} ({rate.destUnlocode})</p>
            </div>
            <div>
              <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: '#666' }}>Naviera</p>
              <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold' }}>{rate.carrier}</p>
            </div>
            <div>
              <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: '#666' }}>Distancia al Puerto</p>
              <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold' }}>{rate.originDistance ? `${Math.round(rate.originDistance)} millas` : 'No especificada'}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ borderTop: '2px solid #333', paddingTop: '1.5rem', marginTop: '3rem', textAlign: 'center', color: '#666', fontSize: '0.85rem' }}>
          <p style={{ margin: '0 0 0.25rem 0' }}>Esta cotización es de carácter informativo y los tiempos de tránsito son estimados según disponibilidad de la naviera.</p>
          <p style={{ margin: 0 }}>Para continuar con el trámite bajo la Ley Especial de Menaje de Casa, por favor contáctenos.</p>
        </div>

      </div>
    </div>
  );
};

export default QuoteDocumentModal;
