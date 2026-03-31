const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const MOBILE_REGEX = /^\+?[0-9]{7,15}$/;
const OTP_REGEX = /^\d{6}$/;
const PIN_REGEX = /^\d{4}$/;

// 3.1 Send OTP
async function sendOtp(req, res) {
  try {
    const { mobile_number } = req.body;

    if (!mobile_number || !MOBILE_REGEX.test(mobile_number)) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }

    const otp = crypto.randomInt(100000, 999999).toString();

    // Delete any existing OTP session for this mobile
    await db.execute('DELETE FROM otp_sessions WHERE mobile_number = ?', [mobile_number]);

    // Insert new OTP session with 5-minute expiry
    await db.execute(
      'INSERT INTO otp_sessions (mobile_number, otp_code, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))',
      [mobile_number, otp]
    );

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV] OTP for ${mobile_number}: ${otp}`);
      // In dev mode, also return OTP in response for easy testing
      return res.status(200).json({ message: 'OTP sent successfully', dev_otp: otp });
    }

    // Production: send real SMS via Twilio
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      await twilio.messages.create({
        body: `Your BabyNemo OTP is: ${otp}. Valid for 5 minutes.`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: mobile_number,
      });
    }

    return res.status(200).json({ message: 'OTP sent successfully' });
  } catch (error) {
    console.error('sendOtp error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// 3.2 Verify OTP
async function verifyOtp(req, res) {
  try {
    const { mobile_number, otp_code } = req.body;

    if (!mobile_number || !MOBILE_REGEX.test(mobile_number)) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }
    if (!otp_code || !OTP_REGEX.test(otp_code)) {
      return res.status(400).json({ error: 'Invalid OTP format' });
    }

    // Find a valid, non-expired session
    const [sessions] = await db.execute(
      'SELECT * FROM otp_sessions WHERE mobile_number = ? AND otp_code = ? AND expires_at > NOW() LIMIT 1',
      [mobile_number, otp_code]
    );

    if (sessions.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    // Delete the used session (single-use)
    await db.execute('DELETE FROM otp_sessions WHERE id = ?', [sessions[0].id]);

    // Upsert user
    const [users] = await db.execute(
      'SELECT * FROM users WHERE mobile_number = ? LIMIT 1',
      [mobile_number]
    );

    let hasPin = false;
    if (users.length === 0) {
      await db.execute(
        'INSERT INTO users (mobile_number, name, email, password) VALUES (?, ?, ?, ?)',
        [mobile_number, '', '', '']
      );
    } else {
      hasPin = users[0].pin !== null && users[0].pin !== '';
    }

    return res.status(200).json({ verified: true, has_pin: hasPin });
  } catch (error) {
    console.error('verifyOtp error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// 3.3 Set PIN
async function setPin(req, res) {
  try {
    const { mobile_number, pin } = req.body;

    if (!mobile_number || !MOBILE_REGEX.test(mobile_number)) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }
    if (!pin || !PIN_REGEX.test(pin)) {
      return res.status(400).json({ error: 'PIN must be exactly 4 digits' });
    }

    const [users] = await db.execute(
      'SELECT * FROM users WHERE mobile_number = ? LIMIT 1',
      [mobile_number]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const hashedPin = await bcrypt.hash(pin, 10);
    await db.execute('UPDATE users SET pin = ? WHERE mobile_number = ?', [hashedPin, mobile_number]);

    const token = jwt.sign(
      { userId: users[0].id, mobile: mobile_number },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({ message: 'PIN set successfully', token });
  } catch (error) {
    console.error('setPin error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// 3.4 Login with PIN
async function loginPin(req, res) {
  try {
    const { mobile_number, pin } = req.body;

    if (!mobile_number || !MOBILE_REGEX.test(mobile_number)) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }
    if (!pin || !PIN_REGEX.test(pin)) {
      return res.status(400).json({ error: 'Invalid PIN format' });
    }

    const [users] = await db.execute(
      'SELECT * FROM users WHERE mobile_number = ? LIMIT 1',
      [mobile_number]
    );

    const user = users[0];
    if (!user || !user.pin) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(pin, user.pin);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, mobile: mobile_number },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      message: 'Login successful',
      token,
      user: { id: user.id, name: user.name, mobile_number: user.mobile_number },
    });
  } catch (error) {
    console.error('loginPin error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { sendOtp, verifyOtp, setPin, loginPin };
