const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all tokens
router.get('/', async (req, res) => {
  try {
    const [tokens] = await db.execute('SELECT * FROM tokens ORDER BY market_cap DESC');
    res.json({ tokens });
  } catch (error) {
    console.error('Get tokens error:', error);
    res.status(500).json({ error: 'Failed to fetch tokens' });
  }
});

// Get token by symbol
router.get('/:symbol', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM tokens WHERE symbol = ?', [req.params.symbol]);
    const token = rows[0];
    
    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    res.json({ token });
  } catch (error) {
    console.error('Get token error:', error);
    res.status(500).json({ error: 'Failed to fetch token' });
  }
});

module.exports = router;
