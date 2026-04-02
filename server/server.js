import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { format, subMonths } from 'date-fns';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import fs from 'fs';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import surveyConfig from './config/surveyConfig.js';
import emailService from './services/emailService.js';
import pdfService from './services/pdfService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const SALT_ROUNDS = 10;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const surveyId = req.params.surveyId || uuidv4();
    const dir = path.join(uploadsDir, surveyId);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: surveyConfig.settings.photoMaxSizeMB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (surveyConfig.settings.allowedPhotoTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and WebP are allowed.'));
    }
  }
});

// Initialize SQLite database
const db = new sqlite3.Database(path.join(__dirname, 'secret_shopper.db'));

// Create tables
db.serialize(() => {
  // Users table with roles
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'manager', 'operator')),
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME,
    is_active BOOLEAN DEFAULT 1
  )`);

  // User store assignments (for operators and managers)
  db.run(`CREATE TABLE IF NOT EXISTS user_stores (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    store_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (store_id) REFERENCES stores(id),
    UNIQUE(user_id, store_id)
  )`);

  // Stores table
  db.run(`CREATE TABLE IF NOT EXISTS stores (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT,
    manager TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Build dynamic survey columns
  const categoryColumns = surveyConfig.categories.map(cat => `
    ${cat.id} INTEGER,
    ${cat.id}_comment TEXT,
    ${cat.id}_photos TEXT
  `).join(',\n    ');

  // Survey responses table
  db.run(`CREATE TABLE IF NOT EXISTS surveys (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    shopper_name TEXT,
    shopper_email TEXT,
    visit_date DATE NOT NULL,
    ${categoryColumns},
    would_recommend BOOLEAN,
    visit_type TEXT,
    party_size TEXT,
    general_comments TEXT,
    general_photos TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (store_id) REFERENCES stores(id)
  )`);

  // Create default admin user if none exists
  db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
    if (row && row.count === 0) {
      const adminId = uuidv4();
      const hashedPassword = bcrypt.hashSync('admin123', SALT_ROUNDS);
      
      db.run(
        "INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, ?)",
        [adminId, 'admin@secretshopper.com', hashedPassword, 'System Admin', 'admin'],
        function(err) {
          if (!err) {
            console.log('Default admin created: admin@secretshopper.com / admin123');
          }
        }
      );
    }
  });

  // Insert sample stores if none exist
  db.get("SELECT COUNT(*) as count FROM stores", (err, row) => {
    if (row && row.count === 0) {
      const sampleStores = [
        { id: uuidv4(), name: 'Downtown Location', location: '123 Main St', manager: 'John Smith' },
        { id: uuidv4(), name: 'Mall Location', location: '456 Shopping Center', manager: 'Sarah Johnson' },
        { id: uuidv4(), name: 'Airport Location', location: 'Terminal 3', manager: 'Mike Chen' },
        { id: uuidv4(), name: 'Suburban Location', location: '789 Oak Ave', manager: 'Lisa Davis' }
      ];
      
      const stmt = db.prepare("INSERT INTO stores (id, name, location, manager) VALUES (?, ?, ?, ?)");
      sampleStores.forEach(store => {
        stmt.run(store.id, store.name, store.location, store.manager);
      });
      stmt.finalize();
      console.log('Sample stores created');
    }
  });
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token.' });
    }
    req.user = user;
    next();
  });
};

// Role-based authorization middleware
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

// Get user's assigned stores
const getUserStores = (userId) => {
  return new Promise((resolve, reject) => {
    db.all(
      "SELECT store_id FROM user_stores WHERE user_id = ?",
      [userId],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map(r => r.store_id));
      }
    );
  });
};

// Public routes (no authentication required)

// Get survey configuration (public for survey form)
app.get('/api/config', (req, res) => {
  res.json(surveyConfig);
});

