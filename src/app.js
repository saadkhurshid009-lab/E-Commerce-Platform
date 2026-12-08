const crypto = require('crypto');
const express = require('express');
const { pool } = require('./db');

const app = express();
app.use(express.json());

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

app.post('/users', async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({
      error: 'name, email, and password are required',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  try {
    const passwordHash = hashPassword(String(password));
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [String(name).trim(), normalizedEmail, passwordHash]
    );

    return res.status(201).json({
      user: result.rows[0],
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'A user with this email already exists',
      });
    }

    return res.status(500).json({
      error: 'Internal server error',
    });
  }
});

module.exports = app;
