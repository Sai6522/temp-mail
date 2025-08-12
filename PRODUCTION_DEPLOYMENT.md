# Production Deployment Guide - TempMail with Haraka

This guide covers deploying TempMail with Haraka SMTP server in production environments.

## 🎯 Overview

**Haraka** is a high-performance, plugin-based SMTP server built for Node.js. It's designed for:
- High throughput email processing
- Extensive plugin ecosystem
- Production-ready performance
- Advanced spam filtering
- Real-time email processing

## 🚀 Quick Production Setup

### Option 1: Docker Deployment (Recommended)

```bash
# Clone the project
git clone <your-repo>
cd temp-mail-project

# Build and start with Docker Compose
docker-compose up -d

# Check status
docker-compose ps
docker-compose logs -f tempmail
```

### Option 2: Direct Server Deployment

```bash
# Install dependencies
npm install -g haraka pm2

# Setup the project
./setup.sh

# Install Haraka dependencies
cd backend && npm install haraka address-rfc2821

# Start production servers
./start-production.sh
```

## 📋 Prerequisites

### System Requirements
- **Node.js**: v16+ (v18+ recommended)
- **RAM**: 2GB minimum, 4GB recommended
- **Storage**: 10GB minimum for logs and database
- **Network**: Ports 25, 80, 443, 3000, 2525

### Domain Requirements
- **Domain**: Registered domain (e.g., tempmail.example.com)
- **MX Record**: Pointing to your server IP
- **A Record**: For your domain/subdomain
- **PTR Record**: Reverse DNS (recommended)

## 🌐 DNS Configuration

### Required DNS Records

```dns
# MX Record (highest priority)
MX 10 mail.tempmail.example.com

# A Records
A mail.tempmail.example.com YOUR_SERVER_IP
A tempmail.example.com YOUR_SERVER_IP

# Optional: Multiple subdomains for load distribution
A mail1.tempmail.example.com YOUR_SERVER_IP
A mail2.tempmail.example.com YOUR_SERVER_IP

# PTR Record (reverse DNS)
PTR YOUR_SERVER_IP mail.tempmail.example.com
```

### Verification Commands

```bash
# Check MX records
dig MX tempmail.example.com

# Check A records
dig A mail.tempmail.example.com

# Check reverse DNS
dig -x YOUR_SERVER_IP

# Test SMTP connectivity
telnet mail.tempmail.example.com 25
```

## ⚙️ Server Configuration

### 1. System Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install global dependencies
sudo npm install -g haraka pm2

# Create user for TempMail
sudo useradd -m -s /bin/bash tempmail
sudo usermod -aG sudo tempmail
```

### 2. Application Setup

```bash
# Clone and setup
sudo -u tempmail git clone <repo> /opt/tempmail
cd /opt/tempmail
sudo -u tempmail ./setup.sh

# Install production dependencies
cd backend
sudo -u tempmail npm install --production
```

### 3. Haraka Configuration

```bash
# Setup Haraka configuration
sudo -u tempmail npm run haraka-setup

# Test Haraka configuration
sudo -u tempmail haraka -c ./haraka-config -o
```

### 4. Firewall Configuration

```bash
# Allow necessary ports
sudo ufw allow 22    # SSH
sudo ufw allow 25    # SMTP
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw allow 3000  # API (if not behind proxy)
sudo ufw enable
```

## 🔧 Production Configuration

### Environment Variables

Create `/opt/tempmail/backend/.env`:

```env
# Production settings
NODE_ENV=production
PORT=3000

# SMTP Configuration
SMTP_PORT=25
SMTP_DOMAIN=tempmail.example.com
ENABLE_HARAKA=true

# Frontend URL
FRONTEND_URL=https://tempmail.example.com

# Database
DB_PATH=../database/tempmail.db

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
```

### Haraka Production Config

Update `backend/haraka-config/smtp.ini`:

```ini
; Production SMTP Configuration
listen=[::0]:25,0.0.0.0:25

; Connection limits
max_connections=2000
max_connections_per_ip=100

; Timeouts
timeout=60
connect_timeout=30
command_timeout=30
data_timeout=600

; TLS Configuration
enable_tls=true
tls_key=/etc/ssl/private/tempmail.key
tls_cert=/etc/ssl/certs/tempmail.crt

; Server identification
me=mail.tempmail.example.com

; Size limits
max_size=52428800  ; 50MB
max_recipients=100

; Performance
nodes=auto
workers=4
```

## 🔐 SSL/TLS Setup

### Using Let's Encrypt

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d tempmail.example.com -d mail.tempmail.example.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### Manual SSL Setup

```bash
# Generate private key
sudo openssl genrsa -out /etc/ssl/private/tempmail.key 2048

