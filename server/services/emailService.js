import nodemailer from 'nodemailer';
import emailConfig from '../config/emailConfig.js';

// Create transporter
const transporter = nodemailer.createTransport(emailConfig.smtp);

// Verify connection on startup
export const verifyEmailConfig = async () => {
  try {
    await transporter.verify();
    console.log('✅ Email service is ready');
    return true;
  } catch (error) {
    console.log('⚠️  Email service not configured:', error.message);
    console.log('   Set SMTP_USER and SMTP_PASS environment variables to enable email notifications');
    return false;
  }
};

// Send email helper
const sendEmail = async (to, subject, html, attachments = []) => {
  // Skip if no SMTP credentials
  if (!emailConfig.smtp.auth.user || !emailConfig.smtp.auth.pass) {
    console.log('📧 Email skipped (no SMTP config):', subject);
    return { success: false, reason: 'no_smtp_config' };
  }

  try {
    const info = await transporter.sendMail({
      from: emailConfig.from,
      to,
      subject,
      html,
      attachments
    });
    console.log('📧 Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email failed:', error.message);
    return { success: false, error: error.message };
  }
};

// New survey notification
export const sendNewSurveyNotification = async (surveyData, storeName, recipientEmails) => {
  if (!emailConfig.notifications.onNewSurvey || recipientEmails.length === 0) {
    return { success: false, reason: 'notifications_disabled' };
  }

  const { shopper_name, visit_date, overall_rating, general_comments } = surveyData;
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #3B82F6;">🕵️ New Secret Shopper Survey Submitted</h2>
      
      <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0;">Survey Details</h3>
        <table style="width: 100%;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Store:</td>
            <td style="padding: 8px 0; font-weight: bold;">${storeName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Shopper:</td>
            <td style="padding: 8px 0;">${shopper_name}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Visit Date:</td>
            <td style="padding: 8px 0;">${new Date(visit_date).toLocaleDateString()}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Overall Rating:</td>
            <td style="padding: 8px 0; font-size: 24px; color: #fbbf24;">
              ${'★'.repeat(overall_rating)}${'☆'.repeat(5 - overall_rating)}
              <span style="font-size: 14px; color: #6b7280; margin-left: 8px;">${overall_rating}/5</span>
            </td>
          </tr>
        </table>
      </div>

      ${general_comments ? `
      <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #92400e;">💬 Comments</h4>
        <p style="margin: 0; color: #78350f;">${general_comments}</p>
      </div>
      ` : ''}

      <div style="text-align: center; margin: 30px 0;">
        <a href="http://localhost:3000/dashboard" 
           style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          View Full Report
        </a>
      </div>

      <p style="color: #9ca3af; font-size: 12px; text-align: center;">
        This is an automated notification from the Secret Shopper Program.
      </p>
    </div>
  `;

  return sendEmail(
    recipientEmails.join(', '),
    `🕵️ New Survey: ${storeName} - ${overall_rating}/5 stars`,
    html
  );
};

// Low score alert notification
export const sendLowScoreAlert = async (surveyData, storeName, lowCategories, recipientEmails) => {
  if (!emailConfig.notifications.onLowScore || recipientEmails.length === 0) {
    return { success: false, reason: 'notifications_disabled' };
  }

  const { shopper_name, visit_date } = surveyData;
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #dc2626;">⚠️ Low Score Alert</h2>
      
      <div style="background: #fef2f2; border: 2px solid #fecaca; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #991b1b;">Attention Required</h3>
        <p style="color: #7f1d1d;">
          A secret shopper survey for <strong>${storeName}</strong> received low scores 
          that require your attention.
        </p>
      </div>

      <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0;">Survey Details</h3>
        <table style="width: 100%;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Store:</td>
            <td style="padding: 8px 0; font-weight: bold;">${storeName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Shopper:</td>
            <td style="padding: 8px 0;">${shopper_name}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Visit Date:</td>
            <td style="padding: 8px 0;">${new Date(visit_date).toLocaleDateString()}</td>
          </tr>
        </table>
      </div>

      <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #92400e;">⚠️ Low Scoring Categories</h3>
        <ul style="margin: 0; padding-left: 20px;">
          ${lowCategories.map(cat => `
            <li style="padding: 8px 0; color: #78350f;">
              <strong>${cat.label}:</strong> ${cat.rating}/5 - ${cat.comment || 'No comment provided'}
            </li>
          `).join('')}
        </ul>
      </div>

      <div style="text-align: center; margin: 30px 0;">
        <a href="http://localhost:3000/dashboard" 
           style="background: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          View Full Report
        </a>
      </div>

      <p style="color: #9ca3af; font-size: 12px; text-align: center;">
        This is an automated alert from the Secret Shopper Program.
      </p>
    </div>
  `;

  return sendEmail(
    recipientEmails.join(', '),
    `⚠️ Low Score Alert: ${storeName}`,
    html
  );
};

// Summary report email
export const sendSummaryReport = async (stats, storeComparison, recipientEmails, period = 'daily') => {
  if (!emailConfig.notifications.summaryReports.enabled || recipientEmails.length === 0) {
    return { success: false, reason: 'summary_disabled' };
  }

  const periodText = period === 'daily' ? 'Daily' : 'Weekly';
  const dateText = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #3B82F6;">📊 ${periodText} Summary Report</h2>
      <p style="color: #6b7280;">${dateText}</p>
      
      <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0;">Overview</h3>
        <table style="width: 100%;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Total Surveys:</td>
            <td style="padding: 8px 0; font-weight: bold; font-size: 20px;">${stats.total_surveys || 0}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Overall Rating:</td>
            <td style="padding: 8px 0; font-weight: bold; font-size: 20px; color: #fbbf24;">
              ${stats.avg_overall_rating?.toFixed(1) || 'N/A'}/5
            </td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Would Recommend:</td>
            <td style="padding: 8px 0; font-weight: bold; font-size: 20px; color: #10b981;">
              ${stats.recommend_pct || 0}%
            </td>
          </tr>
        </table>
      </div>

      ${storeComparison.length > 0 ? `
      <div style="margin: 20px 0;">
        <h3 style="color: #374151;">Store Performance</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #e5e7eb;">
              <th style="padding: 12px; text-align: left;">Store</th>
              <th style="padding: 12px; text-align: center;">Rating</th>
              <th style="padding: 12px; text-align: center;">Surveys</th>
            </tr>
          </thead>
          <tbody>
            ${storeComparison.map((store, idx) => `
              <tr style="background: ${idx % 2 === 0 ? 'white' : '#f9fafb'};">
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${store.store_name}</td>
                <td style="padding: 12px; text-align: center; border-bottom: 1px solid #e5e7eb; font-weight: bold;">
                  ${store.avg_overall_rating?.toFixed(1) || 'N/A'}
                </td>
                <td style="padding: 12px; text-align: center; border-bottom: 1px solid #e5e7eb;">${store.survey_count}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ` : ''}

      <div style="text-align: center; margin: 30px 0;">
        <a href="http://localhost:3000/dashboard" 
           style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          View Dashboard
        </a>
      </div>

      <p style="color: #9ca3af; font-size: 12px; text-align: center;">
        This is an automated ${period} summary from the Secret Shopper Program.
      </p>
    </div>
  `;

  return sendEmail(
    recipientEmails.join(', '),
    `📊 ${periodText} Summary Report - ${dateText}`,
    html
  );
};

export default {
  verifyEmailConfig,
  sendNewSurveyNotification,
  sendLowScoreAlert,
  sendSummaryReport
};