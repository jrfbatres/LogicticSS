import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send } from 'lucide-react';

export default function AgentPanel({ isMobileView, isFullPage = false }) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const activeMobile = isMobileView !== undefined ? isMobileView : isMobile;
  
  const [messages, setMessages] = useState([
    { role: 'agent', text: '¡Hola! Resuelvo tus dudas sobre la Ley Cero Impuestos para menaje y vehículos en El Salvador. ¿En qué te ayudo?' }
  ]);

  const [panelWidth, setPanelWidth] = useState(400);

  const startResizing = (e) => {
    e.preventDefault();
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleMouseMove = (e) => {
    const newWidth = window.innerWidth - e.clientX;
    if (newWidth >= 300 && newWidth <= 1000) {
      setPanelWidth(newWidth);
    }
  };

  const handleMouseUp = () => {
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (e) => {
    if ((e.key === 'Enter' || e.type === 'click') && input.trim() && !isLoading) {
      const userInput = input.trim();
      setInput('');
      
      const newMessages = [...messages, { role: 'user', text: userInput }];
      setMessages(newMessages);
      setIsLoading(true);

      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/agent/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: newMessages })
        });
        
        const data = await response.json();
        
        if (data.success) {
          setMessages([...newMessages, { role: 'agent', text: data.reply }]);
        } else {
          setMessages([...newMessages, { role: 'agent', text: '❌ Error: ' + (data.error || 'Ocurrió un problema de comunicación.') }]);
        }
      } catch (error) {
        console.error('Error fetching chat:', error);
        setMessages([...newMessages, { role: 'agent', text: '❌ Ocurrió un error al conectar con el servidor. Verifica que el backend esté corriendo.' }]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="agent-panel" style={{ 
      width: (activeMobile || isFullPage) ? '100%' : `${panelWidth}px`, 
      flexGrow: (activeMobile || isFullPage) ? 1 : 0,
      flexShrink: 0,
      borderLeft: (activeMobile || isFullPage) ? 'none' : '1px solid var(--border-color)',
      position: 'relative', 
      height: '100%',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Resizer Handle (solo en desktop lateral) */}
      {!activeMobile && !isFullPage && (
        <div 
          onMouseDown={startResizing}
          style={{
            position: 'absolute',
            left: '-4px',
            top: 0,
            bottom: 0,
            width: '8px',
            cursor: 'ew-resize',
            zIndex: 100,
            backgroundColor: 'transparent'
          }}
        />
      )}
      <div className="agent-header" style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'flex-start', 
        gap: '0.55rem', 
        padding: '12px 14px',
        height: 'auto',
        minHeight: '56px',
        flexShrink: 0,
        borderBottom: '1px solid var(--border-color)', 
        background: 'var(--panel-bg)' 
      }}>
        <img
          src="/asistente-lexia.jpg"
          alt="Asistente Virtual"
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            objectFit: 'cover',
            objectPosition: 'center top',
            border: '2px solid #f59e0b',
            background: '#ffffff',
            flexShrink: 0,
            boxShadow: '0 2px 8px rgba(0,0,0,0.18)'
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
          <span style={{ color: 'var(--text-primary)', fontSize: '0.96rem', fontWeight: 800 }}>
            ¿Dudas de la Ley Cero Impuestos?
          </span>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.73rem', fontWeight: 600 }}>
            Menaje y vehículos · El Salvador
          </span>
        </div>
      </div>
      
      {/* ASISTENTE VIRTUAL CHAT */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
        <div className="agent-chat" style={{ overflowY: 'auto', flex: 1, padding: '10px' }}>
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.role}`} style={{ marginBottom: '15px' }}>
              <div style={{ 
                background: msg.role === 'user' ? 'var(--accent-color)' : '#161b22', 
                color: msg.role === 'user' ? 'white' : '#e6edf3',
                padding: '12px', 
                borderRadius: '8px', 
                border: msg.role === 'agent' ? '1px solid #30363d' : 'none',
                whiteSpace: 'pre-wrap',
                fontSize: '1rem',
                lineHeight: '1.5'
              }}>
                {msg.text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="chat-message agent" style={{ marginBottom: '15px' }}>
              <div style={{ background: '#161b22', color: '#8b949e', padding: '12px', borderRadius: '8px', border: '1px solid #30363d', fontSize: '1rem' }}>
                Pensando...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        
        <div className="agent-input-container" style={{ display: 'flex', gap: '0.5rem', flexShrink: 0, padding: '10px', borderTop: '1px solid var(--border-color)', background: 'var(--bg-color)' }}>
          <input 
            type="text" 
            className="agent-input" 
            placeholder="Pregunta sobre la Ley Cero Impuestos..." 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleSend}
            disabled={isLoading}
            style={{ flex: 1, padding: '12px 10px', borderRadius: '6px', border: '1px solid #30363d', background: '#0d1117', color: 'white', fontSize: '1rem' }}
          />
          <button 
            onClick={handleSend}
            disabled={isLoading}
            style={{ 
              background: isLoading ? '#555' : 'var(--accent-color)', 
              border: 'none', 
              borderRadius: '6px', 
              padding: '0 1rem', 
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
            <Send size={18} color="#fff" />
          </button>
        </div>
      </div>
    </div>
  );
}
