import React from 'react';

const ShipmentStatusCard = ({ data }) => {
  const { shipment, vessel, voyage, eta, carrier } = data;

  const currentPort = shipment?.currentLocation?.name || 'Unknown';
  const nextPort = data.schedule?.portCalls?.find(p => new Date(p.arrival.estimated || p.arrival.actual) > new Date())?.location?.name || 'Unknown';

  return (
    <div className="shipment-status-card">
      <div className="status-header">
        <h2>CONTAINER: {data.references?.container}</h2>
        <span className={`badge status-${shipment?.status?.toLowerCase()}`}>{shipment?.status}</span>
      </div>

      <div className="status-grid">
        <div className="info-block">
          <label>VESSEL</label>
          <p>{vessel?.name || 'Unknown'}</p>
          <small>IMO: {vessel?.imo || 'N/A'}</small>
        </div>
        <div className="info-block">
          <label>VOYAGE</label>
          <p>{voyage?.exportVoyageNumber || voyage?.importVoyageNumber || 'N/A'}</p>
          <small>Carrier: {carrier?.name}</small>
        </div>
      </div>

      <hr />

      <div className="status-grid">
        <div className="info-block">
          <label>CURRENT LOCATION</label>
          <p className="highlight-port">{currentPort}</p>
          <small>UN/LOCODE: {shipment?.currentLocation?.unLocationCode || 'N/A'}</small>
        </div>
        <div className="info-block">
          <label>NEXT PORT / ETA</label>
          <p>{nextPort}</p>
          <small className="highlight-eta">{eta ? new Date(eta).toLocaleString() : 'Not Provided'}</small>
        </div>
      </div>
    </div>
  );
};

export default ShipmentStatusCard;
