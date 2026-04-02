// Email and Notification Configuration
// Set these environment variables or update defaults for your SMTP server

export const emailConfig = {
  // SMTP Configuration
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true' || false,
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || ''
    }
  },
  
  // From address
  from: process.env.EMAIL_FROM || 'Secret Shopper Program <noreply@secretshopper.com>',
  
  // Notification settings
  notifications: {
    // Send email when new survey is submitted
    onNewSurvey: true,
    
    // Send email for low scores (below threshold)
    onLowScore: true,
    lowScoreThreshold: 3, // Notify if any category is rated 3 or below
    
    // Send daily/weekly summary reports
    summaryReports: {
      enabled: false,
      frequency: 'daily', // 'daily' or 'weekly'
      dayOfWeek: 1, // 0 = Sunday, 1 = Monday, etc. (for weekly)
      time: '09:00' // HH:MM format
    },
    
    // Who receives notifications
    recipients: {
      admin: true,
      manager: true,
      operator: false // Operators don't get notifications by default
    }
  }
};

export default emailConfig;