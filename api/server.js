const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const app = express();
const port = process.env.API_PORT || 3000;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'appdb',
  user: process.env.DB_USER || 'appuser',
  password: process.env.DB_PASSWORD || 'apppassword',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

app.use(helmet());
app.use(cors());
app.use(express.json());

async function testDatabaseConnection() {
  try {
    const client = await pool.connect();
    console.log('Connexion DB OK');
    client.release();
  } catch (err) {
    console.error('Erreur DB:', err.message);
  }
}

app.get('/status', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'API',
    version: '1.0.0'
  });
});

app.get('/items', async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT * FROM items ORDER BY created_at DESC');
    client.release();
    
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (err) {
    console.error('Erreur:', err);
    res.status(500).json({
      success: false,
      error: 'Erreur serveur'
    });
  }
});

app.post('/items', async (req, res) => {
  try {
    const { title, description } = req.body;
    
    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'Titre requis'
      });
    }

    const client = await pool.connect();
    const result = await client.query(
      'INSERT INTO items (title, description) VALUES ($1, $2) RETURNING *',
      [title, description || '']
    );
    client.release();
    
    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    console.error('Erreur:', err);
    res.status(500).json({
      success: false,
      error: 'Erreur serveur'
    });
  }
});

app.get('/health', async (req, res) => {
  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    
    res.status(200).json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(503).json({
      status: 'unhealthy',
      database: 'disconnected',
      error: err.message,
      timestamp: new Date().toISOString()
    });
  }
});

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route non trouvée'
  });
});

app.use((err, req, res, next) => {
  console.error('Erreur:', err);
  res.status(500).json({
    success: false,
    error: 'Erreur serveur'
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`API sur le port ${port}`);
  testDatabaseConnection();
});

process.on('SIGTERM', () => {
  console.log('Arrêt...');
  pool.end(() => {
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('Arrêt...');
  pool.end(() => {
    process.exit(0);
  });
});
