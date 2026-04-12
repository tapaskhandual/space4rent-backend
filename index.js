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

// --- SPACES API ---

app.get('/api/spaces', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM spaces ORDER BY rating DESC');
    const spaces = result.rows.map(row => ({
      id: row.id,
      ownerId: row.owner_id,
      title: row.title,
      description: row.description,
      address: row.address,
      latitude: row.latitude,
      longitude: row.longitude,
      pricePerHour: parseFloat(row.price_per_hour),
      pricePerDay: parseFloat(row.price_per_day),
      pricePerMonth: parseFloat(row.price_per_month),
      type: row.type,
      amenities: row.amenities || [],
      imageUrl: row.image_url,
      rating: parseFloat(row.rating),
      reviewCount: row.review_count,
      isAvailable: row.is_available
    }));
    res.json(spaces);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/spaces', async (req, res) => {
  const { id, ownerId, title, description, address, pricePerHour, pricePerDay, pricePerMonth, type, amenities, imageUrl } = req.body;
  try {
    const query = `
      INSERT INTO spaces (id, owner_id, title, description, address, price_per_hour, price_per_day, price_per_month, type, amenities, image_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`;
    const values = [id, ownerId, title, description, address, pricePerHour, pricePerDay, pricePerMonth, type, amenities, imageUrl];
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
    const query = `INSERT INTO bookings (id, space_id, renter_id, owner_id, start_time, end_time, total_price) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`;
    const result = await pool.query(query, [id, spaceId, renterId, ownerId, startTime, endTime, totalPrice]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/bookings/owner/:ownerId', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM bookings WHERE owner_id = $1', [req.params.ownerId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => console.log(`Server running on port ${port}`));
