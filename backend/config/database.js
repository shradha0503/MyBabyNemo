const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// First connect WITHOUT database to create it if missing
async function ensureDatabase() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306,
  });
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'crypto_wallet_db'}\``);
  await conn.end();
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'crypto_wallet_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
});

async function initializeDatabase() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        wallet_address VARCHAR(255) UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS wallets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        blockchain VARCHAR(100) NOT NULL,
        address VARCHAR(255) NOT NULL UNIQUE,
        balance DECIMAL(20,8) DEFAULT 0.0,
        is_primary TINYINT(1) DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS tokens (
        id INT AUTO_INCREMENT PRIMARY KEY,
        symbol VARCHAR(20) NOT NULL,
        name VARCHAR(255) NOT NULL,
        blockchain VARCHAR(100) NOT NULL,
        contract_address VARCHAR(255),
        decimals INT DEFAULT 18,
        logo_url TEXT,
        price_usd DECIMAL(20,8) DEFAULT 0.0,
        market_cap DECIMAL(30,2),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        wallet_id INT NOT NULL,
        transaction_hash VARCHAR(255) UNIQUE NOT NULL,
        transaction_type VARCHAR(50) NOT NULL,
        from_address VARCHAR(255) NOT NULL,
        to_address VARCHAR(255) NOT NULL,
        amount DECIMAL(20,8) NOT NULL,
        token_symbol VARCHAR(20),
        blockchain VARCHAR(100) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        gas_fee DECIMAL(20,8),
        block_number INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS nfts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        token_id VARCHAR(255) NOT NULL,
        contract_address VARCHAR(255) NOT NULL,
        blockchain VARCHAR(100) NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        image_url TEXT,
        metadata_url TEXT,
        owner_address VARCHAR(255),
        creator_address VARCHAR(255),
        price DECIMAL(20,8),
        currency VARCHAR(20),
        collection_name VARCHAR(255),
        rarity VARCHAR(50),
        attributes TEXT,
        is_listed TINYINT(1) DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS user_nfts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        nft_id INT NOT NULL,
        wallet_id INT NOT NULL,
        purchase_price DECIMAL(20,8),
        purchase_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (nft_id) REFERENCES nfts(id) ON DELETE CASCADE,
        FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS swap_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        wallet_id INT NOT NULL,
        from_token_id INT NOT NULL,
        to_token_id INT NOT NULL,
        from_amount DECIMAL(20,8) NOT NULL,
        to_amount DECIMAL(20,8) NOT NULL,
        exchange_rate DECIMAL(20,8) NOT NULL,
        transaction_hash VARCHAR(255),
        status VARCHAR(50) DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
        FOREIGN KEY (from_token_id) REFERENCES tokens(id),
        FOREIGN KEY (to_token_id) REFERENCES tokens(id)
      )
    `);

    // OTP sessions table (task 1.1)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS otp_sessions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        mobile_number VARCHAR(20) NOT NULL,
        otp_code CHAR(6) NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_mobile (mobile_number),
        INDEX idx_expires (expires_at)
      )
    `);

    // Additive columns on users (tasks 1.2 & 1.3) - compatible with older MySQL versions
    const [cols] = await conn.query(`SHOW COLUMNS FROM users LIKE 'mobile_number'`);
    if (cols.length === 0) {
      await conn.query(`ALTER TABLE users ADD COLUMN mobile_number VARCHAR(20) UNIQUE`);
    }
    const [pinCols] = await conn.query(`SHOW COLUMNS FROM users LIKE 'pin'`);
    if (pinCols.length === 0) {
      await conn.query(`ALTER TABLE users ADD COLUMN pin VARCHAR(255)`);
    }

    // Sample tokens
    const [rows] = await conn.query('SELECT COUNT(*) as count FROM tokens');
    if (rows[0].count === 0) {
      await conn.query(`
        INSERT INTO tokens (symbol, name, blockchain, decimals, price_usd, market_cap) VALUES
        ('BTC','Bitcoin','Bitcoin',8,67432.12,1320000000000.00),
        ('ETH','Ethereum','Ethereum',18,3521.87,423000000000.00),
        ('SOL','Solana','Solana',9,178.45,78000000000.00),
        ('BNB','BNB','BNB Chain',18,612.33,94000000000.00),
        ('USDT','Tether','Ethereum',6,1.00,95000000000.00),
        ('USDC','USD Coin','Ethereum',6,1.00,28000000000.00),
        ('ADA','Cardano','Cardano',6,0.58,20000000000.00),
        ('MATIC','Polygon','Polygon',18,0.89,8200000000.00)
      `);
      console.log('✅ Sample tokens inserted');
    }

    console.log('✅ MySQL Database initialized successfully');
  } finally {
    conn.release();
  }
}

// Helper: SQLite-style .prepare().get() → MySQL async equivalent
// Routes use db.prepare(...).get/run — we expose a compatibility shim
pool.prepare = (sql) => ({
  get: async (...params) => {
    const [rows] = await pool.execute(sql, params);
    return rows[0] ?? null;
  },
  run: async (...params) => {
    const [result] = await pool.execute(sql, params);
    return { lastInsertRowid: result.insertId, changes: result.affectedRows };
  },
  all: async (...params) => {
    const [rows] = await pool.execute(sql, params);
    return rows;
  },
});

ensureDatabase()
  .then(() => initializeDatabase())
  .then(() => console.log('✅ MySQL connected:', process.env.DB_NAME))
  .catch((err) => {
    console.error('❌ MySQL connection failed:', err.message);
    process.exit(1);
  });

module.exports = pool;
