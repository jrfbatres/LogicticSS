require('dotenv').config();
const db = require('./src/config/db');
const carApiService = require('./src/services/CarApiService');

async function run() {
    try {
        console.log('Iniciando sincronización de CarAPI (2018-2027)...');
        await carApiService.syncVehicleCatalogs(2018, 2027);
        console.log('Sincronización terminada.');
    } catch (e) {
        console.error('Error:', e);
    } finally {
        process.exit(0);
    }
}
run();
