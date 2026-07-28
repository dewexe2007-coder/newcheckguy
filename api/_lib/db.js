const { Pool } = require('pg');

let pool;

function getPool() {
    if (!pool) {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
            throw new Error('DATABASE_URL environment variable is not set');
        }
        pool = new Pool({
            connectionString,
            // Most hosted Postgres providers (Vercel Postgres, Neon, Supabase, Railway)
            // require SSL. Localhost usually doesn't.
            ssl: connectionString.includes('localhost') || connectionString.includes('127.0.0.1')
                ? false
                : { rejectUnauthorized: false }
        });
    }
    return pool;
}

module.exports = { getPool };
