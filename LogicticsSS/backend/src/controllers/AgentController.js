const { GoogleGenerativeAI } = require('@google/generative-ai');
const pool = require('../config/db');

const chat = async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ success: false, error: 'Se requiere un arreglo de mensajes.' });
    }

    // Obtener la configuración de la base de datos
    const configResult = await pool.query('SELECT api_key, system_prompt FROM agent_config ORDER BY id DESC LIMIT 1');
    if (configResult.rows.length === 0) {
      return res.status(500).json({ 
        success: false, 
        error: 'No se encontró configuración para el agente en la base de datos.' 
      });
    }

    const { api_key, system_prompt } = configResult.rows[0];

    if (!api_key) {
      return res.status(500).json({ 
        success: false, 
        error: 'El servicio de IA no está configurado (API Key faltante en base de datos).' 
      });
    }

    let genAI;
    try {
      genAI = new GoogleGenerativeAI(api_key);
    } catch (error) {
      return res.status(500).json({ 
        success: false, 
        error: 'Error al inicializar Gemini con la API Key proporcionada.' 
      });
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash",
      systemInstruction: system_prompt,
      generationConfig: {
        temperature: 0.2 // Temperatura baja para que sea estricto con las reglas
      }
    });

    // Separar el historial de chat (todo menos el último mensaje) y el mensaje actual
    let chatHistory = messages.slice(0, -1).map(m => ({
      role: m.role === 'agent' ? 'model' : 'user',
      parts: [{ text: m.content || m.text }]
    }));
    
    // Gemini requiere que el historial empiece con 'user'.
    // Si el primer mensaje es del 'model' (ej. saludo inicial), insertamos un mensaje 'user' simulado.
    if (chatHistory.length > 0 && chatHistory[0].role === 'model') {
       chatHistory.unshift({ role: 'user', parts: [{ text: 'Hola' }] });
    }

    const chatSession = model.startChat({
      history: chatHistory
    });

    const lastMessage = messages[messages.length - 1];
    const userInput = lastMessage.content || lastMessage.text;

    const result = await chatSession.sendMessage(userInput);
    const reply = result.response.text();

    res.json({ success: true, reply });
  } catch (error) {
    console.error('Error en AgentController:', error);
    res.status(500).json({ success: false, error: 'Ocurrió un error al procesar el mensaje con la IA.' });
  }
};

module.exports = {
  chat
};
