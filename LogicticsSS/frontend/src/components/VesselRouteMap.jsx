import React from 'react';

const VesselRouteMap = ({ schedule, currentLocation }) => {
  if (!schedule || !schedule.portCalls || schedule.portCalls.length === 0) {
    return (
      <div className="vessel-route-card empty">
        <p>No operational schedule available for this vessel.</p>
      </div>
    );
  }

  return (
    <div className="vessel-route-card">
      <h3>Operational Vessel Schedule</h3>
      <div className="schedule-list">
        {schedule.portCalls.map((call, idx) => {
          const isCurrent = currentLocation?.unLocationCode === call.location?.unLocationCode;
          
          return (
            <div key={idx} className={`schedule-item ${isCurrent ? 'current-port' : ''}`}>
              <div className="schedule-port">
                <h4>{call.location?.name || call.location?.unLocationCode}</h4>
                {isCurrent && <span className="badge badge-current">CURRENT</span>}
              </div>
              <div className="schedule-times">
                <div className="time-block">
                  <label>Arrival</label>
                  <span>{call.arrival.actual ? '✓ ' + new Date(call.arrival.actual).toLocaleDateString() : (call.arrival.estimated ? '⏳ ' + new Date(call.arrival.estimated).toLocaleDateString() : 'TBD')}</span>
                </div>
                <div className="time-block">
                  <label>Departure</label>
                  <span>{call.departure.actual ? '✓ ' + new Date(call.departure.actual).toLocaleDateString() : (call.departure.estimated ? '⏳ ' + new Date(call.departure.estimated).toLocaleDateString() : 'TBD')}</span>
                </div>
              </div>
              {call.changeRemark && (
                <div className="schedule-remark">
                  <small>⚠️ {call.changeRemark}</small>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VesselRouteMap;
