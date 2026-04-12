const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// --- AUTH API ---

app.post('/api/auth/register', async (req, res) => {
  const { id, name, email, password, role } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO users (id, name, email, password, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role',
      [id, name, email, password, role]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(400).json({ error: "User already exists or database error" });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query(
      'SELECT id, name, email, role FROM users WHERE email = $1 AND password = $2',
      [email, password]
    );
    if (result.rows.length > 0) {
      res.json(result.rows[0]);
    } else {
      res.status(401).json({ error: "Invalid email or password" });
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// --- SPACES API ---

app.get('/api/spaces', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM spaces ORDER BY is_available DESC');
    const spaces = result.rows.map(row => ({
      id: row.id,
      ownerId: row.owner_id,
      title: row.title,
      description: row.description,
      address: row.address,
      latitude: row.latitude ? parseFloat(row.latitude) : null,
      longitude: row.longitude ? parseFloat(row.longitude) : null,
      pricePerHour: row.price_per_hour ? parseFloat(row.price_per_hour) : null,
      pricePerDay: row.price_per_day ? parseFloat(row.price_per_day) : null,
      pricePerMonth: row.price_per_month ? parseFloat(row.price_per_month) : null,
      type: row.type,
      amenities: row.amenities || [],
      imageUrl: row.image_url,
      rating: parseFloat(row.rating || 0),
      reviewCount: row.review_count || 0,
      isAvailable: row.is_available
    }));
    res.json(spaces);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/spaces', async (req, res) => {
  const { id, ownerId, title, description, address, latitude, longitude, pricePerHour, pricePerDay, pricePerMonth, type, amenities, imageUrl } = req.body;
  try {
    const query = `INSERT INTO spaces (id, owner_id, title, description, address, latitude, longitude, price_per_hour, price_per_day, price_per_month, type, amenities, image_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`;
    const values = [id, ownerId, title, description, address, latitude, longitude, pricePerHour, pricePerDay, pricePerMonth, type, amenities, imageUrl];
    const result = await pool.query(query, values);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- BOOKINGS API ---

app.post('/api/bookings', async (req, res) => {
  const { id, spaceId, renterId, ownerId, startTime, endTime, totalPrice } = req.body;
  try {
    const query = `INSERT INTO bookings (id, space_id, renter_id, owner_id, start_time, end_time, total_price, status) VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING') RETURNING *`;
    const result = await pool.query(query, [id, spaceId, renterId, ownerId, startTime, endTime, totalPrice]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/bookings/owner/:ownerId', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM bookings WHERE owner_id = $1', [req.params.ownerId]);
    res.json(result.rows.map(row => ({
        id: row.id,
        spaceId: row.space_id,
        renterId: row.renter_id,
        ownerId: row.owner_id,
        startTime: row.start_time,
        endTime: row.end_time,
        totalPrice: parseFloat(row.total_price),
        status: row.status
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/bookings/:id/status', async (req, res) => {
  try {
    const result = await pool.query('UPDATE bookings SET status = $1 WHERE id = $2 RETURNING *', [req.body.status, req.params.id]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => console.log(`Server running on port ${port}`));
