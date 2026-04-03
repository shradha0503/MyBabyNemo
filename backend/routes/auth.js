const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const authController = require('../controllers/authController');

// In-memory login attempt tracker (resets on server restart)
const loginAttempts = {};
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

function checkAttempts(key) {
  const now = Date.now();
  if (!loginAttempts[key]) loginAttempts[key] = { count: 0, firstAttempt: now };
  const entry = loginAttempts[key];
  // Reset if lockout period passed
  if (now - entry.firstAttempt > LOCKOUT_MS) {
    loginAttempts[key] = { count: 0, firstAttempt: now };
  }
  return loginAttempts[key];
}

// Password strength validator: 8-10 chars, uppercase, lowercase, number
function validatePassword(password) {
  if (!password || password.length < 8 || password.length > 10) return false;
  if (!/[A-Z]/.test(password)) return false;
  if (!/[a-z]/.test(password)) return false;
  if (!/[0-9]/.test(password)) return false;
  return true;
}

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'All fields are required' });

    if (!validatePassword(password))
      return res.status(400).json({ error: 'Password must be 8-10 characters with uppercase, lowercase, and a number' });

    const [existing] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0)
      return res.status(400).json({ error: 'User already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const walletAddress = '0x' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    const [result] = await db.execute(
      'INSERT INTO users (name, email, password, wallet_address) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, walletAddress]
    );

    const token = jwt.sign(
      { userId: result.insertId, email },
      process.env.JWT_SECRET || 'default_secret',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: result.insertId, name, email, walletAddress }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required' });

    // Check login attempts
    const attempts = checkAttempts(email);
    if (attempts.count >= MAX_ATTEMPTS)
      return res.status(429).json({ error: 'Too many attempts, try later' });

    const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];
    if (!user) {
      loginAttempts[email].count++;
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      loginAttempts[email].count++;
      const remaining = MAX_ATTEMPTS - loginAttempts[email].count;
      return res.status(401).json({
        error: remaining > 0
          ? `Invalid credentials. ${remaining} attempt(s) remaining`
          : 'Too many attempts, try later'
      });
    }

    // Reset attempts on success
    delete loginAttempts[email];

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'default_secret',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, name: user.name, email: user.email, walletAddress: user.wallet_address }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Verify token
router.get('/verify', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token)
      return res.status(401).json({ error: 'No token provided' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret');

    const [rows] = await db.execute(
      'SELECT id, name, email, wallet_address, mobile_number FROM users WHERE id = ?',
      [decoded.userId]
    );
    const user = rows[0];
    if (!user)
      return res.status(401).json({ error: 'User not found' });

    res.json({ user: { id: user.id, name: user.name || '', email: user.email || '', walletAddress: user.wallet_address || '', mobile: user.mobile_number || '' } });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

router.post('/send-otp', authController.sendOtp);
router.post('/verify-otp', authController.verifyOtp);
router.post('/set-pin', authController.setPin);
router.post('/login-pin', authController.loginPin);

module.exports = router;
