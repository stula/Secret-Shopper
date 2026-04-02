# 🚀 DigitalOcean Deployment Guide

Complete guide to deploy your Secret Shopper Program to DigitalOcean.

---

## 📋 Prerequisites

- DigitalOcean account (sign up at digitalocean.com)
- Domain name (optional but recommended)
- Your Secret Shopper Program code pushed to GitHub

---

## 💰 Cost Estimate

| Droplet Size | Monthly Cost | Best For |
|--------------|--------------|----------|
| Basic ($6/mo) | $6 | Testing, small teams |
| Basic ($12/mo) | $12 | Production, moderate traffic |
| Basic ($24/mo) | $24 | High traffic, multiple stores |

**Recommended**: Start with $6/mo, upgrade as needed.

---

## 🚀 Step-by-Step Deployment

### Step 1: Create Droplet

1. **Login** to DigitalOcean
2. Click **"Create"** → **"Droplets"**
3. **Choose Region**: Pick closest to your users
4. **Choose Image**: Ubuntu 22.04 (LTS) x64
5. **Choose Size**: Basic → $6/mo (1GB RAM, 1 CPU)
6. **Authentication**: SSH Key (recommended) or Password
   - If using SSH: Add your SSH key
   - If using Password: Create strong root password
7. **Hostname**: `secret-shopper` (or your choice)
8. Click **"Create Droplet"**

⏱️ Wait 1-2 minutes for droplet to be ready.

---

### Step 2: Connect to Your Droplet

**Option A: SSH (Recommended)**
```bash
ssh root@YOUR_DROPLET_IP
```

**Option B: DigitalOcean Console**
- Click droplet → Console (in browser)

---

### Step 3: Run Deployment Script

**Option A: Quick Deploy (Automated)**

1. Upload the deploy script:
```bash
# On your local machine, copy the deploy script
cp deploy.sh /tmp/deploy.sh

# Upload to server
scp /tmp/deploy.sh root@YOUR_DROPLET_IP:/root/
```

2. Run the script:
```bash
# SSH into server
ssh root@YOUR_DROPLET_IP

# Make executable and run
chmod +x /root/deploy.sh
/root/deploy.sh
```

**Option B: Manual Deploy**

Follow the detailed steps below.

---

## 🔧 Manual Deployment Steps

### 1. Update System
```bash
apt update && apt upgrade -y
```

### 2. Install Node.js
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
```

### 3. Install PM2 (Process Manager)
```bash
npm install -g pm2
```

### 4. Install Nginx
```bash
apt install nginx -y
```

### 5. Install Chrome Dependencies (for PDF generation)
```bash
apt-get install -y ca-certificates fonts-liberation libappindicator3-1 libasound2 libatk-bridge2.0-0 libatk1.0-0 libc6 libcairo2 libcups2 libdbus-1-3 libexpat1 libfontconfig1 libgbm1 libgcc1 libglib2.0-0 libgtk-3-0 libnspr4 libnss3 libpango-1.0-0 libpangocairo-1.0-0 libstdc++6 libx11-6 libx11-xcb1 libxcb1 libxcomposite1 libxcursor1 libxdamage1 libxext6 libxfixes3 libxi6 libxrandr2 libxrender1 libxss1 libxtst6 lsb-release wget xdg-utils
```

### 6. Clone Your Repository
```bash
mkdir -p /var/www/secret-shopper
cd /var/www/secret-shopper
git clone https://github.com/YOUR_USERNAME/secret-shopper-program.git .
```

### 7. Install Dependencies
```bash
npm run setup
cd server && npm install
cd ..
```

### 8. Build Frontend
```bash
cd client
npm run build
cd ..
```

### 9. Create Environment File
```bash
cat > /var/www/secret-shopper/server/.env << EOF
JWT_SECRET=$(openssl rand -base64 32)
PORT=3001
NODE_ENV=production
EOF
```

**Optional - Add Email Configuration:**
```bash
cat >> /var/www/secret-shopper/server/.env << EOF
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EOF
```

### 10. Configure Nginx
```bash
cat > /etc/nginx/sites-available/secret-shopper << 'EOF'
server {
    listen 80;
    server_name _;

    location / {
        root /var/www/secret-shopper/client/dist;
        try_files $uri $uri/ /index.html;
        gzip on;
        gzip_types text/plain text/css application/json application/javascript;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
    }

    location /uploads {
        alias /var/www/secret-shopper/server/uploads;
        expires 1y;
    }
}
EOF

