import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect } from 'react';
import './VesselTracking.css';
import ShipmentStatusCard from './ShipmentStatusCard';
import EventTimeline from './EventTimeline';
import VesselRouteMap from './VesselRouteMap';

const VesselTrackingDashboard = ({ initialContainer = '' }) => {
  const [containerNumber, setContainerNumber] = useState(initialContainer);
  const [trackingData, setTrackingData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTracking = async (e) => {
    if (e) e.preventDefault();
    if (!containerNumber) return;

    setLoading(true);
    setError(null);
    setTrackingData(null);

    try {
      // Using the agnostic alias endpoint requested
      const response = await fetch(`${API_BASE_URL}/api/msc/container/${containerNumber}?carrier=MOCK`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Error tracking container');
      }

      setTrackingData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vessel-tracking-dashboard">
      <header className="dashboard-header">
        <h1>Vessel Tracking & Schedule</h1>
        <form onSubmit={fetchTracking} className="search-form">
          <input 
            type="text" 
            placeholder="Enter Container Number (e.g. MSCU1234567)" 
            value={containerNumber}
            onChange={(e) => setContainerNumber(e.target.value)}
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Tracking...' : 'Track'}
          </button>
        </form>
      </header>

      {error && (
        <div className="error-alert">
          <p><strong>Error:</strong> {error}</p>
        </div>
      )}

      {trackingData && (
        <div className="dashboard-content">
          <div className="dashboard-left-col">
            <ShipmentStatusCard data={trackingData} />
            <EventTimeline events={trackingData.events} />
          </div>
          <div className="dashboard-right-col">
            <VesselRouteMap schedule={trackingData.schedule} currentLocation={trackingData.shipment?.currentLocation} />
          </div>
        </div>
      )}
    </div>
  );
};

export default VesselTrackingDashboard;
