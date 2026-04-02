import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Generate PDF report
export const generateSurveyPDF = async (surveyData, storeName, config) => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    
    // Build HTML content
    const html = buildSurveyHTML(surveyData, storeName, config);
    
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    // Generate PDF
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      }
    });

    return pdf;
  } finally {
    await browser.close();
  }
};

// Generate dashboard stats PDF
export const generateDashboardPDF = async (stats, storeComparison, trends, categories, period) => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    
    const html = buildDashboardHTML(stats, storeComparison, trends, categories, period);
    
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      landscape: true,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      }
    });

    return pdf;
  } finally {
    await browser.close();
  }
};

// Build survey report HTML
const buildSurveyHTML = (survey, storeName, config) => {
  const date = new Date(survey.visit_date).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const categoriesHtml = config.categories.map(cat => {
    const rating = survey[cat.id];
    const comment = survey[`${cat.id}_comment`];
    const hasComment = comment && comment.length > 0;
    
    return `
      <div class="category">
        <div class="category-header">
          <h3>${cat.label}</h3>
          <div class="rating">
            <span class="stars">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</span>
            <span class="score">${rating}/5</span>
          </div>
        </div>
        ${hasComment ? `<p class="comment"><strong>Comment:</strong> ${comment}</p>` : ''}
      </div>
    `;
  }).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          text-align: center;
          border-bottom: 3px solid #3B82F6;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .header h1 {
          color: #3B82F6;
          margin: 0;
          font-size: 28px;
        }
        .header .subtitle {
          color: #6b7280;
          margin-top: 5px;
        }
        .info-box {
          background: #f3f4f6;
          padding: 20px;
          border-radius: 8px;
          margin-bottom: 30px;
        }
        .info-box table {
          width: 100%;
        }
        .info-box td {
          padding: 8px 0;
        }
        .info-box td:first-child {
          color: #6b7280;
          width: 150px;
        }
        .category {
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 15px;
          page-break-inside: avoid;
        }
        .category-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
        }
        .category-header h3 {
          margin: 0;
          color: #1f2937;
        }
        .rating {
          display: flex;
          align-items: center;
        }
        .stars {
          color: #fbbf24;
          font-size: 20px;
          margin-right: 10px;
        }
        .score {
          font-weight: bold;
          color: #3B82F6;
          font-size: 18px;
        }
        .comment {
          background: #fef3c7;
          padding: 10px;
          border-radius: 6px;
          margin: 10px 0 0 0;
          font-style: italic;
        }
        .overall {
          background: #dbeafe;
          border: 2px solid #3B82F6;
          padding: 20px;
          border-radius: 8px;
          text-align: center;
          margin: 30px 0;
        }
        .overall h2 {
          margin: 0 0 10px 0;
          color: #1e40af;
        }
        .overall .big-rating {
          font-size: 48px;
          font-weight: bold;
          color: #3B82F6;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          text-align: center;
          color: #9ca3af;
          font-size: 12px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🕵️ Secret Shopper Report</h1>
        <div class="subtitle">${storeName}</div>
      </div>

      <div class="info-box">
        <table>
          <tr>
            <td>Store:</td>
            <td><strong>${storeName}</strong></td>
          </tr>
          <tr>
            <td>Visit Date:</td>
            <td>${date}</td>
          </tr>
          <tr>
            <td>Shopper:</td>
            <td>${survey.shopper_name}</td>
          </tr>
          <tr>
            <td>Email:</td>
            <td>${survey.shopper_email}</td>
          </tr>
        </table>
      </div>

      <div class="overall">
        <h2>Overall Rating</h2>
        <div class="big-rating">${survey[config.categories[0]?.id] || 'N/A'}/5</div>
        <div style="font-size: 24px; color: #fbbf24; margin-top: 10px;">
          ${'★'.repeat(survey[config.categories[0]?.id] || 0)}${'☆'.repeat(5 - (survey[config.categories[0]?.id] || 0))}
        </div>
      </div>

      <h2 style="color: #1f2937; margin-top: 30px;">Detailed Ratings</h2>
      ${categoriesHtml}

      ${survey.general_comments ? `
      <div style="margin-top: 30px; padding: 20px; background: #f3f4f6; border-radius: 8px;">
        <h3>Additional Comments</h3>
        <p>${survey.general_comments}</p>
      </div>
      ` : ''}

      <div class="footer">
        <p>Generated by Secret Shopper Program</p>
        <p>${new Date().toLocaleString()}</p>
      </div>
    </body>
    </html>
  `;
};

// Build dashboard HTML for PDF
const buildDashboardHTML = (stats, storeComparison, trends, categories, period) => {
  const dateRange = period === 'monthly' ? 'Last 30 Days' : 'Custom Period';
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          padding: 20px;
        }
        .header {
          text-align: center;
          border-bottom: 3px solid #3B82F6;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .header h1 {
          color: #3B82F6;
          margin: 0;
          font-size: 32px;
        }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          margin-bottom: 30px;
        }
        .stat-card {
          background: #f3f4f6;
          padding: 20px;
          border-radius: 8px;
          text-align: center;
        }
        .stat-card h3 {
          margin: 0 0 10px 0;
          color: #6b7280;
          font-size: 14px;
        }
        .stat-card .value {
          font-size: 36px;
          font-weight: bold;
          color: #3B82F6;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }
        th, td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }
        th {
          background: #3B82F6;
          color: white;
        }
        tr:nth-child(even) {
          background: #f9fafb;
        }
        .category-table {
          margin-top: 30px;
        }
        .footer {
          margin-top: 40px;
          text-align: center;
          color: #9ca3af;
          font-size: 12px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>📊 Secret Shopper Dashboard Report</h1>
        <p>${dateRange} | Generated ${new Date().toLocaleDateString()}</p>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <h3>Overall Rating</h3>
          <div class="value">${stats.avg_overall_rating?.toFixed(1) || 'N/A'}</div>
        </div>
        <div class="stat-card">
          <h3>Total Surveys</h3>
          <div class="value">${stats.total_surveys || 0}</div>
        </div>
        <div class="stat-card">
          <h3>Would Recommend</h3>
          <div class="value">${stats.recommend_pct || 0}%</div>
        </div>
        <div class="stat-card">
          <h3>Active Stores</h3>
          <div class="value">${storeComparison.length}</div>
        </div>
      </div>

      <h2>Store Performance Comparison</h2>
      <table>
        <thead>
          <tr>
            <th>Store</th>
            <th>Overall</th>
            <th>Food Quality</th>
            <th>Service</th>
            <th>Staff</th>
            <th>Cleanliness</th>
            <th>Surveys</th>
          </tr>
        </thead>
        <tbody>
          ${storeComparison.map(store => `
            <tr>
              <td><strong>${store.store_name}</strong></td>
              <td>${store.avg_overall_rating?.toFixed(1) || 'N/A'}</td>
              <td>${store.avg_food_quality?.toFixed(1) || 'N/A'}</td>
              <td>${store.avg_service_speed?.toFixed(1) || 'N/A'}</td>
              <td>${store.avg_staff_friendliness?.toFixed(1) || 'N/A'}</td>
              <td>${store.avg_cleanliness?.toFixed(1) || 'N/A'}</td>
              <td>${store.survey_count}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="category-table">
        <h2>Category Averages</h2>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Average Score</th>
              <th>Performance</th>
            </tr>
          </thead>
          <tbody>
            ${categories.map(cat => `
              <tr>
                <td>${cat.category}</td>
                <td>${cat.score?.toFixed(1) || 'N/A'}/5</td>
                <td>
                  ${cat.score >= 4 ? '⭐ Excellent' : cat.score >= 3 ? '👍 Good' : '⚠️ Needs Improvement'}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="footer">
        <p>Secret Shopper Program - Confidential Report</p>
        <p>Generated on ${new Date().toLocaleString()}</p>
      </div>
    </body>
    </html>
  `;
};

export default {
  generateSurveyPDF,
  generateDashboardPDF
};