// Get all stores (public for survey form)
app.get('/api/stores', (req, res) => {
  db.all("SELECT * FROM stores ORDER BY name", (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Submit survey (public - no login required)
app.post('/api/surveys', (req, res) => {
  const surveyId = uuidv4();
  const {
    store_id,
    shopper_name,
    shopper_email,
    visit_date,
    would_recommend,
    visit_type,
    party_size,
    general_comments,
    ...categoryData
  } = req.body;

  const categoryColumns = [];
  const categoryValues = [];
  
  surveyConfig.categories.forEach(cat => {
    categoryColumns.push(cat.id, `${cat.id}_comment`, `${cat.id}_photos`);
    categoryValues.push(
      categoryData[cat.id] || null,
      categoryData[`${cat.id}_comment`] || null,
      JSON.stringify(categoryData[`${cat.id}_photos`] || [])
    );
  });

  const allColumns = [
    'id', 'store_id', 'shopper_name', 'shopper_email', 'visit_date',
    ...categoryColumns,
    'would_recommend', 'visit_type', 'party_size', 'general_comments', 'general_photos'
  ];

  const allValues = [
    surveyId, store_id, shopper_name, shopper_email, visit_date,
    ...categoryValues,
    would_recommend ? 1 : 0, visit_type || null, party_size || null, 
    general_comments || null, JSON.stringify([])
  ];

  const placeholders = allColumns.map(() => '?').join(',');

  db.run(
    `INSERT INTO surveys (${allColumns.join(',')}) VALUES (${placeholders})`,
    allValues,
    async function(err) {
      if (err) {
        console.error('Survey insert error:', err);
        res.status(500).json({ error: err.message });
        return;
      }

      // Send email notifications
      try {
        // Get store name
        db.get("SELECT name FROM stores WHERE id = ?", [store_id], async (err, storeRow) => {
          if (!err && storeRow) {
            const storeName = storeRow.name;
            
            // Build survey data for email
            const surveyData = {
              shopper_name,
              shopper_email,
              visit_date,
              overall_rating: categoryData[surveyConfig.categories[0]?.id],
              general_comments
            };

            // Get notification recipients (admins and managers)
            db.all(
              "SELECT email FROM users WHERE role IN ('admin', 'manager') AND is_active = 1",
              [],
              async (err, userRows) => {
                if (!err && userRows.length > 0) {
                  const recipients = userRows.map(u => u.email);
                  
                  // Send new survey notification
                  await emailService.sendNewSurveyNotification(surveyData, storeName, recipients);
                  
                  // Check for low scores and send alert if needed
                  const lowCategories = [];
                  surveyConfig.categories.forEach(cat => {
                    const rating = categoryData[cat.id];
                    if (rating && rating <= 3) {
                      lowCategories.push({
                        label: cat.label,
                        rating,
                        comment: categoryData[`${cat.id}_comment`]
                      });
                    }
                  });
                  
                  if (lowCategories.length > 0) {
                    await emailService.sendLowScoreAlert(surveyData, storeName, lowCategories, recipients);
                  }
                }
              }
            );
          }
        });
      } catch (emailErr) {
        console.error('Email notification error:', emailErr);
        // Don't fail the survey submission if email fails
      }

      res.json({ 
        success: true, 
        id: surveyId,
        message: 'Survey submitted successfully!'
      });
    }
  );
});

// Upload photos for a survey (public)
app.post('/api/surveys/:surveyId/photos', upload.array('photos', 10), (req, res) => {
  const { surveyId } = req.params;
  const { category } = req.body;
  
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No files uploaded' });
  }

  const photoUrls = req.files.map(file => `/uploads/${surveyId}/${file.filename}`);
  const column = category ? `${category}_photos` : 'general_photos';
  
  db.get(`SELECT ${column} FROM surveys WHERE id = ?`, [surveyId], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    const existingPhotos = row && row[column] ? JSON.parse(row[column]) : [];
    const allPhotos = [...existingPhotos, ...photoUrls];

    db.run(
      `UPDATE surveys SET ${column} = ? WHERE id = ?`,
      [JSON.stringify(allPhotos), surveyId],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ 
          success: true, 
          photos: photoUrls,
          message: 'Photos uploaded successfully'
        });
      }
    );
  });
});

// Authentication routes

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  db.get(
    "SELECT * FROM users WHERE email = ? AND is_active = 1",
    [email],
    (err, user) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }

      if (!user || !bcrypt.compareSync(password, user.password)) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      // Update last login
      db.run("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?", [user.id]);

      // Get user's assigned stores
      getUserStores(user.id).then(storeIds => {
        const token = jwt.sign(
          { 
            id: user.id, 
            email: user.email, 
            name: user.name, 
            role: user.role,
            storeIds: storeIds
          },
          JWT_SECRET,
          { expiresIn: '24h' }
        );

        res.json({
          token,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            storeIds: storeIds
          }
        });
      }).catch(err => {
        res.status(500).json({ error: err.message });
      });
    }
  );
});

