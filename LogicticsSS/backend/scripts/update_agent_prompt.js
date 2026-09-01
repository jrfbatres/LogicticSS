require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

async function updatePrompt() {
  const promptPath = path.join(
    process.env.APPDATA || (process.platform == 'darwin' ? process.env.HOME + '/Library/Preferences' : process.env.HOME + "/.local/share"),
    '..',
    '.gemini', 'antigravity-ide', 'brain', 'a5df2410-91b0-4f6b-8920-c0d88b628514', 'prompt_agente_menaje.md'
  );
  
  // Use absolute path provided by the artifact system
  const artifactPath = 'C:\\Users\\jrfba\\.gemini\\antigravity-ide\\brain\\a5df2410-91b0-4f6b-8920-c0d88b628514\\prompt_agente_menaje.md';

  try {
    console.log('Leyendo el nuevo prompt...');
    const newPrompt = fs.readFileSync(artifactPath, 'utf8');
    
    console.log('Actualizando la base de datos...');
    // We update the latest config row (or insert if none exists)
    const result = await pool.query('SELECT id FROM agent_config ORDER BY id DESC LIMIT 1');
    if (result.rows.length > 0) {
      await pool.query('UPDATE agent_config SET system_prompt = $1 WHERE id = $2', [newPrompt, result.rows[0].id]);
      console.log('Prompt actualizado exitosamente en la base de datos.');
    } else {
      console.log('No hay configuracion existente en la tabla agent_config. Inserte un API key primero.');
    }
  } catch (error) {
    console.error('Error al actualizar el prompt:', error);
  } finally {
    process.exit();
  }
}

updatePrompt();
