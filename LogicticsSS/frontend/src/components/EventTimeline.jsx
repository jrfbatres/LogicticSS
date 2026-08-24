import React from 'react';

const EventTimeline = ({ events }) => {
  if (!events || events.length === 0) return null;

  return (
    <div className="event-timeline-card">
      <h3>Event Timeline</h3>
      <div className="timeline">
        {events.map((evt, idx) => (
          <div key={idx} className={`timeline-item ${evt.eventClassifierCode === 'ACT' ? 'actual' : 'estimated'}`}>
            <div className="timeline-marker"></div>
            <div className="timeline-content">
              <h4>{evt.description}</h4>
              <p className="event-location">{evt.location?.name || evt.location?.unLocationCode || 'Unknown Location'}</p>
              <span className="event-date">
                {new Date(evt.eventDateTime).toLocaleString()} - <strong>{evt.eventClassifierCode === 'ACT' ? 'ACTUAL' : 'ESTIMATED'}</strong>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventTimeline;
