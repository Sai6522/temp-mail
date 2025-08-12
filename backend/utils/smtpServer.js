const { SMTPServer } = require('smtp-server');
const { simpleParser } = require('mailparser');
const { getDatabase } = require('../database/db');

class TempMailSMTPServer {
    constructor(options = {}) {
        this.port = options.port || 2525;
        this.domain = options.domain || 'tempmail.local';
        this.server = null;
    }

    start() {
        this.server = new SMTPServer({
            // Allow connections from any IP
            secure: false,
            
            // Authentication is not required
            authOptional: true,
            
            // Accept any recipient
            onRcptTo: (address, session, callback) => {
                console.log(`📧 Incoming email for: ${address.address}`);
                callback();
            },

            // Process incoming emails
            onData: (stream, session, callback) => {
                this.processIncomingEmail(stream, session, callback);
            },

            // Error handling
            onError: (err) => {
                console.error('SMTP Server Error:', err);
            }
        });

        this.server.listen(this.port, () => {
            console.log(`📬 SMTP Server listening on port ${this.port}`);
            console.log(`📧 Ready to receive emails for domain: ${this.domain}`);
        });

        return this.server;
    }

    async processIncomingEmail(stream, session, callback) {
        try {
            // Parse the email
            const parsed = await simpleParser(stream);
            
            console.log('📨 Received email:', {
                from: parsed.from?.text,
                to: parsed.to?.text,
                subject: parsed.subject
            });

            // Extract recipient emails
            const recipients = this.extractRecipients(parsed.to);
            
            // Store email for each valid temporary email address
            for (const recipient of recipients) {
                await this.storeEmailForRecipient(recipient, parsed);
            }

            callback();
        } catch (error) {
            console.error('Error processing email:', error);
            callback(error);
        }
    }

    extractRecipients(toField) {
        if (!toField) return [];
        
        const recipients = [];
        if (Array.isArray(toField.value)) {
            toField.value.forEach(addr => {
                if (addr.address) recipients.push(addr.address);
            });
        } else if (toField.value && toField.value.address) {
            recipients.push(toField.value.address);
        }
        
        return recipients;
    }

    async storeEmailForRecipient(recipientEmail, parsedEmail) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            // Find the temporary email in our database
            db.get(
                'SELECT * FROM temp_emails WHERE email = ? AND expires_at > datetime("now") AND is_active = 1',
                [recipientEmail],
                (err, tempEmail) => {
                    if (err) {
                        console.error('Database error:', err);
                        reject(err);
                        return;
                    }

                    if (!tempEmail) {
                        console.log(`📭 Email for ${recipientEmail} - no active temporary email found`);
                        resolve();
                        return;
                    }

                    // Store the received email
                    const sender = parsedEmail.from?.text || 'Unknown Sender';
                    const subject = parsedEmail.subject || 'No Subject';
                    const textBody = parsedEmail.text || '';
                    const htmlBody = parsedEmail.html || '';

                    db.run(
                        `INSERT INTO received_emails (temp_email_id, sender, subject, body, html_body, received_at) 
                         VALUES (?, ?, ?, ?, ?, datetime('now'))`,
                        [tempEmail.id, sender, subject, textBody, htmlBody],
                        function(err) {
                            if (err) {
                                console.error('Error storing email:', err);
                                reject(err);
                            } else {
                                console.log(`✅ Email stored for ${recipientEmail} (ID: ${this.lastID})`);
                                resolve(this.lastID);
                            }
                        }
                    );
                }
            );
        });
    }

    stop() {
        if (this.server) {
            this.server.close(() => {
                console.log('📪 SMTP Server stopped');
            });
        }
    }
}

module.exports = TempMailSMTPServer;
