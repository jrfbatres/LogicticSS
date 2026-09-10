require('dotenv').config();
const app = require('./src/app');
const pool = require('./src/config/db');

const { initCronJobs } = require('./src/tasks/cronJobs');
require('./src/cron'); // Inicializar crons de dimensiones

const PORT = process.env.PORT || 5000;

// Probar conexión a la BD al iniciar el servidor
pool.connect((err, client, release) => {
  if (err) {
    return console.error('Error al conectar a la base de datos:', err.stack);
  }
  client.query('SELECT NOW()', (err, result) => {
    release();
    if (err) {
      return console.error('Error ejecutando consulta de prueba:', err.stack);
    }
    console.log('Conectado a la base de datos PostgreSQL exitosamente a las:', result.rows[0].now);
    
    // Iniciar cron jobs solo después de conectar a la BD
    initCronJobs();
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
