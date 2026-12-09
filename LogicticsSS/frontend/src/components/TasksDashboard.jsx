import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle, AlertCircle, Clock } from 'lucide-react';

const TasksDashboard = () => {
  const [tareas, setTareas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTareas();
  }, []);

  const fetchTareas = () => {
    setLoading(true);
    fetch(`${API_BASE_URL}/api/v1/tareas`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setTareas(data.data);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const toggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 'COMPLETADA' ? 'PENDIENTE' : 'COMPLETADA';
    try {
      await fetch(`${API_BASE_URL}/api/v1/tareas/${id}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: newStatus, porcentaje_avance: newStatus === 'COMPLETADA' ? 100 : 0 })
      });
      fetchTareas(); // Refresh
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div style={{ padding: '20px', color: 'white' }}>Cargando tareas...</div>;

  return (
    <div style={{ padding: '20px', height: '100%', overflowY: 'auto' }}>
      <h2 style={{ color: 'var(--text-primary)', marginBottom: '20px' }}>Monitor de Tareas</h2>
      
      {/* Indicadores */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px', marginBottom: '20px' }}>
        <div style={{ background: 'var(--panel-bg)', padding: '15px', borderRadius: '8px', border: '1px solid #da3633' }}>
          <h4 style={{ margin: 0, color: '#da3633' }}>Vencidas</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: '10px 0 0 0', color: 'white' }}>
            {tareas.filter(t => t.estado !== 'COMPLETADA' && new Date(t.fecha_limite) < new Date()).length}
          </p>
        </div>
        <div style={{ background: 'var(--panel-bg)', padding: '15px', borderRadius: '8px', border: '1px solid var(--accent-color)' }}>
          <h4 style={{ margin: 0, color: 'var(--accent-color)' }}>Pendientes</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: '10px 0 0 0', color: 'white' }}>
            {tareas.filter(t => t.estado === 'PENDIENTE' || t.estado === 'EN_PROCESO').length}
          </p>
        </div>
        <div style={{ background: 'var(--panel-bg)', padding: '15px', borderRadius: '8px', border: '1px solid #238636' }}>
          <h4 style={{ margin: 0, color: '#238636' }}>Completadas</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: '10px 0 0 0', color: 'white' }}>
            {tareas.filter(t => t.estado === 'COMPLETADA').length}
          </p>
        </div>
      </div>

      {/* Listado */}
      <div style={{ background: 'var(--panel-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', color: 'var(--text-primary)' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.05)', borderBottom: '1px solid var(--border-color)' }}>
              <th style={{ padding: '12px 15px' }}></th>
              <th style={{ padding: '12px 15px' }}>Tarea</th>
              <th style={{ padding: '12px 15px' }}>Expediente</th>
              <th style={{ padding: '12px 15px' }}>Prioridad</th>
              <th style={{ padding: '12px 15px' }}>Fecha Límite</th>
            </tr>
          </thead>
          <tbody>
            {tareas.map(tarea => {
              const isCompleted = tarea.estado === 'COMPLETADA';
              const isOverdue = !isCompleted && new Date(tarea.fecha_limite) < new Date();
              
              return (
                <tr key={tarea.id} style={{ borderBottom: '1px solid var(--border-color)', background: isCompleted ? 'rgba(35,134,54,0.05)' : 'transparent' }}>
                  <td style={{ padding: '12px 15px', cursor: 'pointer' }} onClick={() => toggleStatus(tarea.id, tarea.estado)}>
                    {isCompleted ? <CheckCircle2 color="#238636" /> : <Circle color="var(--text-secondary)" />}
                  </td>
                  <td style={{ padding: '12px 15px', textDecoration: isCompleted ? 'line-through' : 'none', color: isCompleted ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
                    {tarea.titulo}
                  </td>
                  <td style={{ padding: '12px 15px', color: 'var(--text-secondary)' }}>
                    {tarea.numero_expediente || 'General'}
                  </td>
                  <td style={{ padding: '12px 15px' }}>
                    <span style={{ 
                      padding: '4px 8px', borderRadius: '4px', fontSize: '12px',
                      background: tarea.prioridad === 'URGENTE' ? 'rgba(218,54,51,0.2)' : 'rgba(255,255,255,0.1)',
                      color: tarea.prioridad === 'URGENTE' ? '#ff7b72' : 'var(--text-secondary)'
                    }}>
                      {tarea.prioridad}
                    </span>
                  </td>
                  <td style={{ padding: '12px 15px', color: isOverdue ? '#ff7b72' : 'var(--text-secondary)' }}>
                    {tarea.fecha_limite ? new Date(tarea.fecha_limite).toLocaleDateString() : 'Sin fecha'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TasksDashboard;
