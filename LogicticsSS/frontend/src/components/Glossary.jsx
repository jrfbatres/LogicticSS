import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect } from 'react';
import './Glossary.css';
import { Search } from 'lucide-react';

const Glossary = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [glossaryTerms, setGlossaryTerms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchGlossary = async () => {
      try {
        // Conectar usando la URL absoluta del backend local
        const response = await fetch(`${API_BASE_URL}/api/v1/catalogs/glosario`);
        if (!response.ok) {
          throw new Error('Error al cargar el glosario');
        }
        const data = await response.json();
        setGlossaryTerms(data);
      } catch (err) {
        console.error(err);
        setError('No se pudo cargar el glosario. Por favor, intenta de nuevo.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchGlossary();
  }, []);

  const filteredTerms = glossaryTerms.filter((item) =>
    item.termino.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.definicion.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="glossary-container">
      <div className="glossary-header">
        <h2>Diccionario Logístico</h2>
        <p>Busca cualquier término relacionado con la importación de vehículos en contenedores.</p>
        
        <div className="search-box">
          <Search className="search-icon" size={20} />
          <input
            type="text"
            placeholder="Ej. Stuffing, Demurrage, B/L..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="loading-state">Cargando glosario...</div>
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : (
        <div className="glossary-grid">
          {filteredTerms.length > 0 ? (
            filteredTerms.map((item) => (
              <div key={item.id} className="glossary-card">
                <h3 className="term-title">{item.termino}</h3>
                <p className="term-definition">{item.definicion}</p>
                {item.contexto_negocio && (
                  <div className="term-context">
                    <strong>En nuestro negocio:</strong> {item.contexto_negocio}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="no-results">
              <p>No se encontraron términos que coincidan con "{searchTerm}".</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Glossary;
