# Temporary Email System

A real-time temporary email service that generates disposable email addresses and receives actual SMTP messages. Built with Node.js, Express, SQLite, and Haraka SMTP server.

## Features

- **Real-time Email Reception**: Receives actual SMTP emails through Haraka server
- **Temporary Email Generation**: Creates disposable email addresses with expiration times
- **Database Storage**: Stores emails in SQLite database with proper relationships
- **REST API**: Full API for creating emails and retrieving messages
- **Captcha Protection**: Simple math captcha to prevent abuse
- **Custom Domain Support**: Uses configurable subdomain for email addresses

## System Architecture

- **Express API Server**: Runs on port 3000 for web interface and API
- **Haraka SMTP Server**: Runs on port 2527 for receiving emails
- **SQLite Database**: Stores temporary emails and received messages
- **Custom Haraka Plugin**: Processes incoming emails and stores in database

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn package manager
- Linux/Unix environment (tested on Linux)

## Manual Installation

### 1. Install Dependencies

```bash
# Core dependencies
npm install express sqlite3 cors body-parser

# Haraka SMTP server and email processing
npm install haraka mailparser smtp-server

# Optional: For testing SMTP functionality
pip3 install secure-smtplib  # Python SMTP client
```

### 2. Initialize Database

```bash
# Create the SQLite database and tables
node -e "
const Database = require('sqlite3').Database;
const db = new Database('./temp_emails.db');

db.serialize(() => {
  // Create temp_emails table
  db.run(\`CREATE TABLE IF NOT EXISTS temp_emails (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL
  )\`);

  // Create received_emails table
  db.run(\`CREATE TABLE IF NOT EXISTS received_emails (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    temp_email_id INTEGER,
    sender TEXT NOT NULL,
    subject TEXT,
    body TEXT,
    html_body TEXT,
    received_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_read INTEGER DEFAULT 0,
    FOREIGN KEY (temp_email_id) REFERENCES temp_emails (id)
  )\`);

  console.log('Database initialized successfully');
});

db.close();
"
```

### 3. Setup Haraka SMTP Server

```bash
# Create Haraka directory structure
mkdir -p haraka-server/plugins

# Initialize Haraka configuration
cd haraka-server
npx haraka -i .
```

### 4. Configure Haraka

Create the following configuration files:

**haraka-server/config/smtp.ini**:
```ini
listen=[::0]:2527,0.0.0.0:2527
```

**haraka-server/config/host_list**:
```
mail9b14fd1d.temp-email.local
```

**haraka-server/config/plugins**:
```
tempmail_queue
```

### 5. Create Custom Haraka Plugin

**haraka-server/plugins/tempmail_queue.js**:
```javascript
const sqlite3 = require('sqlite3').verbose();
const { simpleParser } = require('mailparser');
const path = require('path');

// Database path relative to the main project directory
const dbPath = path.join(__dirname, '../../temp_emails.db');

exports.hook_queue = function(next, connection) {
    const plugin = this;
    
    // Get the email data
    const transaction = connection.transaction;
    const email_data = transaction.message_stream.get_data();
    
    // Parse the email
    simpleParser(email_data, (err, parsed) => {
        if (err) {
            plugin.logerror('Error parsing email: ' + err.message);
            return next();
        }
        
        // Extract email details
        const sender = parsed.from ? parsed.from.text : 'unknown';
        const subject = parsed.subject || '';
        const textBody = parsed.text || '';
        const htmlBody = parsed.html || '';
        
        // Get recipients
        const recipients = transaction.rcpt_to.map(rcpt => rcpt.address());
        
        plugin.loginfo('Processing email from: ' + sender);
        plugin.loginfo('Recipients: ' + recipients.join(', '));
        plugin.loginfo('Subject: ' + subject);
        
        // Open database connection
        const db = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                plugin.logerror('Database connection error: ' + err.message);
                return next();
            }
        });
        
        // Process each recipient
        recipients.forEach(recipient => {
            // Find matching temporary email (using LIKE for subdomain matching)
            const emailPattern = recipient.split('@')[0] + '@%';
            
            db.get(
                'SELECT id FROM temp_emails WHERE email LIKE ? AND expires_at > datetime("now")',
                [emailPattern],
                (err, row) => {
                    if (err) {
                        plugin.logerror('Database query error: ' + err.message);
                        return;
                    }
                    
                    if (row) {
                        // Store the email
                        db.run(
                            'INSERT INTO received_emails (temp_email_id, sender, subject, body, html_body) VALUES (?, ?, ?, ?, ?)',
                            [row.id, sender, subject, textBody, htmlBody],
                            function(err) {
                                if (err) {
                                    plugin.logerror('Error storing email: ' + err.message);
                                } else {
                                    plugin.loginfo('Email stored successfully with ID: ' + this.lastID);
                                }
                            }
                        );
                    } else {
                        plugin.loginfo('No matching temporary email found for: ' + recipient);
                    }
                }
            );
        });
        
        db.close();
    });
    
    next();
};
```

