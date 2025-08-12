const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../database/db');
const { generateCaptcha } = require('../utils/captcha');

const router = express.Router();

// Generate a new captcha challenge
router.get('/generate', (req, res) => {
  try {
    const captchaId = uuidv4();
    const captcha = generateCaptcha();
    const db = getDatabase();
    
    // Captcha expires in 10 minutes
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    db.run(
      'INSERT INTO captcha_sessions (id, challenge, answer, expires_at) VALUES (?, ?, ?, ?)',
      [captchaId, captcha.challenge, captcha.answer, expiresAt],
      function(err) {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to generate captcha' });
        }

        res.json({
          captchaId: captchaId,
          challenge: captcha.challenge,
          image: captcha.image
        });
      }
    );
  } catch (error) {
    console.error('Error generating captcha:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Verify captcha answer
router.post('/verify', (req, res) => {
  try {
    const { captchaId, answer } = req.body;

    if (!captchaId || !answer) {
      return res.status(400).json({ error: 'Captcha ID and answer are required' });
    }

    const db = getDatabase();

    db.get(
      'SELECT * FROM captcha_sessions WHERE id = ? AND expires_at > datetime("now") AND is_verified = 0',
      [captchaId],
      (err, session) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Database error' });
        }

        if (!session) {
          return res.status(400).json({ error: 'Invalid or expired captcha' });
        }

        const isCorrect = session.answer.toLowerCase() === answer.toLowerCase().trim();

        if (isCorrect) {
          // Mark as verified
          db.run(
            'UPDATE captcha_sessions SET is_verified = 1 WHERE id = ?',
            [captchaId],
            (err) => {
              if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ error: 'Failed to verify captcha' });
              }

              res.json({ success: true, verified: true });
            }
          );
        } else {
          res.json({ success: false, verified: false, error: 'Incorrect answer' });
        }
      }
    );
  } catch (error) {
    console.error('Error verifying captcha:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
