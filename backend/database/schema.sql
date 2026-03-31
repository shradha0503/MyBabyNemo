-- Create Database
CREATE DATABASE IF NOT EXISTS crypto_wallet_db;
USE crypto_wallet_db;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    wallet_address VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_wallet (wallet_address)
);

-- Wallets Table
CREATE TABLE IF NOT EXISTS wallets (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    blockchain VARCHAR(50) NOT NULL,
    address VARCHAR(255) NOT NULL UNIQUE,
    balance DECIMAL(20, 8) DEFAULT 0.00000000,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_blockchain (blockchain)
);

-- Tokens Table
CREATE TABLE IF NOT EXISTS tokens (
    id INT PRIMARY KEY AUTO_INCREMENT,
    symbol VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    blockchain VARCHAR(50) NOT NULL,
    contract_address VARCHAR(255),
    decimals INT DEFAULT 18,
    logo_url TEXT,
    price_usd DECIMAL(20, 8) DEFAULT 0.00000000,
    market_cap DECIMAL(30, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_symbol (symbol),
    INDEX idx_blockchain (blockchain)
);

-- User Token Balances Table
CREATE TABLE IF NOT EXISTS user_token_balances (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    wallet_id INT NOT NULL,
    token_id INT NOT NULL,
    balance DECIMAL(30, 8) DEFAULT 0.00000000,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
    FOREIGN KEY (token_id) REFERENCES tokens(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_wallet_token (user_id, wallet_id, token_id),
    INDEX idx_user_id (user_id),
    INDEX idx_wallet_id (wallet_id)
);

-- Transactions Table
CREATE TABLE IF NOT EXISTS transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    wallet_id INT NOT NULL,
    transaction_hash VARCHAR(255) UNIQUE NOT NULL,
    transaction_type ENUM('send', 'receive', 'swap', 'nft_buy', 'nft_sell') NOT NULL,
    from_address VARCHAR(255) NOT NULL,
    to_address VARCHAR(255) NOT NULL,
    amount DECIMAL(30, 8) NOT NULL,
    token_symbol VARCHAR(20),
    blockchain VARCHAR(50) NOT NULL,
    status ENUM('pending', 'confirmed', 'failed') DEFAULT 'pending',
    gas_fee DECIMAL(20, 8),
    block_number BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_transaction_hash (transaction_hash),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- NFTs Table
CREATE TABLE IF NOT EXISTS nfts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    token_id VARCHAR(255) NOT NULL,
    contract_address VARCHAR(255) NOT NULL,
    blockchain VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    image_url TEXT,
    metadata_url TEXT,
    owner_address VARCHAR(255),
    creator_address VARCHAR(255),
    price DECIMAL(20, 8),
    currency VARCHAR(20),
    collection_name VARCHAR(255),
    rarity VARCHAR(50),
    attributes JSON,
    is_listed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_nft (contract_address, token_id, blockchain),
    INDEX idx_owner (owner_address),
    INDEX idx_blockchain (blockchain),
    INDEX idx_collection (collection_name),
    INDEX idx_listed (is_listed)
);

-- User NFTs Table (Ownership)
CREATE TABLE IF NOT EXISTS user_nfts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    nft_id INT NOT NULL,
    wallet_id INT NOT NULL,
    purchase_price DECIMAL(20, 8),
    purchase_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (nft_id) REFERENCES nfts(id) ON DELETE CASCADE,
    FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_nft (user_id, nft_id),
    INDEX idx_user_id (user_id),
    INDEX idx_nft_id (nft_id)
);

-- Swap History Table
CREATE TABLE IF NOT EXISTS swap_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    wallet_id INT NOT NULL,
    from_token_id INT NOT NULL,
    to_token_id INT NOT NULL,
    from_amount DECIMAL(30, 8) NOT NULL,
    to_amount DECIMAL(30, 8) NOT NULL,
    exchange_rate DECIMAL(30, 8) NOT NULL,
    transaction_hash VARCHAR(255),
    status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
    FOREIGN KEY (from_token_id) REFERENCES tokens(id),
    FOREIGN KEY (to_token_id) REFERENCES tokens(id),
    INDEX idx_user_id (user_id),
    INDEX idx_created_at (created_at)
);

-- Price History Table (for charts)
CREATE TABLE IF NOT EXISTS price_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    token_id INT NOT NULL,
    price_usd DECIMAL(20, 8) NOT NULL,
    volume_24h DECIMAL(30, 2),
    market_cap DECIMAL(30, 2),
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (token_id) REFERENCES tokens(id) ON DELETE CASCADE,
    INDEX idx_token_id (token_id),
    INDEX idx_recorded_at (recorded_at)
);

-- Insert Sample Tokens
INSERT INTO tokens (symbol, name, blockchain, decimals, price_usd, market_cap) VALUES
('BTC', 'Bitcoin', 'Bitcoin', 8, 67432.12, 1320000000000.00),
('ETH', 'Ethereum', 'Ethereum', 18, 3521.87, 423000000000.00),
('SOL', 'Solana', 'Solana', 9, 178.45, 78000000000.00),
('BNB', 'BNB', 'BNB Chain', 18, 612.33, 94000000000.00),
('USDT', 'Tether', 'Ethereum', 6, 1.00, 95000000000.00),
('USDC', 'USD Coin', 'Ethereum', 6, 1.00, 28000000000.00),
('ADA', 'Cardano', 'Cardano', 6, 0.58, 20000000000.00),
('MATIC', 'Polygon', 'Polygon', 18, 0.89, 8200000000.00)
ON DUPLICATE KEY UPDATE price_usd=VALUES(price_usd);

-- Insert Sample NFTs
INSERT INTO nfts (token_id, contract_address, blockchain, name, description, image_url, owner_address, creator_address, price, currency, collection_name, is_listed) VALUES
('2481', '0x1234...abcd', 'Ethereum', 'Cosmic Ape #2481', 'Rare cosmic ape from the galaxy collection', 'https://img.decrypt.co/insecure/rs:fit:3840:0:0:0/plain/https://cdn.decrypt.co/wp-content/uploads/2020/08/Webp.net-resizeimage-53-gID_6.jpg@webp', '0x1a2b...3c4d', '0xCreator1', 2.5, 'ETH', 'Cosmic Apes', TRUE),
('891', '0x5678...efgh', 'Ethereum', 'Pixel Dragon #891', 'Legendary pixel art dragon', 'https://preview.redd.it/breeze-of-skies-new-pixel-dragon-made-by-me-v0-z97cmkozhrze1.png', '0x5e6f...7g8h', '0xCreator2', 1.2, 'ETH', 'Pixel Dragons', TRUE),
('142', 'Sol9k...mN2p', 'Solana', 'Solana Punk #142', 'Cool punk on Solana blockchain', 'https://images.unsplash.com/photo-1635322966219-b75ed372eb01', 'Hx9k...mN2p', 'SolCreator1', 45, 'SOL', 'Solana Punks', TRUE)
ON DUPLICATE KEY UPDATE price=VALUES(price);
