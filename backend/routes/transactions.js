const express = require('express');
const router = express.Router();
const db = require('../config/database');

router.get('/user/:userId', async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const [transactions] = await db.execute(
      'SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [req.params.userId, parseInt(limit), parseInt(offset)]
    );
    res.json({ transactions });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

router.get('/:hash', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM transactions WHERE transaction_hash = ?', [req.params.hash]);
    if (!rows[0]) return res.status(404).json({ error: 'Transaction not found' });
    res.json({ transaction: rows[0] });
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({ error: 'Failed to fetch transaction' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { user_id, wallet_id, transaction_type, from_address, to_address, amount, token_symbol, blockchain } = req.body;
    const transaction_hash = '0x' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const [result] = await db.execute(
      `INSERT INTO transactions (user_id, wallet_id, transaction_hash, transaction_type, from_address, to_address, amount, token_symbol, blockchain, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [user_id, wallet_id, transaction_hash, transaction_type, from_address, to_address, amount, token_symbol, blockchain]
    );
    res.status(201).json({ message: 'Transaction created successfully', transactionId: result.insertId, transactionHash: transaction_hash });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

module.exports = router;