## Running the System

### 1. Start the Express API Server

```bash
# In the main project directory
node server.js
```

The API will be available at `http://localhost:3000`

### 2. Start the Haraka SMTP Server

```bash
# In a separate terminal, from the haraka-server directory
cd haraka-server
npx haraka -c .
```

The SMTP server will listen on port 2527.

## API Endpoints

### Create Temporary Email
```bash
POST /api/temp-email
Content-Type: application/json

{
  "captcha_answer": 15  # Answer to the math captcha
}
```

### Get Captcha Challenge
```bash
GET /api/captcha
```

### Get Email and Messages
```bash
GET /api/temp-email/:email
```

## Usage Examples

### 1. Create a Temporary Email

```bash
# Get captcha challenge
curl http://localhost:3000/api/captcha

# Create email (assuming captcha answer is 15)
curl -X POST http://localhost:3000/api/temp-email \
  -H "Content-Type: application/json" \
  -d '{"captcha_answer": 15}'
```

### 2. Send Test Email via SMTP

Create a Python script to test email sending:

**test_smtp.py**:
```python
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def send_test_email(to_email):
    # SMTP server configuration
    smtp_server = "localhost"
    smtp_port = 2527
    
    # Create message
    msg = MIMEMultipart()
    msg['From'] = "test@example.com"
    msg['To'] = to_email
    msg['Subject'] = "Test Email - Real-time Email System"
    
    body = "This is a test email sent to verify the temporary email system is working correctly."
    msg.attach(MIMEText(body, 'plain'))
    
    try:
        # Connect and send email
        server = smtplib.SMTP(smtp_server, smtp_port)
        server.set_debuglevel(1)  # Enable debug output
        text = msg.as_string()
        server.sendmail("test@example.com", to_email, text)
        server.quit()
        print(f"Email sent successfully to {to_email}")
    except Exception as e:
        print(f"Error sending email: {e}")

# Usage
if __name__ == "__main__":
    email = input("Enter temporary email address: ")
    send_test_email(email)
```

Run the test:
```bash
python3 test_smtp.py
```

### 3. Check Received Messages

```bash
# Replace with your generated email address
curl http://localhost:3000/api/temp-email/your-email@mail9b14fd1d.temp-email.local
```

## Troubleshooting

### Common Issues

1. **Port conflicts**: Ensure ports 3000 and 2527 are available
2. **Database permissions**: Make sure the SQLite database file is writable
3. **Haraka plugin not loading**: Check that the plugin file is in the correct location
4. **Email not received**: Verify the host_list configuration matches your domain

### Checking Logs

```bash
# Haraka logs (in haraka-server directory)
tail -f log/haraka.log

# Check if processes are running
ps aux | grep node
ps aux | grep haraka
```

### Database Inspection

```bash
# Check database contents
sqlite3 temp_emails.db "SELECT * FROM temp_emails;"
sqlite3 temp_emails.db "SELECT * FROM received_emails;"
```

## Configuration

### Customizing Domain

Edit `haraka-server/config/host_list` to change the accepted domain:
```
your-custom-domain.local
```

Update the domain in `server.js` accordingly.

### Changing Ports

- **API Server**: Modify `PORT` in `server.js`
- **SMTP Server**: Edit `haraka-server/config/smtp.ini`

### Email Expiration

Default expiration is 1 hour. Modify in `server.js`:
```javascript
const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
```

## Security Considerations

- This is a development/testing system
- For production use, implement proper authentication
- Consider rate limiting and abuse prevention
- Use HTTPS for the API in production
- Implement proper email validation and sanitization

## License

MIT License

## Support

For issues or questions, check the logs and ensure all dependencies are properly installed.
