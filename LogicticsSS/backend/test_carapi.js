require('dotenv').config();
const db = require('./src/config/db');
const carApiService = require('./src/services/CarApiService');
const fs = require('fs');
const path = require('path');

async function test() {
    console.log('--- 1. Corriendo migración 009 ---');
    const sqlPath = path.join(__dirname, 'migrations', '009_vehicle_catalogs.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    try {
        await db.query(sql);
        console.log('Migración 009 aplicada con éxito.');
    } catch (e) {
        console.error('Error al aplicar migración:', e.message);
    }

    console.log('\n--- 2. Probando Autenticación CarAPI ---');
    const token = await carApiService.authenticate();
    if (token) {
        console.log('✅ Autenticación exitosa. Token obtenido (primeros 20 chars):', token.substring(0, 20) + '...');
        
        console.log('\n--- 3. Probando consulta de Marcas ---');
        const makes = await carApiService.fetchFromAPI('/makes');
        if (makes && makes.data) {
            console.log(`Se encontraron ${makes.data.length} marcas.`);
            console.log('Muestra (las primeras 3):', makes.data.slice(0, 3));
        } else {
            console.log('No se pudieron obtener marcas.');
        }

        console.log('\n--- 4. Probando modelos para Toyota (Make ID 1 o equivalente) en 2020 ---');
        // Buscamos Toyota en la muestra
        const toyotaMake = makes.data.find(m => m.name.toLowerCase() === 'toyota');
        if (toyotaMake) {
            let models = await carApiService.fetchFromAPI(`/models?make_id=${toyotaMake.id}&year=2020`);
            if (!models) {
                models = await carApiService.fetchFromAPI(`/models/v2?make_id=${toyotaMake.id}&year=2020`);
            }
            console.log(`Se encontraron ${models?.data?.length || 0} modelos para TOYOTA en 2020.`);
            console.log('Muestra (las primeras 3):', models.data.slice(0, 3));
        }
    } else {
        console.log('❌ Error de autenticación. Revisa las credenciales.');
    }
    
    process.exit(0);
}

test();
