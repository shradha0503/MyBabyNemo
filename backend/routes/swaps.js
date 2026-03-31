const express = require('express');
const router = express.Router();
const db = require('../config/database');

router.get('/user/:userId', async (req, res) => {
  try {
    const [swaps] = await db.execute(
      `SELECT sh.*, ft.symbol as from_symbol, ft.name as from_name, tt.symbol as to_symbol, tt.name as to_name
       FROM swap_history sh
       JOIN tokens ft ON sh.from_token_id = ft.id
       JOIN tokens tt ON sh.to_token_id = tt.id
       WHERE sh.user_id = ? ORDER BY sh.created_at DESC`,
      [req.params.userId]
    );
    res.json({ swaps });
  } catch (error) {
    console.error('Get swap history error:', error);
    res.status(500).json({ error: 'Failed to fetch swap history' });
  }
});

router.get('/rate/:fromSymbol/:toSymbol', async (req, res) => {
  try {
    const { fromSymbol, toSymbol } = req.params;
    const [fromRows] = await db.execute('SELECT price_usd FROM tokens WHERE symbol = ?', [fromSymbol]);
    const [toRows] = await db.execute('SELECT price_usd FROM tokens WHERE symbol = ?', [toSymbol]);
    if (!fromRows[0] || !toRows[0]) return res.status(404).json({ error: 'Token not found' });
    const rate = parseFloat(fromRows[0].price_usd) / parseFloat(toRows[0].price_usd);
    res.json({ fromSymbol, toSymbol, rate: rate.toFixed(8), fromPrice: fromRows[0].price_usd, toPrice: toRows[0].price_usd });
  } catch (error) {
    console.error('Get exchange rate error:', error);
    res.status(500).json({ error: 'Failed to fetch exchange rate' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { user_id, wallet_id, from_token_id, to_token_id, from_amount, to_amount, exchange_rate } = req.body;
    const transaction_hash = '0x' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const [result] = await db.execute(
      `INSERT INTO swap_history (user_id, wallet_id, from_token_id, to_token_id, from_amount, to_amount, exchange_rate, transaction_hash, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'completed')`,
      [user_id, wallet_id, from_token_id, to_token_id, from_amount, to_amount, exchange_rate, transaction_hash]
    );
    res.status(201).json({ message: 'Swap completed successfully', swapId: result.insertId, transactionHash: transaction_hash });
  } catch (error) {
    console.error('Create swap error:', error);
    res.status(500).json({ error: 'Failed to complete swap' });
  }
});

module.exports = router;
