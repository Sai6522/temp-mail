# Quick Start Guide

Get your TempMail service running in under 5 minutes!

## Prerequisites

- Node.js (v14+)
- npm
- Python (for serving frontend) OR any HTTP server

## 🚀 Quick Setup

### Option 1: Automated Setup (Recommended)

```bash
# Clone or download the project
cd temp-mail-project

# Run the setup script
./setup.sh

# Start both backend and frontend
npm run dev-full
```

### Option 2: Manual Setup

```bash
# 1. Install backend dependencies
cd backend
npm install

# 2. Create environment file
cp .env.example .env

# 3. Start backend (in one terminal)
npm run dev

# 4. Start frontend (in another terminal)
cd ../frontend
python -m http.server 8080
```

## 🌐 Access the Application

Open your browser and go to: **http://localhost:8080**

## 🧪 Testing the Application

1. **Generate Email**: 
   - Solve the captcha
   - Click "Verify & Generate Email"
   - Your temporary email will be displayed

2. **Test Email Reception**:
   - In development mode, you can simulate emails
   - Open browser dev tools (F12)
   - Go to Console tab
   - Run: `tempMailApp.simulateTestEmail()`

3. **Manual API Testing**:
   ```bash
   # Get your email ID from the frontend, then:
   curl -X POST http://localhost:3000/api/test/simulate-email/YOUR_EMAIL_ID
   ```

## 📱 Features to Try

- ✅ Generate temporary email with captcha
- ✅ Receive and view emails in real-time
- ✅ Mark emails as read
- ✅ Extend email expiration
- ✅ Delete email and all messages
- ✅ Copy email to clipboard
- ✅ Responsive design (try on mobile)

## 🔧 Configuration

Edit `backend/.env` to customize:

```env
PORT=3000                           # Backend port
FRONTEND_URL=http://localhost:8080  # Frontend URL for CORS
RATE_LIMIT_MAX_REQUESTS=100        # API rate limit
CAPTCHA_EXPIRY_MINUTES=10          # Captcha expiration
```

## 🐛 Troubleshooting

### Backend won't start
- Check if port 3000 is available
- Ensure Node.js is installed: `node --version`
- Check for errors in terminal

### Frontend won't load
- Ensure Python is installed: `python --version`
- Try alternative: `npx http-server frontend -p 8080`
- Check if port 8080 is available

### CORS errors
- Ensure backend is running on port 3000
- Check FRONTEND_URL in .env matches your frontend URL

### Database errors
- Delete `database/tempmail.db` and restart backend
- Check file permissions in database directory

## 📚 Next Steps

- Read the full [README.md](README.md) for detailed documentation
- Explore the API endpoints at http://localhost:3000/api
- Check out the test endpoints at http://localhost:3000/api/test (dev mode only)
- Customize the frontend styling in `frontend/styles.css`

## 🚀 Production Deployment

For production deployment, see the deployment section in [README.md](README.md).

---

**Need help?** Check the issues section or create a new issue with your problem details.
