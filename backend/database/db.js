const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'tempmail.db');
let db;

const initDatabase = () => {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        reject(err);
        return;
      }
      console.log('Connected to SQLite database');
      
      // Create tables
      db.serialize(() => {
        // Temporary emails table
        db.run(`CREATE TABLE IF NOT EXISTS temp_emails (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          expires_at DATETIME NOT NULL,
          is_active BOOLEAN DEFAULT 1
        )`);

        // Received emails table
        db.run(`CREATE TABLE IF NOT EXISTS received_emails (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          temp_email_id TEXT NOT NULL,
          sender TEXT NOT NULL,
          subject TEXT,
          body TEXT,
          html_body TEXT,
          received_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          is_read BOOLEAN DEFAULT 0,
          FOREIGN KEY (temp_email_id) REFERENCES temp_emails (id)
        )`);

        // Captcha sessions table
        db.run(`CREATE TABLE IF NOT EXISTS captcha_sessions (
          id TEXT PRIMARY KEY,
          challenge TEXT NOT NULL,
          answer TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          expires_at DATETIME NOT NULL,
          is_verified BOOLEAN DEFAULT 0
        )`);

        console.log('Database tables created successfully');
        resolve();
      });
    });
  });
};

const getDatabase = () => {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
};

const cleanupExpiredEmails = () => {
  const now = new Date().toISOString();
  
  db.serialize(() => {
    // Delete expired captcha sessions
    db.run('DELETE FROM captcha_sessions WHERE expires_at < ?', [now]);
    
    // Delete emails for expired temp email addresses
    db.run(`DELETE FROM received_emails 
            WHERE temp_email_id IN (
              SELECT id FROM temp_emails WHERE expires_at < ?
            )`, [now]);
    
    // Delete expired temp email addresses
    db.run('DELETE FROM temp_emails WHERE expires_at < ?', [now], function(err) {
      if (err) {
        console.error('Cleanup error:', err);
      } else {
        console.log(`Cleaned up ${this.changes} expired email addresses`);
      }
    });
  });
};

module.exports = {
  initDatabase,
  getDatabase,
  cleanupExpiredEmails
};
