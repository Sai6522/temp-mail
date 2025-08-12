const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../database/db');
const { verifyCaptcha } = require('../utils/captcha');
const DomainConfig = require('../utils/domainConfig');

const router = express.Router();
const domainConfig = new DomainConfig();

// Generate a new temporary email
router.post('/generate', async (req, res) => {
  try {
    const { captchaId, captchaAnswer } = req.body;

    if (!captchaId || !captchaAnswer) {
      return res.status(400).json({ error: 'Captcha verification required' });
    }

    // Verify captcha
    const isValidCaptcha = await verifyCaptcha(captchaId, captchaAnswer);
    if (!isValidCaptcha) {
      return res.status(400).json({ error: 'Invalid captcha' });
    }

    const db = getDatabase();
    const emailId = uuidv4();
    const randomString = Math.random().toString(36).substring(2, 10);
    const domain = domainConfig.getRandomDomain();
    const email = `${randomString}@${domain}`;
    
    // Email expires in 1 hour
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    db.run(
      'INSERT INTO temp_emails (id, email, expires_at) VALUES (?, ?, ?)',
      [emailId, email, expiresAt],
      function(err) {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to generate email' });
        }

        res.json({
          id: emailId,
          email: email,
          expiresAt: expiresAt
        });
      }
    );
  } catch (error) {
    console.error('Error generating email:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get emails for a temporary email address
router.get('/:emailId/messages', (req, res) => {
  try {
    const { emailId } = req.params;
    const db = getDatabase();

    // First check if the email exists and is not expired
    db.get(
      'SELECT * FROM temp_emails WHERE id = ? AND expires_at > datetime("now") AND is_active = 1',
      [emailId],
      (err, tempEmail) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Database error' });
        }

        if (!tempEmail) {
          return res.status(404).json({ error: 'Email not found or expired' });
        }

        // Get all messages for this email
        db.all(
          `SELECT id, sender, subject, body, html_body, received_at, is_read 
           FROM received_emails 
           WHERE temp_email_id = ? 
           ORDER BY received_at DESC`,
          [emailId],
          (err, messages) => {
            if (err) {
              console.error('Database error:', err);
              return res.status(500).json({ error: 'Failed to fetch messages' });
            }

            res.json({
              email: tempEmail.email,
              expiresAt: tempEmail.expires_at,
              messages: messages || []
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark message as read
router.patch('/message/:messageId/read', (req, res) => {
  try {
    const { messageId } = req.params;
    const db = getDatabase();

    db.run(
      'UPDATE received_emails SET is_read = 1 WHERE id = ?',
      [messageId],
      function(err) {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to mark as read' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'Message not found' });
        }

        res.json({ success: true });
      }
    );
  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a temporary email
router.delete('/:emailId', (req, res) => {
  try {
    const { emailId } = req.params;
    const db = getDatabase();

    db.serialize(() => {
      // Delete all messages for this email
      db.run('DELETE FROM received_emails WHERE temp_email_id = ?', [emailId]);
      
      // Delete the temp email
      db.run('DELETE FROM temp_emails WHERE id = ?', [emailId], function(err) {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to delete email' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'Email not found' });
        }

        res.json({ success: true });
      });
    });
  } catch (error) {
    console.error('Error deleting email:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Extend email expiration (add 1 hour)
router.patch('/:emailId/extend', (req, res) => {
  try {
    const { emailId } = req.params;
    const db = getDatabase();
    
    // Extend by 1 hour from current time
    const newExpiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    db.run(
      'UPDATE temp_emails SET expires_at = ? WHERE id = ? AND expires_at > datetime("now")',
      [newExpiresAt, emailId],
      function(err) {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to extend email' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'Email not found or already expired' });
        }

        res.json({ 
          success: true, 
          newExpiresAt: newExpiresAt 
        });
      }
    );
  } catch (error) {
    console.error('Error extending email:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
