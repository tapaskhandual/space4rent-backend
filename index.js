const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Required for Neon and Render
  }
});

// GET: Fetch all spaces
app.get('/api/spaces', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM spaces');
    
    // Map database snake_case to Android's camelCase
    const spaces = result.rows.map(row => ({
      id: row.id,
      ownerId: row.owner_id,
      title: row.title,
      description: row.description,
      address: row.address,
      pricePerHour: parseFloat(row.price_per_hour),
      type: row.type,
      imageUrl: row.image_url
    }));
    
    res.json(spaces);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// POST: Register a new space
app.post('/api/spaces', async (req, res) => {
  const { id, ownerId, title, description, address, pricePerHour, type, imageUrl } = req.body;
  
  try {
    const query = `
      INSERT INTO spaces (id, owner_id, title, description, address, price_per_hour, type, image_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    const values = [id, ownerId, title, description, address, pricePerHour, type, imageUrl];
    
    const result = await pool.query(query, values);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});