ln -sf /etc/nginx/sites-available/secret-shopper /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl restart nginx
```

### 11. Start Application with PM2
```bash
cd /var/www/secret-shopper
pm2 start server/server.js --name "secret-shopper-api"
pm2 startup systemd -u root --hp /root
pm2 save
```

### 12. Configure Firewall
```bash
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
```

---

## 🔒 Add SSL (HTTPS) - Recommended

### Using Let's Encrypt (Free)

```bash
# Install Certbot
apt install certbot python3-certbot-nginx -y

# Get certificate (replace with your domain)
certbot --nginx -d your-domain.com

# Follow prompts:
# - Enter email
# - Agree to terms
# - Choose redirect HTTP to HTTPS (recommended)
```

### Without Domain (IP only)
You can access via HTTP on your IP, but SSL won't work without a domain.

---

## 🌐 Domain Setup (Optional but Recommended)

### 1. Buy Domain
- Namecheap, GoDaddy, Google Domains, etc.

### 2. Point Domain to Droplet
- In your domain registrar, add an A record:
  - Host: `@` (or `www`)
  - Value: `YOUR_DROPLET_IP`
  - TTL: 3600

### 3. Update Nginx
```bash
# Edit Nginx config
nano /etc/nginx/sites-available/secret-shopper

# Change:
# server_name _;
# To:
# server_name your-domain.com www.your-domain.com;

# Test and restart
nginx -t
systemctl restart nginx

# Get SSL
certbot --nginx -d your-domain.com -d www.your-domain.com
```

---

## ✅ Verify Deployment

1. **Access your app**:
   - With domain: `https://your-domain.com`
   - With IP: `http://YOUR_DROPLET_IP`

2. **Login with default credentials**:
   - Email: `admin@secretshopper.com`
   - Password: `admin123`

3. **Change admin password immediately!**

---

## 🔧 Management Commands

### View Logs
```bash
pm2 logs secret-shopper-api
```

### Restart App
```bash
pm2 restart secret-shopper-api
```

### Stop App
```bash
pm2 stop secret-shopper-api
```

### Update App (After code changes)
```bash
cd /var/www/secret-shopper
git pull
npm run setup
cd client && npm run build && cd ..
pm2 restart secret-shopper-api
```

### Backup Database
```bash
# Database
cp /var/www/secret-shopper/server/secret_shopper.db /backup/db_$(date +%Y%m%d).db

# Uploads
tar -czf /backup/uploads_$(date +%Y%m%d).tar.gz -C /var/www/secret-shopper/server uploads
```

---

## 📧 Enable Email Notifications

1. **Edit environment file**:
```bash
nano /var/www/secret-shopper/server/.env
```

2. **Add SMTP settings**:
```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

3. **Restart app**:
```bash
pm2 restart secret-shopper-api
```

---

## 🚨 Troubleshooting

### App Won't Start
```bash
# Check logs
pm2 logs

# Check if port 3001 is in use
lsof -i :3001

# Kill process if needed
kill -9 $(lsof -t -i:3001)
```

### Nginx Errors
```bash
# Test config
nginx -t

# Check Nginx logs
tail -f /var/log/nginx/error.log
```

### Database Locked
```bash
# Fix SQLite lock
rm /var/www/secret-shopper/server/secret_shopper.db-journal
pm2 restart secret-shopper-api
```

### Permission Denied
```bash
# Fix permissions
chown -R root:root /var/www/secret-shopper
chmod -R 755 /var/www/secret-shopper
```

---

## 🔐 Security Checklist

- [ ] Changed default admin password
- [ ] Set strong JWT_SECRET
- [ ] Enabled firewall (UFW)
- [ ] Using SSH keys (not password)
- [ ] Enabled HTTPS (SSL certificate)
- [ ] Regular backups configured
- [ ] App running as non-root user (optional but recommended)

---

## 📞 Support

If you run into issues:
1. Check logs: `pm2 logs`
2. Check Nginx: `tail -f /var/log/nginx/error.log`
3. Verify ports: `netstat -tlnp`

---

**Your Secret Shopper Program should now be live!** 🎉

Access it at:
- `http://YOUR_DROPLET_IP` (or `https://your-domain.com` if you set up SSL)