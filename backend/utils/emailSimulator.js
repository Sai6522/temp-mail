const { getDatabase } = require('../database/db');

// Simulate receiving emails for testing purposes
class EmailSimulator {
    constructor() {
        this.sampleEmails = [
            {
                sender: 'noreply@example.com',
                subject: 'Welcome to our service!',
                body: 'Thank you for signing up. We\'re excited to have you on board!',
                html_body: '<h2>Welcome!</h2><p>Thank you for signing up. We\'re <strong>excited</strong> to have you on board!</p>'
            },
            {
                sender: 'support@testsite.com',
                subject: 'Password Reset Request',
                body: 'You requested a password reset. Click the link below to reset your password.\n\nIf you didn\'t request this, please ignore this email.',
                html_body: '<p>You requested a password reset.</p><p><a href="#" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a></p><p><small>If you didn\'t request this, please ignore this email.</small></p>'
            },
            {
                sender: 'newsletter@company.com',
                subject: 'Weekly Newsletter - Tech Updates',
                body: 'Here are this week\'s top tech stories:\n\n1. New JavaScript framework released\n2. AI breakthrough in healthcare\n3. Cybersecurity best practices\n\nStay tuned for more updates!',
                html_body: '<h2>Weekly Newsletter</h2><p>Here are this week\'s top tech stories:</p><ul><li>New JavaScript framework released</li><li>AI breakthrough in healthcare</li><li>Cybersecurity best practices</li></ul><p>Stay tuned for more updates!</p>'
            },
            {
                sender: 'orders@shop.com',
                subject: 'Order Confirmation #12345',
                body: 'Your order has been confirmed!\n\nOrder ID: #12345\nTotal: $99.99\nEstimated delivery: 3-5 business days\n\nThank you for your purchase!',
                html_body: '<h2>Order Confirmation</h2><div style="border: 1px solid #ddd; padding: 20px; margin: 10px 0;"><p><strong>Order ID:</strong> #12345</p><p><strong>Total:</strong> $99.99</p><p><strong>Estimated delivery:</strong> 3-5 business days</p></div><p>Thank you for your purchase!</p>'
            },
            {
                sender: 'security@bank.com',
                subject: 'Security Alert - Login Detected',
                body: 'We detected a new login to your account from a new device.\n\nLocation: New York, NY\nDevice: Chrome on Windows\nTime: ' + new Date().toLocaleString() + '\n\nIf this wasn\'t you, please contact us immediately.',
                html_body: '<div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px;"><h3 style="color: #856404;">Security Alert</h3><p>We detected a new login to your account from a new device.</p><ul><li><strong>Location:</strong> New York, NY</li><li><strong>Device:</strong> Chrome on Windows</li><li><strong>Time:</strong> ' + new Date().toLocaleString() + '</li></ul><p style="color: #856404;"><strong>If this wasn\'t you, please contact us immediately.</strong></p></div>'
            }
        ];
    }

    // Simulate receiving an email for a specific temporary email
    async simulateEmail(tempEmailId, customEmail = null) {
        const db = getDatabase();
        
        // Check if the temp email exists and is active
        return new Promise((resolve, reject) => {
            db.get(
                'SELECT * FROM temp_emails WHERE id = ? AND expires_at > datetime("now") AND is_active = 1',
                [tempEmailId],
                (err, tempEmail) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    if (!tempEmail) {
                        reject(new Error('Temporary email not found or expired'));
                        return;
                    }

                    // Use custom email or pick a random sample
                    const email = customEmail || this.sampleEmails[Math.floor(Math.random() * this.sampleEmails.length)];
                    
                    // Insert the simulated email
                    db.run(
                        `INSERT INTO received_emails (temp_email_id, sender, subject, body, html_body, received_at) 
                         VALUES (?, ?, ?, ?, ?, datetime('now'))`,
                        [tempEmailId, email.sender, email.subject, email.body, email.html_body],
                        function(err) {
                            if (err) {
                                reject(err);
                            } else {
                                resolve({
                                    id: this.lastID,
                                    tempEmailId: tempEmailId,
                                    ...email,
                                    received_at: new Date().toISOString()
                                });
                            }
                        }
                    );
                }
            );
        });
    }

    // Simulate multiple emails for testing
    async simulateMultipleEmails(tempEmailId, count = 3) {
        const results = [];
        
        for (let i = 0; i < count; i++) {
            try {
                // Add some delay between emails
                if (i > 0) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
                
                const result = await this.simulateEmail(tempEmailId);
                results.push(result);
            } catch (error) {
                console.error(`Failed to simulate email ${i + 1}:`, error);
            }
        }
        
        return results;
    }

    // Get all active temporary emails for testing
    async getActiveEmails() {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            db.all(
                'SELECT * FROM temp_emails WHERE expires_at > datetime("now") AND is_active = 1',
                [],
                (err, emails) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(emails);
                    }
                }
            );
        });
    }
}

module.exports = EmailSimulator;
