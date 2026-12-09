import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

const CalendarView = () => {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/v1/tareas`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const calendarEvents = data.data
            .filter(t => t.fecha_limite || t.fecha_inicio) // only tasks with dates
            .map(t => ({
              id: t.id,
              title: t.titulo,
              start: t.fecha_inicio || t.fecha_limite,
              end: t.fecha_limite || t.fecha_inicio,
              extendedProps: {
                estado: t.estado,
                prioridad: t.prioridad,
                expediente: t.numero_expediente
              },
              backgroundColor: t.estado === 'COMPLETADA' ? '#238636' : (t.prioridad === 'URGENTE' ? '#da3633' : '#3b82f6'),
              borderColor: 'transparent'
            }));
          setEvents(calendarEvents);
        }
      })
      .catch(console.error);
  }, []);

  const handleEventClick = (info) => {
    alert(`Tarea: ${info.event.title}\nEstado: ${info.event.extendedProps.estado}\nExpediente: ${info.event.extendedProps.expediente || 'N/A'}`);
  };

  return (
    <div style={{ height: '100%', padding: '20px', background: 'var(--bg-color)', color: 'var(--text-primary)', overflowY: 'auto' }}>
      <h2 style={{ marginBottom: '20px' }}>Calendario Operativo</h2>
      
      {/* Container to force FullCalendar styling to match dark theme loosely */}
      <div style={{ background: 'var(--panel-bg)', padding: '20px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay'
          }}
          events={events}
          eventClick={handleEventClick}
          height="auto"
        />
      </div>
    </div>
  );
};

export default CalendarView;
