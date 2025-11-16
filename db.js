const sql = require('mssql');
require('dotenv').config();

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE,
    port: parseInt(process.env.DB_PORT),
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

let poolPromise;

try {
    console.log('Łączę się z MSSQL:', process.env.DB_SERVER);

    const pool = new sql.ConnectionPool(config);
    poolPromise = pool.connect()
        .then(() => {
            console.log('Połączono z MSSQL');
            return pool;
        })
        .catch(err => {
            console.error('Błąd połączenia z MSSQL:', err);
            process.exit(1); // zatrzymaj serwer jeśli brak połączenia
        });
} catch (err) {
    console.error('Błąd inicjalizacji MSSQL:', err);
    process.exit(1);
}

module.exports = { sql, poolPromise };
