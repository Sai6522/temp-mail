const express = require('express');
const EmailSimulator = require('../utils/emailSimulator');

const router = express.Router();
const emailSimulator = new EmailSimulator();

// Only enable test routes in development
if (process.env.NODE_ENV !== 'production') {
    
    // Simulate receiving an email for testing
    router.post('/simulate-email/:emailId', async (req, res) => {
        try {
            const { emailId } = req.params;
            const { customEmail } = req.body;
            
            const result = await emailSimulator.simulateEmail(emailId, customEmail);
            
            res.json({
                success: true,
                message: 'Email simulated successfully',
                email: result
            });
        } catch (error) {
            console.error('Error simulating email:', error);
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    });

    // Simulate multiple emails for testing
    router.post('/simulate-emails/:emailId', async (req, res) => {
        try {
            const { emailId } = req.params;
            const { count = 3 } = req.body;
            
            const results = await emailSimulator.simulateMultipleEmails(emailId, count);
            
            res.json({
                success: true,
                message: `${results.length} emails simulated successfully`,
                emails: results
            });
        } catch (error) {
            console.error('Error simulating emails:', error);
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    });

    // Get all active emails for testing
    router.get('/active-emails', async (req, res) => {
        try {
            const emails = await emailSimulator.getActiveEmails();
            
            res.json({
                success: true,
                emails: emails
            });
        } catch (error) {
            console.error('Error fetching active emails:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    });

    // Test endpoint info
    router.get('/info', (req, res) => {
        res.json({
            message: 'Test endpoints are available in development mode',
            endpoints: [
                'POST /api/test/simulate-email/:emailId - Simulate a single email',
                'POST /api/test/simulate-emails/:emailId - Simulate multiple emails',
                'GET /api/test/active-emails - Get all active temporary emails'
            ],
            note: 'These endpoints are only available when NODE_ENV is not set to production'
        });
    });

} else {
    // In production, return 404 for all test routes
    router.use('*', (req, res) => {
        res.status(404).json({
            error: 'Test endpoints are not available in production'
        });
    });
}

module.exports = router;
