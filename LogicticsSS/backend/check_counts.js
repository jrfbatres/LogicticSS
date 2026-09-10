const db = require('./src/config/db');
async function check() {
    const client = await db.connect();
    try {
        const res = await client.query('SELECT dimensions_status, count(*) FROM "SSL_CAT_VEHICLE_MODELS" GROUP BY dimensions_status');
        console.table(res.rows);
    } finally {
        client.release();
        process.exit(0);
    }
}
check();