// Get current user
app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// Change password
app.post('/api/auth/change-password', authenticateToken, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  // Get current user with password
  db.get("SELECT password FROM users WHERE id = ?", [userId], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    if (!row) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Verify current password
    if (!bcrypt.compareSync(currentPassword, row.password)) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedPassword = bcrypt.hashSync(newPassword, SALT_ROUNDS);

    // Update password
    db.run(
      "UPDATE users SET password = ? WHERE id = ?",
      [hashedPassword, userId],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ success: true, message: 'Password changed successfully' });
      }
    );
  });
});

// Admin reset user password
app.post('/api/users/:id/reset-password', authenticateToken, requireRole(['admin', 'manager']), (req, res) => {
  const { id } = req.params;
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  // Managers can only reset operators' passwords
  if (req.user.role === 'manager') {
    db.get("SELECT role, created_by FROM users WHERE id = ?", [id], (err, row) => {
      if (err || !row) {
        return res.status(404).json({ error: 'User not found' });
      }
      if (row.role !== 'operator' || row.created_by !== req.user.id) {
        return res.status(403).json({ error: 'Can only reset passwords for operators you created' });
      }
      
      resetPassword(id, newPassword, res);
    });
  } else {
    resetPassword(id, newPassword, res);
  }
});

function resetPassword(userId, newPassword, res) {
  const hashedPassword = bcrypt.hashSync(newPassword, SALT_ROUNDS);
  
  db.run(
    "UPDATE users SET password = ? WHERE id = ?",
    [hashedPassword, userId],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ success: true, message: 'Password reset successfully' });
    }
  );
}

// Protected routes - require authentication

// User Management (Admin only)
app.get('/api/users', authenticateToken, requireRole(['admin', 'manager']), (req, res) => {
  let query = `
    SELECT u.id, u.email, u.name, u.role, u.created_at, u.last_login, u.is_active,
           creator.name as created_by_name
    FROM users u
    LEFT JOIN users creator ON u.created_by = creator.id
    WHERE u.is_active = 1
  `;
  const params = [];

  // Managers can only see operators they created
  if (req.user.role === 'manager') {
    query += " AND (u.created_by = ? OR u.id = ?)";
    params.push(req.user.id, req.user.id);
  }

  query += " ORDER BY u.created_at DESC";

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/users', authenticateToken, requireRole(['admin', 'manager']), (req, res) => {
  const { email, password, name, role, storeIds } = req.body;

  // Managers can only create operators, Admins can create any role
  if (req.user.role === 'manager' && role !== 'operator') {
    return res.status(403).json({ error: 'Managers can only create operators' });
  }

  const id = uuidv4();
  const hashedPassword = bcrypt.hashSync(password, SALT_ROUNDS);

  db.run(
    "INSERT INTO users (id, email, password, name, role, created_by) VALUES (?, ?, ?, ?, ?, ?)",
    [id, email, hashedPassword, name, role, req.user.id],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          res.status(400).json({ error: 'Email already exists' });
        } else {
          res.status(500).json({ error: err.message });
        }
        return;
      }

      // Assign stores if provided
      if (storeIds && storeIds.length > 0) {
        const stmt = db.prepare("INSERT INTO user_stores (id, user_id, store_id) VALUES (?, ?, ?)");
        storeIds.forEach(storeId => {
          stmt.run(uuidv4(), id, storeId);
        });
        stmt.finalize();
      }

      res.json({ 
        success: true, 
        id,
        message: 'User created successfully'
      });
    }
  );
});

app.delete('/api/users/:id', authenticateToken, requireRole(['admin', 'manager']), (req, res) => {
  const { id } = req.params;

  // Can't delete yourself
  if (id === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }

  // Managers can only delete operators they created
  if (req.user.role === 'manager') {
    db.get("SELECT created_by FROM users WHERE id = ?", [id], (err, row) => {
      if (err || !row || row.created_by !== req.user.id) {
        return res.status(403).json({ error: 'Can only delete operators you created' });
      }
      
      db.run("UPDATE users SET is_active = 0 WHERE id = ?", [id], function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ success: true, message: 'User deleted successfully' });
      });
    });
  } else {
    db.run("UPDATE users SET is_active = 0 WHERE id = ?", [id], function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ success: true, message: 'User deleted successfully' });
    });
  }
});

