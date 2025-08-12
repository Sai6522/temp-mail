const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
require('dotenv').config();

const emailRoutes = require('./routes/emailRoutes');
const captchaRoutes = require('./routes/captchaRoutes');
const testRoutes = require('./routes/testRoutes');
const { initDatabase, cleanupExpiredEmails } = require('./database/db');
const TempMailSMTPServer = require('./utils/smtpServer');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize SMTP server if enabled
let smtpServer = null;
if (process.env.ENABLE_SMTP === 'true') {
    smtpServer = new TempMailSMTPServer({
        port: process.env.SMTP_PORT || 2525,
        domain: process.env.SMTP_DOMAIN || 'tempmail.local'
    });
}

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:8080',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/email', emailRoutes);
app.use('/api/captcha', captchaRoutes);
app.use('/api/test', testRoutes); // Test routes for development

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Initialize database and start server
initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📧 TempMail API is ready!`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    if (process.env.NODE_ENV !== 'production') {
      console.log(`🧪 Test endpoints available at /api/test`);
    }
    
    // Start SMTP server if enabled
    if (smtpServer) {
      smtpServer.start();
      console.log(`📬 SMTP Server enabled on port ${process.env.SMTP_PORT || 2525}`);
    }
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});

// Cleanup expired emails every hour
cron.schedule('0 * * * *', () => {
  console.log('🧹 Running cleanup job...');
  cleanupExpiredEmails();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  if (smtpServer) {
    smtpServer.stop();
  }
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  if (smtpServer) {
    smtpServer.stop();
  }
  process.exit(0);
});

module.exports = app;
