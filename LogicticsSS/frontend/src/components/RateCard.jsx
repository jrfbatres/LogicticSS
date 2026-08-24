import React, { useState } from 'react';
import RateBreakdown from './RateBreakdown';
import { Clock, Info } from 'lucide-react';

const RateCard = ({ rate }) => {
  const [showBreakdown, setShowBreakdown] = useState(false);

  const containers = rate.containerSpecifications?.map(c => c.sizeAndType).join(', ') || '40HC';
  const validTo = rate.validTo ? new Date(rate.validTo).toLocaleDateString() : 'N/A';
  
  // Use calculated total if available, otherwise just freight
  const totalPrice = rate.calculatedTotalUSD || rate.freightAmountConverted?.amount || 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%' }}>
      {/* Cabecera: Naviera y Precio */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {rate.carrier}
            {rate.source === 'MSC_MOCK' && (
              <span style={{ fontSize: '0.65rem', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '2px 6px', borderRadius: '4px', border: '1px solid #ef4444' }}>MOCK</span>
            )}
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Equipo: {containers}</span>
        </div>
        
        <div style={{ textAlign: 'right' }}>
          {rate.isOffline ? (
            <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#fbbf24' }}>Offline (N/A)</h2>
          ) : (
            <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--text-primary)' }}>${totalPrice.toFixed(2)} USD</h2>
          )}
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {rate.isOffline ? 'Ruta Disponible / Sin Precio' : 'Costo Total Estimado'}
          </span>
        </div>
      </div>

      {/* Detalles Adicionales y Botón */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          <Clock size={14} /> Válido hasta: {validTo}
        </div>
        
        <button 
          onClick={(e) => {
            e.stopPropagation(); // Evitar seleccionar la tarjeta al ver detalles
            setShowBreakdown(!showBreakdown);
          }}
          style={{ 
            background: 'transparent', border: '1px solid var(--accent-color)', color: 'var(--accent-color)', 
            padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '4px'
          }}>
          <Info size={14} /> {showBreakdown ? 'Ocultar' : 'Ver Desglose'}
        </button>
      </div>

      {showBreakdown && (
        <div style={{ marginTop: '0.5rem', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
          <RateBreakdown rate={rate} />
        </div>
      )}
    </div>
  );
};

export default RateCard;
