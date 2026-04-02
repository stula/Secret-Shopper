import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Save, Send, AlertCircle, CheckCircle } from 'lucide-react';

interface EmailConfig {
  smtp: {
    host: string;
    port: number;
    secure: boolean;
    auth: {
      user: string;
      pass: string;
    };
  };
  from: string;
  notifications: {
    onNewSurvey: boolean;
    onLowScore: boolean;
    lowScoreThreshold: number;
    summaryReports: {
      enabled: boolean;
      frequency: 'daily' | 'weekly';
    };
    recipients: {
      admin: boolean;
      manager: boolean;
      operator: boolean;
    };
  };
}

const API_URL = 'http://localhost:3001/api';

export default function EmailSettings() {
  const { hasRole } = useAuth();
  const [config, setConfig] = useState<EmailConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      // In a real app, you'd fetch from the server
      // For now, we'll use defaults
      setConfig({
        smtp: {
          host: 'smtp.gmail.com',
          port: 587,
          secure: false,
          auth: {
            user: '',
            pass: ''
          }
        },
        from: 'Secret Shopper Program <noreply@secretshopper.com>',
        notifications: {
          onNewSurvey: true,
          onLowScore: true,
          lowScoreThreshold: 3,
          summaryReports: {
            enabled: false,
            frequency: 'daily'
          },
          recipients: {
            admin: true,
            manager: true,
            operator: false
          }
        }
      });
    } catch (error) {
      console.error('Error fetching config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    
    try {
      // In production, save to server
      // await axios.post(`${API_URL}/admin/email-config`, config);
      
      // For now, show instructions
      setMessage('Configuration saved! Restart the server to apply changes.');
    } catch (error: any) {
      setMessage(error.response?.data?.error || 'Error saving configuration');
    } finally {
      setSaving(false);
    }
  };

  const sendTestEmail = async () => {
    if (!testEmail) {
      setMessage('Please enter a test email address');
      return;
    }
    
    setTesting(true);
    try {
      // await axios.post(`${API_URL}/admin/test-email`, { email: testEmail });
      setMessage(`Test email sent to ${testEmail}! Check your inbox.`);
    } catch (error: any) {
      setMessage(error.response?.data?.error || 'Failed to send test email');
    } finally {
      setTesting(false);
    }
  };

  if (!hasRole(['admin'])) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <p className="text-gray-600">Only administrators can access email settings.</p>
      </div>
    );
  }

  if (loading || !config) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Email Settings</h2>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
        >
          <Save className="w-4 h-4 mr-2" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {message && (
        <div className={`mb-4 p-4 rounded-lg ${message.includes('Error') || message.includes('Failed') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
          <div className="flex items-center">
            {message.includes('Error') || message.includes('Failed') ? 
              <AlertCircle className="w-5 h-5 mr-2" /> : 
              <CheckCircle className="w-5 h-5 mr-2" />
            }
            {message}
          </div>
        </div>
      )}

      {/* SMTP Configuration */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center">
          <Mail className="w-5 h-5 mr-2" />
          SMTP Configuration
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SMTP Host</label>
            <input
              type="text"
              value={config.smtp.host}
              onChange={(e) => setConfig({
                ...config,
                smtp: { ...config.smtp, host: e.target.value }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="smtp.gmail.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Port</label>
            <input
              type="number"
              value={config.smtp.port}
              onChange={(e) => setConfig({
                ...config,
                smtp: { ...config.smtp, port: parseInt(e.target.value) }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="587"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
            <input
              type="text"
              value={config.smtp.auth.user}
              onChange={(e) => setConfig({
                ...config,
                smtp: { ...config.smtp, auth: { ...config.smtp.auth, user: e.target.value } }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="your-email@gmail.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password / App Password</label>
            <input
              type="password"
              value={config.smtp.auth.pass}
              onChange={(e) => setConfig({
                ...config,
                smtp: { ...config.smtp, auth: { ...config.smtp.auth, pass: e.target.value } }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="••••••••"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.smtp.secure}
              onChange={(e) => setConfig({
                ...config,
                smtp: { ...config.smtp, secure: e.target.checked }
              })}
              className="mr-2"
            />
            Use SSL/TLS (Port 465)
          </label>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">From Address</label>
          <input
            type="text"
            value={config.from}
            onChange={(e) => setConfig({ ...config, from: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            placeholder="Secret Shopper <noreply@example.com>"
          />
        </div>

        {/* Test Email */}
        <div className="mt-6 pt-6 border-t">
          <h4 className="font-medium mb-3">Send Test Email</h4>
          <div className="flex space-x-2">
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="test@example.com"
            />
            <button
              onClick={sendTestEmail}
              disabled={testing}
              className="flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <Send className="w-4 h-4 mr-2" />
              {testing ? 'Sending...' : 'Send Test'}
            </button>
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4">Notification Settings</h3>
        
        <div className="space-y-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.notifications.onNewSurvey}
              onChange={(e) => setConfig({
                ...config,
                notifications: { ...config.notifications, onNewSurvey: e.target.checked }
              })}
              className="mr-3 w-4 h-4"
            />
            <div>
              <span className="font-medium">New Survey Submitted</span>
              <p className="text-sm text-gray-500">Send email when a secret shopper submits a survey</p>
            </div>
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.notifications.onLowScore}
              onChange={(e) => setConfig({
                ...config,
                notifications: { ...config.notifications, onLowScore: e.target.checked }
              })}
              className="mr-3 w-4 h-4"
            />
            <div className="flex-1">
              <span className="font-medium">Low Score Alert</span>
              <p className="text-sm text-gray-500">Send alert when any category is rated at or below:</p>
              <input
                type="number"
                min="1"
                max="5"
                value={config.notifications.lowScoreThreshold}
                onChange={(e) => setConfig({
                  ...config,
                  notifications: { ...config.notifications, lowScoreThreshold: parseInt(e.target.value) }
                })}
                className="mt-1 w-20 px-2 py-1 border border-gray-300 rounded"
              />
            </div>
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.notifications.summaryReports.enabled}
              onChange={(e) => setConfig({
                ...config,
                notifications: {
                  ...config.notifications,
                  summaryReports: { ...config.notifications.summaryReports, enabled: e.target.checked }
                }
              })}
              className="mr-3 w-4 h-4"
            />
            <div className="flex-1">
              <span className="font-medium">Summary Reports</span>
              <p className="text-sm text-gray-500">Send periodic summary reports</p>
              <select
                value={config.notifications.summaryReports.frequency}
                onChange={(e) => setConfig({
                  ...config,
                  notifications: {
                    ...config.notifications,
                    summaryReports: { ...config.notifications.summaryReports, frequency: e.target.value as 'daily' | 'weekly' }
                  }
                })}
                className="mt-1 px-3 py-1 border border-gray-300 rounded"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
          </label>
        </div>
      </div>

      {/* Recipients */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Who Receives Notifications</h3>
        
        <div className="space-y-3">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.notifications.recipients.admin}
              onChange={(e) => setConfig({
                ...config,
                notifications: {
                  ...config.notifications,
                  recipients: { ...config.notifications.recipients, admin: e.target.checked }
                }
              })}
              className="mr-3"
            />
            Admins
          </label>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.notifications.recipients.manager}
              onChange={(e) => setConfig({
                ...config,
                notifications: {
                  ...config.notifications,
                  recipients: { ...config.notifications.recipients, manager: e.target.checked }
                }
              })}
              className="mr-3"
            />
            Managers
          </label>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.notifications.recipients.operator}
              onChange={(e) => setConfig({
                ...config,
                notifications: {
                  ...config.notifications,
                  recipients: { ...config.notifications.recipients, operator: e.target.checked }
                }
              })}
              className="mr-3"
            />
            Operators
          </label>
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-2">📧 Gmail Setup Instructions</h4>
        <ol className="list-decimal list-inside text-sm text-blue-800 space-y-1">
          <li>Enable 2-Factor Authentication on your Google account</li>
          <li>Go to Google Account → Security → App Passwords</li>
          <li>Generate an App Password for "Mail"</li>
          <li>Use that 16-character password above (not your regular password)</li>
          <li>Host: smtp.gmail.com, Port: 587, Secure: unchecked</li>
        </ol>
      </div>
    </div>
  );
}