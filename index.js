const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection to Neon DB
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Required for Neon and Render
  }
});

// --- SPACES API ---

// GET: Fetch all spaces (Discovery)
app.get('/api/spaces', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM spaces ORDER BY rating DESC');
    
    // Map database snake_case to Android's camelCase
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
    console.error(err.message);
    res.status(500).json({ error: "Server error while fetching spaces" });
  }
});

// POST: Register a new space (Owner)
app.post('/api/spaces', async (req, res) => {
  const { 
    id, ownerId, title, description, address, latitude, longitude,
    pricePerHour, pricePerDay, pricePerMonth, type, amenities, imageUrl 
  } = req.body;
  
  try {
    const query = `
      INSERT INTO spaces (
        id, owner_id, title, description, address, latitude, longitude, 
        price_per_hour, price_per_day, price_per_month, type, amenities, image_url
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;
    const values = [
      id, ownerId, title, description, address, latitude, longitude,
      pricePerHour, pricePerDay, pricePerMonth, type, amenities, imageUrl
    ];
    
    const result = await pool.query(query, values);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error while adding space" });
  }
});

// --- BOOKINGS API ---

// POST: Create a new booking request (Renter)
app.post('/api/bookings', async (req, res) => {
  const { id, spaceId, renterId, ownerId, startTime, endTime, totalPrice } = req.body;
  try {
    const query = `
      INSERT INTO bookings (id, space_id, renter_id, owner_id, start_time, end_time, total_price, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
      RETURNING *
    `;
    const result = await pool.query(query, [id, spaceId, renterId, ownerId, startTime, endTime, totalPrice]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error while creating booking" });
  }
});

// GET: Get all bookings for an owner (Dashboard)
app.get('/api/bookings/owner/:ownerId', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM bookings WHERE owner_id = $1 ORDER BY created_at DESC', 
      [req.params.ownerId]
    );
    
    const bookings = result.rows.map(row => ({
        id: row.id,
        spaceId: row.space_id,
        renterId: row.renter_id,
        ownerId: row.owner_id,
        startTime: row.start_time,
        endTime: row.end_time,
        totalPrice: parseFloat(row.total_price),
        status: row.status
    }));
    
    res.json(bookings);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error while fetching bookings" });
  }
});

// PATCH: Update booking status (Accept/Reject)
app.patch('/api/bookings/:bookingId/status', async (req, res) => {
  const { bookingId } = req.params;
  const { status } = req.body;
  
  try {
    const query = `
      UPDATE bookings 
      SET status = $1 
      WHERE id = $2 
      RETURNING *
    `;
    const result = await pool.query(query, [status, bookingId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Booking not found" });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error while updating status" });
  }
});

// Start Server
app.listen(port, () => {
  console.log(`Space4Rent Server running on port ${port}`);
});
