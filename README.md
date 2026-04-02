# 🕵️ Secret Shopper Program

A complete secret shopper evaluation system with **role-based access control**, **email notifications**, **PDF reports**, photo uploads, per-category comments, customizable questions, and analytics dashboard.

## ✨ Features

### 🔐 Authentication & Roles
- **Login system** with JWT tokens
- **Three user roles:**
  - **Admin**: Full access - manage users, stores, questions, email settings, view all reports
  - **Manager**: Create operators, view reports, assign stores
  - **Operator**: View assigned stores only
- **Store assignments** per user
- **Secure password hashing** with bcrypt

### 📧 Email Notifications
- **New Survey Alerts**: Instant email when survey is submitted
- **Low Score Alerts**: Automatic alerts for ratings ≤ 3 stars
- **Summary Reports**: Daily/weekly digest emails
- **Configurable recipients**: Admins, Managers, or all
- **Gmail/Outlook/SMTP support**

### 📄 PDF Reports
- **Download individual surveys** as PDF
- **Download dashboard reports** as PDF
- **Professional formatting** with charts and tables
- **Print-ready** reports for meetings

### 📋 Public Survey Form (No Login Required)
- **Accessible at**: `http://localhost:3000/` or `/survey`
- Mobile-responsive evaluation form
- **Photo uploads** for each category
- **Per-category comments**
- Collapsible sections
- Customizable questions

### 📊 Protected Dashboard (Login Required)
- **Login at**: `http://localhost:3000/login`
- Real-time statistics
- Store comparison charts
- Performance radar
- Trend analysis
- Recent surveys with expandable details
- Photo gallery
- **PDF download buttons**

### 👥 User Management (Admin/Manager)
- Create users with roles
- Assign stores to users
- View user activity
- Deactivate users

### 📝 Question Editor (Admin)
- **In-app question customization**
- Add/remove categories
- Edit rating labels
- Enable/disable comments & photos
- Reorder categories
- Global settings

### ⚙️ Email Settings (Admin)
- Configure SMTP server
- Set notification preferences
- Test email configuration
- Manage recipient lists

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd secret-shopper-program
npm run setup
cd server
npm install  # Install auth, email, and PDF dependencies
```

### 2. Start the Application

```bash
cd /secret-shopper-program
npm run dev
```

### 3. Access the Application

| URL | Description | Login Required |
|-----|-------------|----------------|
| `http://localhost:3000/` | Public survey form | ❌ No |
| `http://localhost:3000/login` | Staff login | - |
| `http://localhost:3000/dashboard` | Dashboard & reports | ✅ Yes |

### 4. Default Login

```
Email: admin@secretshopper.com
Password: admin123
```

**⚠️ Change this password after first login!**

---

## 📧 Email Setup (Optional)

### Gmail Configuration

1. Enable 2-Factor Authentication on your Google account
2. Go to Google Account → Security → App Passwords
3. Generate an App Password for "Mail"
4. In the app, go to **Email Settings** (Admin only)
5. Enter:
   - **Host**: `smtp.gmail.com`
   - **Port**: `587`
   - **Username**: Your Gmail address
   - **Password**: The 16-character App Password (not your regular password!)
   - **Secure**: Unchecked

### Other Email Providers

| Provider | Host | Port | Secure |
|----------|------|------|--------|
| Gmail | smtp.gmail.com | 587 | No |
| Outlook | smtp.office365.com | 587 | No |
| Yahoo | smtp.mail.yahoo.com | 587 | No |

---

## 👤 User Roles & Permissions

| Feature | Admin | Manager | Operator |
|---------|-------|---------|----------|
| View Dashboard | ✅ All stores | ✅ All stores | ✅ Assigned only |
| View Reports | ✅ All stores | ✅ All stores | ✅ Assigned only |
| Download PDFs | ✅ | ✅ | ✅ Assigned only |
| Manage Users | ✅ All roles | ✅ Operators only | ❌ |
| Manage Stores | ✅ | ❌ | ❌ |
| Edit Questions | ✅ | ❌ | ❌ |
| Email Settings | ✅ | ❌ | ❌ |
| Submit Survey | ❌ (public) | ❌ (public) | ❌ (public) |

---

## 📖 Usage Guide

### For Secret Shoppers (Public)

1. Visit `http://localhost:3000/`
2. Select store location
3. Fill in your information
4. Click each category to expand
5. Rate, add comments, upload photos
6. Submit

### For Admins

1. **Login** at `/login`
2. **Dashboard**: View reports, download PDFs
3. **Users**: Create managers and operators
4. **Stores**: Add/remove store locations
5. **Questions**: Customize survey questions
6. **Email**: Configure SMTP and notifications

### For Managers

1. **Login** at `/login`
2. **Dashboard**: View all store reports
3. **Users**: Create operators only
4. Assign stores to operators