// Get user's assigned stores
app.get('/api/users/:id/stores', authenticateToken, (req, res) => {
  const { id } = req.params;
  
  // Users can only see their own stores unless they're admin/manager
  if (req.user.role === 'operator' && req.user.id !== id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  db.all(
    `SELECT s.* FROM stores s
     JOIN user_stores us ON s.id = us.store_id
     WHERE us.user_id = ?`,
    [id],
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json(rows);
    }
  );
});

// Assign stores to user
app.post('/api/users/:id/stores', authenticateToken, requireRole(['admin', 'manager']), (req, res) => {
  const { id } = req.params;
  const { storeIds } = req.body;

  // Delete existing assignments
  db.run("DELETE FROM user_stores WHERE user_id = ?", [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    // Insert new assignments
    if (storeIds && storeIds.length > 0) {
      const stmt = db.prepare("INSERT INTO user_stores (id, user_id, store_id) VALUES (?, ?, ?)");
      storeIds.forEach(storeId => {
        stmt.run(uuidv4(), id, storeId);
      });
      stmt.finalize();
    }

    res.json({ success: true, message: 'Store assignments updated' });
  });
});

// Store Management (Admin only)
app.post('/api/stores', authenticateToken, requireRole(['admin']), (req, res) => {
  const { name, location, manager } = req.body;
  const id = uuidv4();
  
  db.run(
    "INSERT INTO stores (id, name, location, manager) VALUES (?, ?, ?, ?)",
    [id, name, location, manager],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id, name, location, manager });
    }
  );
});

app.delete('/api/stores/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const { id } = req.params;
  
  db.run("DELETE FROM stores WHERE id = ?", [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ success: true, message: 'Store deleted successfully' });
  });
});

// Get surveys with filters (protected)
app.get('/api/surveys', authenticateToken, (req, res) => {
  const { store_ids, start_date, end_date } = req.query;
  
  let query = `
    SELECT s.*, st.name as store_name, st.location 
    FROM surveys s
    JOIN stores st ON s.store_id = st.id
    WHERE 1=1
  `;
  const params = [];

  // Filter by user's assigned stores (for operators)
  if (req.user.role === 'operator') {
    if (!req.user.storeIds || req.user.storeIds.length === 0) {
      return res.json([]); // No stores assigned
    }
    query += ` AND s.store_id IN (${req.user.storeIds.map(() => '?').join(',')})`;
    params.push(...req.user.storeIds);
  }

  if (store_ids) {
    const ids = store_ids.split(',');
    query += ` AND s.store_id IN (${ids.map(() => '?').join(',')})`;
    params.push(...ids);
  }

  if (start_date) {
    query += ` AND s.visit_date >= ?`;
    params.push(start_date);
  }

  if (end_date) {
    query += ` AND s.visit_date <= ?`;
    params.push(end_date);
  }

  query += ` ORDER BY s.visit_date DESC`;

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    // Parse JSON photo arrays
    const parsedRows = rows.map(row => {
      surveyConfig.categories.forEach(cat => {
        if (row[`${cat.id}_photos`]) {
          try {
            row[`${cat.id}_photos`] = JSON.parse(row[`${cat.id}_photos`]);
          } catch (e) {
            row[`${cat.id}_photos`] = [];
          }
        }
      });
      if (row.general_photos) {
        try {
          row.general_photos = JSON.parse(row.general_photos);
        } catch (e) {
          row.general_photos = [];
        }
      }
      return row;
    });
    res.json(parsedRows);
  });
});

