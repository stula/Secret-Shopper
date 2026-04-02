#!/bin/bash
# DigitalOcean Deployment Script for Secret Shopper Program
# Run this on your fresh Ubuntu 22.04 Droplet

set -e

echo "🚀 Starting deployment of Secret Shopper Program..."

# Update system
echo "📦 Updating system packages..."
apt update && apt upgrade -y

# Install Node.js 20.x
echo "📦 Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Install PM2 for process management
echo "📦 Installing PM2..."
npm install -g pm2

# Install Nginx
echo "📦 Installing Nginx..."
apt install nginx -y

# Install Git
echo "📦 Installing Git..."
apt install git -y

# Install Chrome dependencies for Puppeteer (PDF generation)
echo "📦 Installing Chrome dependencies..."
apt-get install -y \
    ca-certificates \
    fonts-liberation \
    libappindicator3-1 \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libc6 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgbm1 \
    libgcc1 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
    libx11-6 \
    libx11-xcb1 \
    libxcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxss1 \
    libxtst6 \
    lsb-release \
    wget \
    xdg-utils

# Create app directory
echo "📁 Creating app directory..."
mkdir -p /var/www/secret-shopper
cd /var/www/secret-shopper

# Clone the repository (you'll need to update this with your repo URL)
echo "📥 Cloning repository..."
echo "⚠️  IMPORTANT: Update the git clone URL below with your repository!"
# git clone https://github.com/YOUR_USERNAME/secret-shopper-program.git .

echo ""
echo "⚠️  MANUAL STEP REQUIRED:"
echo "   1. Upload your code to /var/www/secret-shopper"
echo "   2. Or clone from your Git repository"
echo ""
read -p "Press Enter when you've uploaded the code..."

# Install dependencies
echo "📦 Installing dependencies..."
npm run setup
cd server && npm install
cd ..

# Build frontend
echo "🏗️  Building frontend..."
cd client
npm run build
cd ..

# Create environment file
echo "⚙️  Creating environment configuration..."
cat > /var/www/secret-shopper/server/.env << EOF
JWT_SECRET=$(openssl rand -base64 32)
PORT=3001
NODE_ENV=production
EOF

echo ""
echo "⚠️  EMAIL CONFIGURATION (Optional):"
echo "   Edit /var/www/secret-shopper/server/.env to add:"
echo "   SMTP_HOST=smtp.gmail.com"
echo "   SMTP_PORT=587"
echo "   SMTP_USER=your-email@gmail.com"
echo "   SMTP_PASS=your-app-password"
echo ""

# Create PM2 ecosystem file
echo "⚙️  Creating PM2 configuration..."
cat > /var/www/secret-shopper/ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'secret-shopper-api',
    script: './server/server.js',
    cwd: '/var/www/secret-shopper',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: '/var/log/secret-shopper/err.log',
    out_file: '/var/log/secret-shopper/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
  }]
};
EOF

# Create log directory
mkdir -p /var/log/secret-shopper

# Configure Nginx
echo "⚙️  Configuring Nginx..."
cat > /etc/nginx/sites-available/secret-shopper << 'EOF'
server {
    listen 80;
    server_name _;  # Accept any server name

    # Frontend - static files
    location / {
        root /var/www/secret-shopper/client/dist;
        try_files $uri $uri/ /index.html;
        
        # Enable gzip compression
        gzip on;
        gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
    }

    # API - proxy to Node.js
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
        
        # Increase timeout for PDF generation
        proxy_read_timeout 300s;
        proxy_connect_timeout 300s;
    }

    # Uploaded photos
    location /uploads {
        alias /var/www/secret-shopper/server/uploads;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
}
EOF

# Enable site
ln -sf /etc/nginx/sites-available/secret-shopper /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test Nginx configuration
nginx -t

# Restart Nginx
systemctl restart nginx

# Setup PM2 to start on boot
echo "⚙️  Configuring PM2 startup..."
pm2 startup systemd -u root --hp /root
pm2 save

# Create start script
echo "📝 Creating start script..."
cat > /var/www/secret-shopper/start.sh << 'EOF'
#!/bin/bash
cd /var/www/secret-shopper
pm2 start ecosystem.config.js
EOF
chmod +x /var/www/secret-shopper/start.sh

cat > /var/www/secret-shopper/stop.sh << 'EOF'
#!/bin/bash
pm2 stop secret-shopper-api
EOF
chmod +x /var/www/secret-shopper/stop.sh

# Create backup script
echo "📝 Creating backup script..."
cat > /var/www/secret-shopper/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/var/backups/secret-shopper"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Backup database
cp /var/www/secret-shopper/server/secret_shopper.db $BACKUP_DIR/db_$DATE.db

# Backup uploads
tar -czf $BACKUP_DIR/uploads_$DATE.tar.gz -C /var/www/secret-shopper/server uploads

# Keep only last 10 backups
ls -t $BACKUP_DIR/db_*.db | tail -n +11 | xargs -r rm
ls -t $BACKUP_DIR/uploads_*.tar.gz | tail -n +11 | xargs -r rm

echo "Backup completed: $DATE"
EOF
chmod +x /var/www/secret-shopper/backup.sh

# Setup daily backup cron job
(crontab -l 2>/dev/null; echo "0 2 * * * /var/www/secret-shopper/backup.sh >> /var/log/secret-shopper/backup.log 2>&1") | crontab -

# Setup firewall
echo "🔒 Configuring firewall..."
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp   # SSH
ufw allow 80/tcp   # HTTP
ufw allow 443/tcp  # HTTPS
ufw --force enable

echo ""
echo "✅ Deployment Complete!"
echo ""
echo "📋 Next Steps:"
echo "   1. Upload your code to /var/www/secret-shopper"
echo "   2. Run: cd /var/www/secret-shopper && ./start.sh"
echo "   3. Access your app at: http://YOUR_DROPLET_IP"
echo "   4. Default login: admin@secretshopper.com / admin123"
echo "   5. Change the admin password immediately!"
echo ""
echo "🔧 Useful Commands:"
echo "   - View logs: pm2 logs secret-shopper-api"
echo "   - Restart: pm2 restart secret-shopper-api"
echo "   - Stop: ./stop.sh"
echo "   - Backup: ./backup.sh"
echo ""
echo "📧 To enable email notifications:"
echo "   Edit: /var/www/secret-shopper/server/.env"
echo "   Add your SMTP credentials"
echo "   Restart: pm2 restart secret-shopper-api"
echo ""
echo "🔒 To add SSL (HTTPS):"
echo "   certbot --nginx -d your-domain.com"
echo ""