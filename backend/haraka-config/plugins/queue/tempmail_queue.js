const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database connection
const dbPath = path.join(__dirname, '../../../database/tempmail.db');
const db = new sqlite3.Database(dbPath);

exports.hook_queue = function (next, connection) {
    const plugin = this;
    const transaction = connection.transaction;
    
    if (!transaction || !transaction.mail_from || !transaction.rcpt_to) {
        plugin.loginfo('Missing transaction data');
        return next(DENY, 'Invalid email transaction');
    }

    const from = transaction.mail_from.address();
    const recipients = transaction.rcpt_to.map(rcpt => rcpt.address());
    const subject = transaction.header.get('Subject') || 'No Subject';
    const messageId = transaction.header.get('Message-ID') || '';
    
    // Get email body
    let body = '';
    let htmlBody = '';
    
    if (transaction.body) {
        body = transaction.body.bodytext || '';
        htmlBody = transaction.body.children && transaction.body.children.length > 0 
            ? transaction.body.children[0].bodytext || '' 
            : '';
    }

    plugin.loginfo(`Processing email from ${from} to ${recipients.join(', ')}`);

    // Process each recipient
    recipients.forEach(recipient => {
        // Extract the local part (before @) to match with our temporary emails
        const localPart = recipient.split('@')[0];
        
        // Check if this is a valid temporary email in our system
        db.get(
            'SELECT id, email FROM temp_emails WHERE email LIKE ? AND is_active = 1',
            [`${localPart}@%`],
            (err, row) => {
                if (err) {
                    plugin.logerror(`Database error: ${err.message}`);
                    return;
                }
                
                if (row) {
                    // Store the received message
                    const receivedAt = new Date().toISOString();
                    
                    db.run(
                        `INSERT INTO received_emails 
                         (temp_email_id, sender, subject, body, html_body, received_at) 
                         VALUES (?, ?, ?, ?, ?, ?)`,
                        [row.id, from, subject, body, htmlBody, receivedAt],
                        function(err) {
                            if (err) {
                                plugin.logerror(`Failed to store message: ${err.message}`);
                            } else {
                                plugin.loginfo(`Message stored for ${recipient} (ID: ${this.lastID})`);
                            }
                        }
                    );
                } else {
                    plugin.loginfo(`No active temporary email found for ${recipient}`);
                }
            }
        );
    });

    // Accept the email
    return next(OK, 'Message queued for delivery');
};

// Hook for when the plugin is loaded
exports.register = function () {
    const plugin = this;
    plugin.loginfo('TempMail queue plugin loaded');
    
    // Ensure database connection is working
    db.get('SELECT 1', (err) => {
        if (err) {
            plugin.logerror(`Database connection failed: ${err.message}`);
        } else {
            plugin.loginfo('Database connection established');
        }
    });
};

// Cleanup when plugin is unloaded
exports.shutdown = function () {
    if (db) {
        db.close();
    }
};