// Get dashboard stats (protected)
app.get('/api/dashboard/stats', authenticateToken, (req, res) => {
  const { store_ids, months = 6 } = req.query;
  
  const monthsAgo = format(subMonths(new Date(), parseInt(months)), 'yyyy-MM-dd');
  
  let storeFilter = '';
  const params = [monthsAgo];
  
  // Filter by user's assigned stores
  if (req.user.role === 'operator') {
    if (!req.user.storeIds || req.user.storeIds.length === 0) {
      return res.json({
        stats: {},
        storeComparison: [],
        trends: [],
        categories: []
      });
    }
    storeFilter = `AND s.store_id IN (${req.user.storeIds.map(() => '?').join(',')})`;
    params.push(...req.user.storeIds);
  }

  if (store_ids) {
    const ids = store_ids.split(',');
    storeFilter = `AND s.store_id IN (${ids.map(() => '?').join(',')})`;
    params.push(...ids);
  }

  // Build dynamic category averages
  const categoryAvgs = surveyConfig.categories.map(cat => 
    `AVG(s.${cat.id}) as avg_${cat.id}`
  ).join(',\n      ');

  db.get(`
    SELECT 
      ${categoryAvgs},
      SUM(CASE WHEN would_recommend = 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(*) as recommend_pct,
      COUNT(*) as total_surveys
    FROM surveys s
    WHERE s.visit_date >= ? ${storeFilter}
  `, params, (err, stats) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    const storeComparisonCols = surveyConfig.categories.map(cat =>
      `AVG(s.${cat.id}) as avg_${cat.id}`
    ).join(',\n        ');

    db.all(`
      SELECT 
        st.name as store_name,
        st.id as store_id,
        ${storeComparisonCols},
        COUNT(*) as survey_count
      FROM surveys s
      JOIN stores st ON s.store_id = st.id
      WHERE s.visit_date >= ? ${storeFilter}
      GROUP BY st.id, st.name
      ORDER BY avg_${surveyConfig.categories[0].id} DESC
    `, params, (err, storeComparison) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }

      db.all(`
        SELECT 
          strftime('%Y-%m', s.visit_date) as month,
          AVG(s.${surveyConfig.categories[0].id}) as avg_overall,
          COUNT(*) as survey_count
        FROM surveys s
        WHERE s.visit_date >= ? ${storeFilter}
        GROUP BY strftime('%Y-%m', s.visit_date)
        ORDER BY month
      `, params, (err, trends) => {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }

        const categoryQueries = surveyConfig.categories.map((cat, index) => `
          SELECT 
            '${cat.label}' as category,
            AVG(${cat.id}) as score,
            ${index + 1} as sort_order
          FROM surveys s
          WHERE s.visit_date >= ? ${storeFilter}
        `).join('\n          UNION ALL\n          ');

        const categoryParams = [...Array(surveyConfig.categories.length).fill(params).flat()];

        db.all(`
          ${categoryQueries}
          ORDER BY sort_order
        `, categoryParams, (err, categories) => {
          if (err) {
            res.status(500).json({ error: err.message });
            return;
          }

          const roundedStats = {};
          surveyConfig.categories.forEach(cat => {
            roundedStats[`avg_${cat.id}`] = Math.round(stats[`avg_${cat.id}`] * 10) / 10;
          });

          res.json({
            stats: {
              ...roundedStats,
              recommend_pct: Math.round(stats.recommend_pct) || 0,
              total_surveys: stats.total_surveys || 0
            },
            storeComparison: storeComparison.map(s => {
              const rounded = { ...s };
              surveyConfig.categories.forEach(cat => {
                rounded[`avg_${cat.id}`] = Math.round(s[`avg_${cat.id}`] * 10) / 10;
              });
              return rounded;
            }),
            trends,
            categories
          });
        });
      });
    });
  });
});

// Update survey config (Admin only)
app.post('/api/config', authenticateToken, requireRole(['admin']), (req, res) => {
  const newConfig = req.body;
  
  // Validate config structure
  if (!newConfig.categories || !Array.isArray(newConfig.categories)) {
    return res.status(400).json({ error: 'Invalid config: categories array required' });
  }

  // Write to config file
  const configPath = path.join(__dirname, 'config', 'surveyConfig.js');
  const configContent = `// Configurable Survey Questions
// Modify this file to adjust questions, categories, and rating labels

export const surveyConfig = ${JSON.stringify(newConfig, null, 2)};

export default surveyConfig;`;

  fs.writeFile(configPath, configContent, (err) => {
    if (err) {
      res.status(500).json({ error: 'Failed to save configuration' });
      return;
    }
    
    // Reload config (in production, you'd restart the server)
    res.json({ 
      success: true, 
      message: 'Configuration saved. Please restart the server to apply changes.'
    });
  });
});

// PDF Download Routes

