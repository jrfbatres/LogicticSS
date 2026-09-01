import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, Book, DollarSign } from 'lucide-react';
import Glossary from './Glossary';

export default function AgentPanel() {
  const [activeTab, setActiveTab] = useState('chat');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const [messages, setMessages] = useState([
    { role: 'agent', text: '¡Hola! Soy el agente especializado en la Ley Especial de Menaje de Casa. ¿En qué te puedo ayudar hoy?' }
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
        const response = await fetch('http://localhost:5000/api/v1/agent/chat', {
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
    <div className="agent-panel" style={{ width: `${panelWidth}px`, position: 'relative', flexShrink: 0 }}>
      {/* Resizer Handle */}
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
      <div className="agent-header" style={{ display: 'flex', padding: 0 }}>
        <div 
          onClick={() => setActiveTab('chat')} 
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', cursor: 'pointer', background: activeTab === 'chat' ? 'var(--bg-color)' : 'transparent', borderTop: activeTab === 'chat' ? '8px solid var(--accent-color)' : '8px solid transparent', padding: '20px 0' }}
        >
          <Bot size={32} color={activeTab === 'chat' ? 'var(--accent-color)' : 'var(--text-secondary)'} />
          <span style={{ color: activeTab === 'chat' ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '1.5rem', fontWeight: 'bold' }}>Agente</span>
        </div>

        <div 
          onClick={() => setActiveTab('glossary')} 
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', cursor: 'pointer', background: activeTab === 'glossary' ? 'var(--bg-color)' : 'transparent', borderTop: activeTab === 'glossary' ? '8px solid var(--accent-color)' : '8px solid transparent', padding: '20px 0' }}
        >
          <Book size={32} color={activeTab === 'glossary' ? 'var(--accent-color)' : 'var(--text-secondary)'} />
          <span style={{ color: activeTab === 'glossary' ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '1.5rem', fontWeight: 'bold' }}>Diccionario</span>
        </div>
      </div>
      
      {/* AGENTE CHAT TAB */}
      {activeTab === 'chat' && (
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
              placeholder="Escribe tu mensaje..." 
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
      )}
      
      {/* OTHER TABS */}
      {activeTab === 'glossary' && (
        <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-color)' }}>
          <Glossary />
        </div>
      )}
    </div>
  );
}
