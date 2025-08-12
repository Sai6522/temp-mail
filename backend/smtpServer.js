const TempMailSMTPServer = require('./utils/smtpServer');
const { initDatabase } = require('./database/db');
require('dotenv').config();

async function startSMTPServer() {
    try {
        // Initialize database first
        await initDatabase();
        console.log('✅ Database initialized');

        // Create and start SMTP server
        const smtpServer = new TempMailSMTPServer({
            port: process.env.SMTP_PORT || 2525,
            domain: process.env.SMTP_DOMAIN || 'tempmail.local'
        });

        smtpServer.start();

        // Graceful shutdown
        process.on('SIGTERM', () => {
            console.log('SIGTERM received, shutting down SMTP server gracefully');
            smtpServer.stop();
            process.exit(0);
        });

        process.on('SIGINT', () => {
            console.log('SIGINT received, shutting down SMTP server gracefully');
            smtpServer.stop();
            process.exit(0);
        });

    } catch (error) {
        console.error('Failed to start SMTP server:', error);
        process.exit(1);
    }
}

startSMTPServer();
