const express = require('express');
const router = express.Router();
const db = require('../config/database');

router.get('/user/:userId', async (req, res) => {
  try {
    const [wallets] = await db.execute(
      'SELECT * FROM wallets WHERE user_id = ? ORDER BY is_primary DESC, created_at DESC',
      [req.params.userId]
    );
    res.json({ wallets });
  } catch (error) {
    console.error('Get wallets error:', error);
    res.status(500).json({ error: 'Failed to fetch wallets' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { user_id, blockchain, address, is_primary } = req.body;
    const [result] = await db.execute(
      'INSERT INTO wallets (user_id, blockchain, address, is_primary) VALUES (?, ?, ?, ?)',
      [user_id, blockchain, address, is_primary ? 1 : 0]
    );
    res.status(201).json({ message: 'Wallet created successfully', walletId: result.insertId });
  } catch (error) {
    console.error('Create wallet error:', error);
    res.status(500).json({ error: 'Failed to create wallet' });
  }
});

router.get('/:id/balance', async (req, res) => {
  try {
    const [tokens] = await db.execute('SELECT * FROM tokens LIMIT 5');
    const balances = tokens.map(token => ({
      symbol: token.symbol,
      name: token.name,
      balance: Math.random() * 10,
      price_usd: token.price_usd,
      value_usd: (Math.random() * 10) * token.price_usd
    }));
    res.json({ balances });
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({ error: 'Failed to fetch balance' });
  }
});

module.exports = router;
