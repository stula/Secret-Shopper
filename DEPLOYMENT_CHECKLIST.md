# 🚀 Quick Deployment Checklist

## Before You Start
- [ ] DigitalOcean account created
- [ ] Code pushed to GitHub (or ready to upload)
- [ ] Domain name purchased (optional)
- [ ] Credit card for DigitalOcean ($6-12/month)

---

## Step 1: Create Droplet (5 minutes)
- [ ] Login to DigitalOcean
- [ ] Create Droplet
  - [ ] Ubuntu 22.04
  - [ ] $6/mo Basic plan
  - [ ] SSH key or password auth
- [ ] Copy the Droplet IP address

---

## Step 2: Connect & Deploy (10 minutes)

**Option A: Automated (Easiest)**
```bash
# 1. Upload deploy script
scp deploy.sh root@YOUR_IP:/root/

# 2. SSH into server
ssh root@YOUR_IP

# 3. Run script
chmod +x /root/deploy.sh
/root/deploy.sh

# 4. Upload your code when prompted
```

**Option B: Manual**
Follow DEPLOYMENT.md for step-by-step instructions.

---

## Step 3: Configure (5 minutes)
- [ ] Access app at `http://YOUR_IP`
- [ ] Login: admin@secretshopper.com / admin123
- [ ] **Change admin password immediately!**
- [ ] Create additional users
- [ ] Add your stores
- [ ] Customize questions (if needed)

---

## Step 4: Email Setup (Optional - 5 minutes)
- [ ] Edit `/var/www/secret-shopper/server/.env`
- [ ] Add SMTP credentials
- [ ] Restart: `pm2 restart secret-shopper-api`
- [ ] Test email in app settings

---

## Step 5: SSL/Domain (Optional - 10 minutes)
- [ ] Point domain A record to Droplet IP
- [ ] Wait for DNS propagation (5-30 min)
- [ ] Run: `certbot --nginx -d yourdomain.com`
- [ ] Test HTTPS access

---

## You're Live! 🎉

**Your app is now accessible from anywhere!**

### URLs:
- **Survey**: `http://YOUR_IP` or `https://yourdomain.com`
- **Login**: `http://YOUR_IP/login`

### Default Login:
- Email: `admin@secretshopper.com`
- Password: `admin123` ⚠️ **CHANGE THIS!**

---

## Daily Management Commands

```bash
# View logs
pm2 logs

# Restart app
pm2 restart secret-shopper-api

# Update app (after code changes)
cd /var/www/secret-shopper
git pull
npm run setup
cd client && npm run build && cd ..
pm2 restart secret-shopper-api

# Backup
cp server/secret_shopper.db backup_$(date +%Y%m%d).db
```

---

## Need Help?

1. Check logs: `pm2 logs`
2. Check DEPLOYMENT.md for detailed steps
3. Verify server is running: `systemctl status nginx`

---

**Total Time: ~20-30 minutes**
**Monthly Cost: $6-12**