### For Operators

1. **Login** at `/login`
2. **Dashboard**: View only assigned stores
3. Filter and analyze your stores
4. Download PDF reports

---

## 📄 PDF Reports

### Download Individual Survey
1. Go to **Dashboard**
2. Find the survey in "Recent Surveys"
3. Click the **📄 PDF icon** next to the survey
4. Save the PDF to your computer

### Download Dashboard Report
1. Go to **Dashboard**
2. Apply any filters (stores, time period)
3. Click **"Download PDF Report"** button at the top
4. Save the comprehensive report

---

## 🎨 Customizing Questions (In-App)

**Admin only** - Go to **Questions** in the navigation:

### Edit Categories
- Click any category to expand
- Change ID, label, description
- Toggle comments/photos
- Customize rating labels (1-5 stars)
- Drag to reorder

### Global Settings
- Allow general comments
- Allow general photos
- Max photos per category

### Save Changes
Click **"Save Changes"** → Restart server to apply.

---

## 📧 Email Notifications

### Types of Notifications

1. **New Survey**: Sent immediately when survey submitted
2. **Low Score Alert**: Sent when any category ≤ 3 stars
3. **Summary Report**: Daily or weekly digest

### Configure Notifications

1. Go to **Email Settings** (Admin only)
2. Set up SMTP configuration
3. Toggle notification types
4. Select recipients (Admins, Managers, Operators)
5. Send test email to verify

---

## 🗄️ Database Schema

### Users Table
```sql
- id, email, password, name, role
- created_by, created_at, last_login, is_active
```

### User Stores Table
```sql
- id, user_id, store_id
```

### Stores Table
```sql
- id, name, location, manager
```

### Surveys Table
```sql
- id, store_id, shopper info
- [dynamic category columns]
- photos, comments, timestamps
```

---

## 🔌 API Endpoints

### Public (No Auth)
- `GET /api/config` - Survey configuration
- `GET /api/stores` - List stores
- `POST /api/surveys` - Submit survey
- `POST /api/surveys/:id/photos` - Upload photos

### Authentication
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Protected (Requires Auth)
- `GET /api/users` - List users
- `POST /api/users` - Create user
- `DELETE /api/users/:id` - Delete user
- `GET /api/users/:id/stores` - Get user's stores
- `POST /api/users/:id/stores` - Assign stores
- `GET /api/surveys` - Get surveys (filtered by role)
- `GET /api/surveys/:id/pdf` - Download survey PDF
- `GET /api/dashboard/stats` - Get stats (filtered by role)
- `GET /api/dashboard/pdf` - Download dashboard PDF
- `POST /api/stores` - Create store (Admin only)
- `POST /api/config` - Update questions (Admin only)

---

## 🛠️ Tech Stack

- **Frontend**: React + TypeScript + Tailwind CSS + Recharts
- **Backend**: Node.js + Express
- **Database**: SQLite
- **Auth**: JWT + bcrypt
- **Email**: Nodemailer (SMTP)
- **PDF**: Puppeteer
- **File Uploads**: Multer
- **Icons**: Lucide React

---

## 🔒 Security Notes

1. **Change default admin password** immediately
2. Use **App Passwords** for Gmail (not regular password)
3. Use HTTPS in production
4. Set strong `JWT_SECRET` environment variable
5. Regular database backups
6. Photo uploads stored locally - consider S3 for production

---

## 🚢 Production Deployment

### Environment Variables
```bash
JWT_SECRET=your-super-secret-key-here
PORT=3001
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### Build for Production
```bash
cd client
npm run build
```

### Upgrade Database
Consider migrating to PostgreSQL for production:
```bash
# Install pg
npm install pg

# Update connection in server.js
```

---

## 📝 Changelog

### v2.1.0 (Current)
- ✅ Email notifications (new survey, low score, summaries)
- ✅ PDF report generation (individual & dashboard)
- ✅ Email settings UI for Admins
- ✅ Test email functionality

### v2.0.0
- ✅ Role-based access control (Admin, Manager, Operator)
- ✅ Authentication system with JWT
- ✅ User management interface
- ✅ Store assignments per user
- ✅ In-app question editor
- ✅ Public survey (no login required)
- ✅ Protected dashboard

### v1.1.0
- ✅ Photo uploads per category
- ✅ Per-category comments
- ✅ Collapsible survey sections
- ✅ Customizable questions via config file

### v1.0.0
- ✅ Initial release
- ✅ Survey form
- ✅ Dashboard with charts
- ✅ Store management

---

## 🤝 Support

- **Default login**: admin@secretshopper.com / admin123
- **Config file**: `server/config/surveyConfig.js`
- **Email config**: `server/config/emailConfig.js`
- **Uploads folder**: `server/uploads/`

---

Built with ❤️ for better restaurant experiences 🍔