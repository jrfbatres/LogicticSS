import React from 'react';
import { CarFront, Truck } from 'lucide-react';

export default function ContainerVisualizer({ vehicles }) {
  if (!vehicles || vehicles.length === 0) return null;

  let totalLength = 0;
  vehicles.forEach(veh => {
    totalLength += veh.length + 0.40; // 0.40m tara
  });

  // Determine container dimensions
  let containerMeters = 5.9; // 20ft default
  let containerLabel = "20' STD";
  let isOverCapacity = false;

  if (totalLength > 5.9) {
    containerMeters = 12.0; // 40ft
    containerLabel = "40' HC";
  }

  if (totalLength > 12.0) {
    isOverCapacity = true;
  }

  // Visual scaling (e.g., 1 meter = 25px)
  const scale = 25;
  const containerWidthPx = containerMeters * scale;
  const tarePx = 0.40 * scale;

  return (
    <div style={{
      position: 'absolute',
      bottom: '20px',
      left: '20px',
      background: 'rgba(22, 27, 34, 0.8)',
      backdropFilter: 'blur(8px)',
      border: `2px solid ${isOverCapacity ? '#da3633' : '#30363d'}`,
      borderRadius: '8px',
      padding: '15px',
      color: '#c9d1d9',
      zIndex: 1000,
      boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      <h3 style={{ margin: '0 0 10px 0', fontSize: '14px', display: 'flex', justifyContent: 'space-between' }}>
        <span>Visualizador de Contenedor</span>
        <span style={{ color: isOverCapacity ? '#ff7b72' : '#3fb950', fontWeight: 'bold', marginLeft: '10px' }}>
          {containerLabel}
        </span>
      </h3>
      
      {/* Container Box */}
      <div style={{
        width: `${containerWidthPx}px`,
        height: '60px',
        border: `2px dashed ${isOverCapacity ? '#da3633' : '#58a6ff'}`,
        borderRadius: '4px',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        padding: '0 5px',
        overflow: 'visible',
        background: isOverCapacity ? 'rgba(218, 54, 51, 0.1)' : 'rgba(88, 166, 255, 0.05)',
        transition: 'width 0.5s ease-in-out'
      }}>
        {vehicles.map((veh, idx) => {
          const vehPx = veh.length * scale;
          const isTruck = veh.type === 'Camión';
          
          return (
            <div key={idx} style={{ display: 'flex', alignItems: 'center' }}>
              {/* Vehicle Block */}
              <div style={{
                width: `${vehPx}px`,
                height: '40px',
                background: isTruck ? '#ffcc00' : '#238636',
                borderRadius: '4px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#161b22',
                fontWeight: 'bold',
                fontSize: '10px',
                position: 'relative'
              }}>
                {isTruck ? <Truck size={16} /> : <CarFront size={16} />}
                <span style={{ position: 'absolute', bottom: '-20px', color: '#8b949e', fontSize: '10px' }}>
                  {veh.length}m
                </span>
              </div>
              
              {/* Gap (Tara) */}
              <div style={{
                width: `${tarePx}px`,
                height: '10px',
                borderBottom: '1px solid #8b949e',
                display: 'flex',
                justifyContent: 'center',
                position: 'relative'
              }}>
                <span style={{ position: 'absolute', bottom: '-20px', color: '#8b949e', fontSize: '9px' }}>
                  +0.4m
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: '25px', fontSize: '12px', display: 'flex', justifyContent: 'space-between' }}>
        <span>Uso estimado:</span>
        <strong style={{ color: isOverCapacity ? '#ff7b72' : 'white' }}>
          {totalLength.toFixed(2)}m / {containerMeters.toFixed(2)}m
        </strong>
      </div>
      
      {isOverCapacity && (
        <div style={{ marginTop: '8px', fontSize: '11px', color: '#ff7b72', maxWidth: `${containerWidthPx}px` }}>
          ⚠️ Has excedido la capacidad de un contenedor de 40 pies.
        </div>
      )}
    </div>
  );
}
