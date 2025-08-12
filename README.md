# TempMail - Temporary Email Service

A full-stack temporary email service that allows users to generate disposable email addresses with captcha verification. No login required - just verify you're human and get instant access to a temporary email that expires after 1 hour.

![TempMail Demo](screenshot.png)

## Features

- **No Registration Required**: Generate temporary emails instantly
- **Captcha Verification**: Human verification using math and text captchas
- **Real Email Reception**: Receive actual emails including OTP codes
- **SMTP Server**: Built-in SMTP server for email reception
- **Auto-Expiration**: Emails automatically expire after 1 hour
- **Extend Duration**: Add extra time to your temporary email
- **Responsive Design**: Works on desktop and mobile devices
- **Privacy Focused**: No personal data stored
- **Clean Interface**: Modern, intuitive user interface

## Tech Stack

### Backend
- **Node.js** with Express.js
- **SQLite** database for temporary storage
- **CORS** enabled for cross-origin requests
- **Rate limiting** for API protection
- **Helmet** for security headers
- **Node-cron** for cleanup tasks

### Frontend
- **Vanilla JavaScript** (ES6+)
- **CSS3** with modern features
- **Font Awesome** icons
- **Responsive design** with mobile support

## Project Structure

```
temp-mail-project/
├── backend/
│   ├── server.js              # Main server file
│   ├── package.json           # Backend dependencies
│   ├── .env.example          # Environment variables template
│   ├── database/
│   │   └── db.js             # Database configuration
│   ├── routes/
│   │   ├── emailRoutes.js    # Email API endpoints
│   │   └── captchaRoutes.js  # Captcha API endpoints
│   └── utils/
│       └── captcha.js        # Captcha generation utilities
├── frontend/
│   ├── index.html            # Main HTML file
│   ├── styles.css            # CSS styles
│   └── script.js             # Frontend JavaScript
├── database/
│   └── tempmail.db           # SQLite database (created automatically)
└── README.md                 # This file
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd temp-mail-project/backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Edit `.env` file with your configuration (optional - defaults work for development)

5. Start the backend server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The backend will run on `http://localhost:3000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd temp-mail-project/frontend
```

2. Serve the frontend files using a simple HTTP server:

**Option 1: Using Python (if installed)**
```bash
# Python 3
python -m http.server 8080

# Python 2
python -m SimpleHTTPServer 8080
```

**Option 2: Using Node.js http-server**
```bash
# Install globally
npm install -g http-server

# Serve files
http-server -p 8080
```

**Option 3: Using Live Server (VS Code extension)**
- Install the Live Server extension in VS Code
- Right-click on `index.html` and select "Open with Live Server"

The frontend will be available at `http://localhost:8080`

## API Endpoints

### Captcha Endpoints

- `GET /api/captcha/generate` - Generate a new captcha challenge
- `POST /api/captcha/verify` - Verify captcha answer

### Email Endpoints

- `POST /api/email/generate` - Generate new temporary email (requires captcha verification)
- `GET /api/email/:emailId/messages` - Get messages for an email
- `PATCH /api/email/:emailId/extend` - Extend email expiration by 1 hour
- `DELETE /api/email/:emailId` - Delete temporary email and all messages
- `PATCH /api/email/message/:messageId/read` - Mark message as read

### Utility Endpoints

- `GET /api/health` - Health check endpoint

## Database Schema

### temp_emails
- `id` (TEXT PRIMARY KEY) - Unique email identifier
- `email` (TEXT UNIQUE) - The temporary email address
- `created_at` (DATETIME) - Creation timestamp
- `expires_at` (DATETIME) - Expiration timestamp
- `is_active` (BOOLEAN) - Whether the email is active

### received_emails
- `id` (INTEGER PRIMARY KEY) - Message ID
- `temp_email_id` (TEXT) - Reference to temp_emails.id
- `sender` (TEXT) - Sender email address
- `subject` (TEXT) - Email subject
- `body` (TEXT) - Plain text body
- `html_body` (TEXT) - HTML body
- `received_at` (DATETIME) - When message was received
- `is_read` (BOOLEAN) - Whether message has been read

### captcha_sessions
- `id` (TEXT PRIMARY KEY) - Captcha session ID
- `challenge` (TEXT) - The captcha challenge text
- `answer` (TEXT) - The correct answer
- `created_at` (DATETIME) - Creation timestamp
- `expires_at` (DATETIME) - Expiration timestamp
- `is_verified` (BOOLEAN) - Whether captcha was verified

## Security Features

- **Rate Limiting**: Prevents abuse with configurable request limits
- **CORS Protection**: Configured for specific frontend origins
- **Helmet Security**: Adds security headers
- **Input Validation**: Validates all user inputs
- **Captcha Verification**: Prevents automated abuse
- **Auto-Cleanup**: Automatically removes expired data
- **No Persistent Storage**: No long-term data retention

## Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Frontend URL for CORS
FRONTEND_URL=http://localhost:8080

# Database Configuration
DB_PATH=../database/tempmail.db

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Captcha Configuration
CAPTCHA_EXPIRY_MINUTES=10
```

## Development

### Running in Development Mode

1. Start the backend with auto-reload:
```bash
cd backend
npm run dev
```

2. Start the frontend server:
```bash
cd frontend
python -m http.server 8080
```

3. Open `http://localhost:8080` in your browser

### Adding New Features

1. **Backend**: Add new routes in the `routes/` directory
2. **Frontend**: Modify `script.js` for new functionality
3. **Database**: Update schema in `database/db.js`
4. **Styles**: Add CSS in `styles.css`

## Deployment

### Production Deployment

1. **Backend**: Deploy to services like Heroku, DigitalOcean, or AWS
2. **Frontend**: Deploy to static hosting like Netlify, Vercel, or GitHub Pages
3. **Database**: Use a persistent database for production (PostgreSQL, MySQL)

### Docker Deployment (Optional)

Create a `Dockerfile` for containerized deployment:

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm install --production
COPY backend/ ./
EXPOSE 3000
CMD ["npm", "start"]
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
1. Check the existing issues
2. Create a new issue with detailed description
3. Include steps to reproduce any bugs

## Roadmap

- [ ] Email forwarding to real addresses
- [ ] Custom domain support
- [ ] Email attachments support
- [ ] Multiple email addresses per session
- [ ] Email search and filtering
- [ ] Dark mode theme
- [ ] Mobile app
- [ ] API rate limiting per IP
- [ ] Email templates for testing
- [ ] Webhook notifications

---

**Note**: This is a development/testing tool. Do not use for production email services without proper security auditing and compliance measures.