# Generate certificate signing request
sudo openssl req -new -key /etc/ssl/private/tempmail.key -out tempmail.csr

# Get certificate from CA or use self-signed for testing
sudo openssl x509 -req -days 365 -in tempmail.csr -signkey /etc/ssl/private/tempmail.key -out /etc/ssl/certs/tempmail.crt
```

## 🚀 Process Management

### Using PM2

```bash
# Create PM2 ecosystem file
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [
    {
      name: 'tempmail-api',
      script: 'backend/server.js',
      cwd: '/opt/tempmail',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    },
    {
      name: 'tempmail-smtp',
      script: '/usr/local/bin/haraka',
      args: '-c /opt/tempmail/backend/haraka-config',
      cwd: '/opt/tempmail',
      instances: 1,
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
EOF

# Start services
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### Using Systemd

```bash
# Copy service file
sudo cp tempmail.service /etc/systemd/system/

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable tempmail
sudo systemctl start tempmail

# Check status
sudo systemctl status tempmail
```

## 📊 Monitoring & Logging

### Log Files

```bash
# Application logs
tail -f /opt/tempmail/logs/app.log

# Haraka logs
tail -f /tmp/haraka.log

# Nginx logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log

# System logs
journalctl -u tempmail -f
```

### Monitoring Setup

```bash
# Install monitoring tools
sudo apt install htop iotop nethogs

# Monitor processes
htop
pm2 monit

# Monitor network
sudo nethogs
sudo ss -tulpn | grep :25
```

## 🧪 Testing Production Setup

### 1. SMTP Server Test

```bash
# Test SMTP connectivity
telnet mail.tempmail.example.com 25

# Send test email
echo "Subject: Test Email
This is a test message" | sendmail test@tempmail.example.com
```

### 2. API Test

```bash
# Health check
curl https://tempmail.example.com/api/health

# Generate email
curl -X POST https://tempmail.example.com/api/captcha/generate
```

### 3. End-to-End Test

1. Open frontend: https://tempmail.example.com
2. Generate temporary email
3. Send email from external service
4. Verify email reception

## 🔧 Performance Tuning

### System Limits

```bash
# Increase file descriptor limits
echo "tempmail soft nofile 65536" >> /etc/security/limits.conf
echo "tempmail hard nofile 65536" >> /etc/security/limits.conf

# Kernel parameters
echo "net.core.somaxconn = 65536" >> /etc/sysctl.conf
echo "net.ipv4.tcp_max_syn_backlog = 65536" >> /etc/sysctl.conf
sysctl -p
```

### Database Optimization

```bash
# SQLite optimization
echo "PRAGMA journal_mode=WAL;" | sqlite3 database/tempmail.db
echo "PRAGMA synchronous=NORMAL;" | sqlite3 database/tempmail.db
echo "PRAGMA cache_size=10000;" | sqlite3 database/tempmail.db
```

## 🛡️ Security Hardening

### Fail2Ban Setup

```bash
# Install Fail2Ban
sudo apt install fail2ban

# Create jail for SMTP
cat > /etc/fail2ban/jail.local << EOF
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[smtp]
enabled = true
port = 25
filter = smtp
logpath = /tmp/haraka.log
maxretry = 3
EOF

sudo systemctl restart fail2ban
```

### Additional Security

```bash
# Disable root SSH
sudo sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config

# Setup automatic updates
sudo apt install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

## 📈 Scaling Considerations

### Load Balancing

```bash
# Multiple server setup with HAProxy
# Configure multiple TempMail instances
# Use shared database (PostgreSQL/MySQL)
# Implement Redis for session storage
```

### Database Migration

```bash
# Migrate from SQLite to PostgreSQL
# Setup database replication
# Implement connection pooling
```

## 🆘 Troubleshooting

### Common Issues

**1. Port 25 Permission Denied**
```bash
# Run with sudo or use CAP_NET_BIND_SERVICE
sudo setcap 'cap_net_bind_service=+ep' /usr/local/bin/haraka
```

**2. Emails Not Received**
```bash
# Check MX records
dig MX tempmail.example.com

# Check SMTP server
telnet mail.tempmail.example.com 25

# Check logs
tail -f /tmp/haraka.log
```

**3. High Memory Usage**
```bash
# Monitor memory
free -h
pm2 monit

# Restart services
pm2 restart all
```

## 📞 Support

For production support:
1. Check logs first
2. Verify DNS configuration
3. Test SMTP connectivity
4. Monitor system resources
5. Review Haraka plugin configuration

---

**⚠️ Important**: This setup is for educational/testing purposes. For production use, implement proper security auditing, compliance measures, and monitoring systems.
