const express = require('express');
const cors = require("cors");


const bcrypt = require('bcrypt');
const { poolPromise, sql } = require('./db');
require('dotenv').config();

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cors());

app.get('/api/packages', async (req, res) => {
  console.log("🟢 [GET] /api/packages – Otrzymano zapytanie");

  try {

    console.log("1️⃣ Oczekiwanie na połączenie z bazą...");
    const pool = await poolPromise;
    console.log("2️⃣ Połączenie z bazą nawiązane ✅");

    const courierId = req.query.courier_id;
let query = 'SELECT * FROM packages';
if (courierId) query += ` WHERE assigned_courier_id = ${courierId}`;
const result = await pool.request().query(query);

    console.log(`3️⃣ Zapytanie wykonane – liczba rekordów: ${result.recordset.length}`);

    res.json(result.recordset);
  } catch (err) {
    console.error("❌ [GET] /api/packages – Błąd:", err);
    res.status(500).json({ error: err.message });
  }
});
app.post('/api/login', async (req, res) => {
  console.log("🟢 [POST] /api/login – Próba logowania", req.body);

  const { username, password } = req.body;
  try {
    const pool = await poolPromise;
    console.log("1️⃣ Połączenie z bazą gotowe");

    const result = await pool.request()
      .input('username', sql.NVarChar, username)
      .query('SELECT * FROM couriers WHERE username = @username');

    console.log(`2️⃣ Znaleziono ${result.recordset.length} użytkowników`);

    if (result.recordset.length === 0) {
      console.warn("⚠️ Niepoprawny login:", username);
      return res.status(401).json({ message: 'Niepoprawny login lub hasło' });
    }

    const courier = result.recordset[0];
    console.log("3️⃣ Kurier znaleziony:", courier.username);

    const isValid = await bcrypt.compare(password, courier.password_hash);
    console.log("4️⃣ Wynik porównania hasła:", isValid);

    if (!isValid) {
      console.warn("❌ Niepoprawne hasło dla:", username);
      return res.status(401).json({ message: 'Niepoprawny login lub hasło' });
    }

    console.log("✅ Logowanie udane:", courier.name);
    res.json({ message: 'Zalogowano', courier_id: courier.id, name: courier.name });
  } catch (err) {
    console.error("❌ [POST] /api/login – Błąd:", err);
    res.status(500).json({ error: err.message });
  }
});


app.post('/api/packages', async (req, res) => {
  console.log("🟢 [POST] /api/packages – Dodawanie paczki:", req.body);

  const { latitude, longitude, address, description, is_glass, is_fragile, assigned_courier_id } = req.body;
  try {
    const pool = await poolPromise;
    console.log("1️⃣ Połączenie z bazą gotowe");

    const result = await pool.request()
      .input('latitude', sql.Decimal(10,7), latitude)
      .input('longitude', sql.Decimal(10,7), longitude)
      .input('address', sql.NVarChar, address)
      .input('description', sql.NVarChar, description)
      .input('is_glass', sql.Bit, is_glass || 0)
      .input('is_fragile', sql.Bit, is_fragile || 0)
      .input('assigned_courier_id', sql.Int, assigned_courier_id || null)
      .query(`
        INSERT INTO packages (latitude, longitude, address, description, is_glass, is_fragile, assigned_courier_id)
        VALUES (@latitude, @longitude, @address, @description, @is_glass, @is_fragile, @assigned_courier_id);
        SELECT SCOPE_IDENTITY() AS id;
      `);

    console.log("2️⃣ Paczka dodana – ID:", result.recordset[0].id);
    res.json({ message: 'Paczka dodana', package_id: result.recordset[0].id });
  } catch (err) {
    console.error("❌ [POST] /api/packages – Błąd:", err);
    res.status(500).json({ error: err.message });
  }
});


app.put('/api/packages/:id/status', async (req, res) => {
  console.log("🟢 [PUT] /api/packages/:id/status – Aktualizacja statusu", req.params, req.body);

  const { id } = req.params;
  const { status } = req.body;
  try {
    const pool = await poolPromise;
    console.log("1️⃣ Połączenie z bazą gotowe");

    await pool.request()
      .input('id', sql.Int, id)
      .input('status', sql.NVarChar, status)
      .query('UPDATE packages SET status = @status, updated_at = GETDATE() WHERE id = @id');

    console.log("2️⃣ Zaktualizowano status paczki:", id, status);

    await pool.request()
      .input('package_id', sql.Int, id)
      .input('status', sql.NVarChar, status)
      .query('INSERT INTO package_logs (package_id, status) VALUES (@package_id, @status)');

    console.log("3️⃣ Zapisano log statusu dla paczki:", id);
    res.json({ message: 'Status paczki zaktualizowany' });
  } catch (err) {
    console.error("❌ [PUT] /api/packages/:id/status – Błąd:", err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Serwer działa na http://localhost:${PORT}`);
}); 