# Real Email Setup Guide

This guide will help you set up your TempMail service to receive **real emails** including OTP messages from websites and services.

## 🎯 Overview

To receive real emails (like OTP codes), you need:
1. **SMTP Server** - To receive incoming emails
2. **Domain Configuration** - A real domain or local setup
3. **MX Records** - To route emails to your server
4. **Port Configuration** - Proper network setup

## 🚀 Quick Setup (Local Testing)

### Step 1: Install Additional Dependencies

```bash
cd backend
npm install smtp-server mailparser concurrently
```

### Step 2: Configure Environment

Edit `backend/.env`:
```env
# Enable SMTP server for receiving emails
ENABLE_SMTP=true
SMTP_PORT=2525
SMTP_DOMAIN=tempmail.local

# Other settings...
PORT=3000
FRONTEND_URL=http://localhost:8080
```

### Step 3: Start with SMTP Server

```bash
# Option 1: Start everything together
cd backend
npm run dev-with-smtp

# Option 2: Start separately
# Terminal 1: API Server
npm run dev

# Terminal 2: SMTP Server
npm run smtp
```

### Step 4: Test Email Reception

```bash
# Send a test email using telnet or mail client
telnet localhost 2525

# Or use the built-in test endpoint
curl -X POST http://localhost:3000/api/test/simulate-email/YOUR_EMAIL_ID
```

## 🌐 Production Setup (Real Domain)

### Option A: Using Your Own Domain

#### 1. Domain Setup
- Purchase a domain (e.g., `yourdomain.com`)
- Set up DNS management

#### 2. MX Record Configuration
Add MX records pointing to your server:
```
MX 10 mail.yourdomain.com
```

#### 3. A Record Configuration
Point your mail subdomain to your server IP:
```
A mail.yourdomain.com YOUR_SERVER_IP
```

#### 4. Server Configuration
```env
ENABLE_SMTP=true
SMTP_PORT=25
SMTP_DOMAIN=yourdomain.com
```

### Option B: Using Subdomain Services

#### 1. Use services like:
- **ngrok** - For tunneling (development)
- **Cloudflare** - For DNS management
- **DigitalOcean** - For hosting

#### 2. ngrok Setup (Quick Testing)
```bash
# Install ngrok
npm install -g ngrok

# Expose your SMTP port
ngrok tcp 2525

# Use the provided hostname in your MX records
```

## 📧 Email Domain Configuration

### Available Domains
The system uses these domains by default:
- `tempmail.local`
- `temp-email.local` 
- `disposable.local`
- `throwaway.local`

### Custom Domain Setup

1. **Update Domain Config**:
```javascript
// backend/utils/domainConfig.js
this.domains = [
    'yourdomain.com',
    'mail.yourdomain.com',
    'temp.yourdomain.com'
];
```

2. **Update Environment**:
```env
SMTP_DOMAIN=yourdomain.com
```

## 🔧 Advanced Configuration

### Port Configuration

**Development (Local)**:
- SMTP Port: `2525` (non-privileged)
- API Port: `3000`

**Production**:
- SMTP Port: `25` (standard) or `587` (submission)
- API Port: `80`/`443` (with reverse proxy)

### Firewall Setup

```bash
# Allow SMTP port
sudo ufw allow 25
sudo ufw allow 587
sudo ufw allow 2525

# Allow API port
sudo ufw allow 3000
```

### Docker Setup

```dockerfile
# Dockerfile
FROM node:16-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm install --production
COPY backend/ ./
EXPOSE 3000 2525
CMD ["npm", "start"]
```

```yaml
# docker-compose.yml
version: '3.8'
services:
  tempmail:
    build: .
    ports:
      - "3000:3000"
      - "2525:2525"
    environment:
      - ENABLE_SMTP=true
      - SMTP_PORT=2525
    volumes:
      - ./database:/app/database
```

## 🧪 Testing Real Email Reception

### Method 1: Using Email Clients

1. **Generate a temporary email** from your frontend
2. **Configure email client** (Thunderbird, Outlook) to send to your temp email
3. **Send test email** and check if it appears in your inbox

### Method 2: Using Command Line

```bash
# Using sendmail (Linux/Mac)
echo "Subject: Test Email
This is a test message" | sendmail your-temp-email@yourdomain.com

# Using mail command
echo "Test message" | mail -s "Test Subject" your-temp-email@yourdomain.com
```

### Method 3: Using Online Services

1. Sign up for a service that sends OTP emails
2. Use your generated temporary email
3. Check if the OTP email arrives in your TempMail inbox

## 🔍 Troubleshooting

### Common Issues

**1. Emails not received**
- Check MX records: `dig MX yourdomain.com`
- Verify SMTP server is running: `netstat -tlnp | grep 2525`
- Check firewall settings

**2. Port binding errors**
```bash
# Check if port is in use
sudo lsof -i :2525

# Kill process using port
sudo kill -9 PID
```

**3. DNS propagation**
```bash
# Check DNS propagation
nslookup yourdomain.com
dig MX yourdomain.com
```

**4. Permission errors (port 25)**
```bash
# Run with sudo for port 25
sudo npm start
```

### Logs and Debugging

**Enable debug logging**:
```env
DEBUG=smtp-server
NODE_ENV=development
```

**Check logs**:
```bash
# SMTP server logs
tail -f logs/smtp.log

# Application logs  
tail -f logs/app.log
```

## 📱 Mobile/Service Testing

### Popular Services for Testing
- **GitHub** - Email verification
- **Discord** - Account verification  
- **Telegram** - Phone verification backup
- **Banking Apps** - OTP codes
- **E-commerce** - Order confirmations

### Testing Checklist
- [ ] Generate temporary email
- [ ] Use email for service signup
- [ ] Receive verification/OTP email
- [ ] Email displays correctly in inbox
- [ ] Can copy OTP code
- [ ] Email marked as read

## 🚀 Production Deployment

### Recommended Stack
- **Server**: DigitalOcean Droplet / AWS EC2
- **Domain**: Namecheap / Cloudflare
- **Reverse Proxy**: Nginx
- **SSL**: Let's Encrypt
- **Process Manager**: PM2

### Deployment Script
```bash
#!/bin/bash
# deploy.sh

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2

# Clone and setup project
git clone your-repo
cd temp-mail-project
./setup.sh

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 🔐 Security Considerations

### Important Notes
- **Never use in production** without proper security audit
- **Rate limiting** is essential for public deployment
- **Spam filtering** should be implemented
- **Data retention** policies must be defined
- **GDPR compliance** may be required

### Security Checklist
- [ ] Enable rate limiting
- [ ] Implement spam filtering
- [ ] Set up proper logging
- [ ] Configure SSL/TLS
- [ ] Regular security updates
- [ ] Monitor for abuse

---

## 🆘 Need Help?

If you encounter issues:
1. Check the troubleshooting section above
2. Review server logs for errors
3. Test with simple email clients first
4. Verify DNS configuration
5. Create an issue with detailed error information

**Remember**: This setup is for development and testing. For production use, implement proper security measures and compliance requirements.