// Download single survey as PDF
app.get('/api/surveys/:id/pdf', authenticateToken, async (req, res) => {
  const { id } = req.params;
  
  try {
    // Get survey data
    db.get(`
      SELECT s.*, st.name as store_name 
      FROM surveys s
      JOIN stores st ON s.store_id = st.id
      WHERE s.id = ?
    `, [id], async (err, survey) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (!survey) {
        res.status(404).json({ error: 'Survey not found' });
        return;
      }

      // Check permissions
      if (req.user.role === 'operator' && !req.user.storeIds.includes(survey.store_id)) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Parse photo arrays
      surveyConfig.categories.forEach(cat => {
        if (survey[`${cat.id}_photos`]) {
          try {
            survey[`${cat.id}_photos`] = JSON.parse(survey[`${cat.id}_photos`]);
          } catch (e) {
            survey[`${cat.id}_photos`] = [];
          }
        }
      });

      // Generate PDF
      const pdfBuffer = await pdfService.generateSurveyPDF(survey, survey.store_name, surveyConfig);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="survey-${id}.pdf"`);
      res.send(pdfBuffer);
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// Download dashboard report as PDF
app.get('/api/dashboard/pdf', authenticateToken, async (req, res) => {
  const { store_ids, months = 6 } = req.query;
  
  try {
    const monthsAgo = format(subMonths(new Date(), parseInt(months)), 'yyyy-MM-dd');
    
    let storeFilter = '';
    const params = [monthsAgo];
    
    // Filter by user's assigned stores
    if (req.user.role === 'operator') {
      if (!req.user.storeIds || req.user.storeIds.length === 0) {
        return res.status(403).json({ error: 'No stores assigned' });
      }
      storeFilter = `AND s.store_id IN (${req.user.storeIds.map(() => '?').join(',')})`;
      params.push(...req.user.storeIds);
    }

    if (store_ids) {
      const ids = store_ids.split(',');
      storeFilter = `AND s.store_id IN (${ids.map(() => '?').join(',')})`;
      params.push(...ids);
    }

    // Get stats
    const categoryAvgs = surveyConfig.categories.map(cat => 
      `AVG(s.${cat.id}) as avg_${cat.id}`
    ).join(', ');

    db.get(`
      SELECT ${categoryAvgs},
        SUM(CASE WHEN would_recommend = 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(*) as recommend_pct,
        COUNT(*) as total_surveys
      FROM surveys s
      WHERE s.visit_date >= ? ${storeFilter}
    `, params, async (err, stats) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }

      // Get store comparison
      const storeComparisonCols = surveyConfig.categories.map(cat =>
        `AVG(s.${cat.id}) as avg_${cat.id}`
      ).join(', ');

      db.all(`
        SELECT st.name as store_name, st.id as store_id, ${storeComparisonCols}, COUNT(*) as survey_count
        FROM surveys s
        JOIN stores st ON s.store_id = st.id
        WHERE s.visit_date >= ? ${storeFilter}
        GROUP BY st.id, st.name
      `, params, async (err, storeComparison) => {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }

        // Get categories
        const categoryQueries = surveyConfig.categories.map((cat, index) => `
          SELECT '${cat.label}' as category, AVG(${cat.id}) as score, ${index + 1} as sort_order
          FROM surveys s
          WHERE s.visit_date >= ? ${storeFilter}
        `).join(' UNION ALL ');

        db.all(`
          ${categoryQueries}
          ORDER BY sort_order
        `, [...Array(surveyConfig.categories.length).fill(params).flat()], async (err, categories) => {
          if (err) {
            res.status(500).json({ error: err.message });
            return;
          }

          // Round stats
          const roundedStats = {};
          surveyConfig.categories.forEach(cat => {
            roundedStats[`avg_${cat.id}`] = Math.round(stats[`avg_${cat.id}`] * 10) / 10;
          });
          roundedStats.recommend_pct = Math.round(stats.recommend_pct) || 0;
          roundedStats.total_surveys = stats.total_surveys || 0;

          // Round store comparison
          const roundedStoreComparison = storeComparison.map(s => {
            const rounded = { ...s };
            surveyConfig.categories.forEach(cat => {
              rounded[`avg_${cat.id}`] = Math.round(s[`avg_${cat.id}`] * 10) / 10;
            });
            return rounded;
          });

          // Generate PDF
          const pdfBuffer = await pdfService.generateDashboardPDF(
            roundedStats,
            roundedStoreComparison,
            [], // trends not included in PDF for simplicity
            categories,
            'monthly'
          );

          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="dashboard-report-${new Date().toISOString().split('T')[0]}.pdf"`);
          res.send(pdfBuffer);
        });
      });
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Something went wrong!' });
});

// Verify email configuration on startup
emailService.verifyEmailConfig();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Local: http://localhost:${PORT}`);
  console.log('Default admin: admin@secretshopper.com / admin123');
  console.log('');
  console.log('📧 Email notifications:');
  console.log('   Set SMTP_USER and SMTP_PASS env variables to enable email');
  console.log('   Or edit server/config/emailConfig.js');
});

export default app;