const express = require('express');
const router = express.Router();
const db = require('../config/database');

router.get('/', async (req, res) => {
  try {
    const { blockchain, collection, is_listed } = req.query;
    let query = 'SELECT * FROM nfts WHERE 1=1';
    const params = [];

    if (blockchain && blockchain !== 'all') { query += ' AND blockchain = ?'; params.push(blockchain); }
    if (collection) { query += ' AND collection_name = ?'; params.push(collection); }
    if (is_listed !== undefined) { query += ' AND is_listed = ?'; params.push(is_listed === 'true' ? 1 : 0); }
    query += ' ORDER BY created_at DESC';

    const [nfts] = await db.execute(query, params);
    res.json({ nfts });
  } catch (error) {
    console.error('Get NFTs error:', error);
    res.status(500).json({ error: 'Failed to fetch NFTs' });
  }
});

router.get('/user/:userId', async (req, res) => {
  try {
    const [nfts] = await db.execute(
      `SELECT n.*, un.purchase_price, un.purchase_date 
       FROM nfts n JOIN user_nfts un ON n.id = un.nft_id 
       WHERE un.user_id = ? ORDER BY un.purchase_date DESC`,
      [req.params.userId]
    );
    res.json({ nfts });
  } catch (error) {
    console.error('Get user NFTs error:', error);
    res.status(500).json({ error: 'Failed to fetch user NFTs' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM nfts WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'NFT not found' });
    res.json({ nft: rows[0] });
  } catch (error) {
    console.error('Get NFT error:', error);
    res.status(500).json({ error: 'Failed to fetch NFT' });
  }
});

router.post('/buy', async (req, res) => {
  try {
    const { user_id, nft_id, wallet_id, purchase_price } = req.body;
    await db.execute(
      'INSERT INTO user_nfts (user_id, nft_id, wallet_id, purchase_price) VALUES (?, ?, ?, ?)',
      [user_id, nft_id, wallet_id, purchase_price]
    );
    const [users] = await db.execute('SELECT wallet_address FROM users WHERE id = ?', [user_id]);
    if (users[0]) {
      await db.execute('UPDATE nfts SET owner_address = ?, is_listed = 0 WHERE id = ?', [users[0].wallet_address, nft_id]);
    }
    res.json({ message: 'NFT purchased successfully' });
  } catch (error) {
    console.error('Buy NFT error:', error);
    res.status(500).json({ error: 'Failed to purchase NFT' });
  }
});

module.exports = router;
