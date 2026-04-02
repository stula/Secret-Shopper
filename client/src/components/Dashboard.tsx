import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { format, subMonths } from 'date-fns';
import { Filter, TrendingUp, Store, Star, ThumbsUp, Calendar, Camera, MessageSquare, ChevronDown, ChevronUp, Download, FileText } from 'lucide-react';

interface Store {
  id: string;
  name: string;
  location: string;
}

interface Category {
  id: string;
  label: string;
}

interface SurveyConfig {
  categories: Category[];
}

interface Survey {
  id: string;
  store_name: string;
  visit_date: string;
  shopper_name: string;
  [key: string]: any;
}

const API_URL = 'http://localhost:3001/api';

export default function Dashboard() {
  const [stores, setStores] = useState<Store[]>([]);
  const [config, setConfig] = useState<SurveyConfig | null>(null);
  const [selectedStores, setSelectedStores] = useState<string[]>([]);
  const [months, setMonths] = useState(6);
  const [stats, setStats] = useState<any>(null);
  const [storeComparison, setStoreComparison] = useState<any[]>([]);
  const [trends, setTrends] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSurvey, setExpandedSurvey] = useState<string | null>(null);

  useEffect(() => {
    fetchStores();
    fetchConfig();
  }, []);

  useEffect(() => {
    if (stores.length > 0 && config) {
      fetchDashboardData();
    }
  }, [selectedStores, months, stores, config]);

  const fetchStores = async () => {
    try {
      const response = await axios.get(`${API_URL}/stores`);
      setStores(response.data);
      setSelectedStores(response.data.map((s: Store) => s.id));
    } catch (error) {
      console.error('Error fetching stores:', error);
    }
  };

  const fetchConfig = async () => {
    try {
      const response = await axios.get(`${API_URL}/config`);
      setConfig(response.data);
    } catch (error) {
      console.error('Error fetching config:', error);
    }
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const storeIdsParam = selectedStores.join(',');
      
      // Fetch stats
      const statsResponse = await axios.get(`${API_URL}/dashboard/stats`, {
        params: { store_ids: storeIdsParam, months }
      });
      
      setStats(statsResponse.data.stats);
      setStoreComparison(statsResponse.data.storeComparison);
      setTrends(statsResponse.data.trends);
      setCategories(statsResponse.data.categories);

      // Fetch surveys
      const surveysResponse = await axios.get(`${API_URL}/surveys`, {
        params: { store_ids: storeIdsParam }
      });
      setSurveys(surveysResponse.data.slice(0, 10));
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      if (error.response?.status === 401) {
        // Token expired or invalid
        window.location.href = '/login';
      }
    }
    setLoading(false);
  };

  const handleStoreToggle = (storeId: string) => {
    setSelectedStores(prev => 
      prev.includes(storeId)
        ? prev.filter(id => id !== storeId)
        : [...prev, storeId]
    );
  };

  const handleSelectAll = () => {
    setSelectedStores(stores.map(s => s.id));
  };

  const handleDeselectAll = () => {
    setSelectedStores([]);
  };

  const toggleSurvey = (surveyId: string) => {
    setExpandedSurvey(prev => prev === surveyId ? null : surveyId);
  };

  const downloadSurveyPDF = async (surveyId: string) => {
    try {
      const response = await axios.get(`${API_URL}/surveys/${surveyId}/pdf`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `survey-${surveyId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading PDF:', error);
      alert('Failed to download PDF');
    }
  };

  const downloadDashboardPDF = async () => {
    try {
      const storeIdsParam = selectedStores.join(',');
      const response = await axios.get(`${API_URL}/dashboard/pdf`, {
        params: { store_ids: storeIdsParam, months },
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `dashboard-report-${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading PDF:', error);
      alert('Failed to download PDF');
    }
  };

  const renderPhotoGallery = (photos: string[]) => {
    if (!photos || photos.length === 0) return null;
    
    return (
      <div className="flex flex-wrap gap-2 mt-2">
        {photos.map((photo, idx) => (
          <a 
            key={idx}
            href={`http://localhost:3001${photo}`}
            target="_blank"
            rel="noopener noreferrer"
            className="relative group"
          >
            <img 
              src={`http://localhost:3001${photo}`}
              alt={`Photo ${idx + 1}`}
              className="w-24 h-24 object-cover rounded-lg hover:opacity-80 transition-opacity"
            />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-6 h-6 text-white drop-shadow-lg" />
            </div>
          </a>
        ))}
      </div>
    );
  };

  if (loading || !config) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const overallRating = stats?.[`avg_${config.categories[0]?.id}`] || 0;

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Filter className="w-5 h-5 mr-2 text-gray-600" />
            <h3 className="text-lg font-semibold">Filters</h3>
          </div>
          <button
            onClick={downloadDashboardPDF}
            className="flex items-center bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            <Download className="w-4 h-4 mr-2" />
            Download PDF Report
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Store className="w-4 h-4 inline mr-1" />
              Select Stores
            </label>
            <div className="flex space-x-2 mb-2">
              <button onClick={handleSelectAll} className="text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded">
                Select All
              </button>
              <button onClick={handleDeselectAll} className="text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded">
                Deselect All
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto border rounded-lg p-2">
              {stores.map((store) => (
                <label key={store.id} className="flex items-center py-1">
                  <input
                    type="checkbox"
                    checked={selectedStores.includes(store.id)}
                    onChange={() => handleStoreToggle(store.id)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm">{store.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Time Period
            </label>
            <select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value={1}>Last Month</option>
              <option value={3}>Last 3 Months</option>
              <option value={6}>Last 6 Months</option>
              <option value={12}>Last Year</option>
            </select>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Overall Rating</p>
                <p className="text-3xl font-bold text-blue-600">{overallRating.toFixed(1)}</p>
              </div>
              <Star className="w-10 h-10 text-blue-200" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Surveys</p>
                <p className="text-3xl font-bold text-green-600">{stats.total_surveys}</p>
              </div>
              <TrendingUp className="w-10 h-10 text-green-200" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Would Recommend</p>
                <p className="text-3xl font-bold text-purple-600">{stats.recommend_pct}%</p>
              </div>
              <ThumbsUp className="w-10 h-10 text-purple-200" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Stores Active</p>
                <p className="text-3xl font-bold text-orange-600">{storeComparison.length}</p>
              </div>
              <Store className="w-10 h-10 text-orange-200" />
            </div>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Store Comparison</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={storeComparison}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="store_name" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 5]} />
              <Tooltip />
              <Legend />
              {config.categories.slice(0, 3).map((cat, idx) => (
                <Bar 
                  key={cat.id}
                  dataKey={`avg_${cat.id}`} 
                  name={cat.label} 
                  fill={['#3B82F6', '#10B981', '#F59E0B'][idx]} 
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Performance by Category</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={categories}>
              <PolarGrid />
              <PolarAngleAxis dataKey="category" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis domain={[0, 5]} />
              <Radar
                name="Average Score"
                dataKey="score"
                stroke="#3B82F6"
                fill="#3B82F6"
                fillOpacity={0.3}
              />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Rating Trends</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis domain={[0, 5]} />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="avg_overall" 
                name="Overall Rating" 
                stroke="#3B82F6" 
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Survey Volume</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="survey_count" name="Surveys" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Surveys with Details */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Recent Surveys</h3>
        <div className="space-y-4">
          {surveys.map((survey) => (
            <div key={survey.id} className="border rounded-lg overflow-hidden">
              <div className="flex items-center justify-between p-4 bg-gray-50">
                <button
                  onClick={() => toggleSurvey(survey.id)}
                  className="flex-1 flex items-center space-x-4 text-left hover:bg-gray-100 transition-colors -m-4 p-4"
                >
                  <span className="font-medium">{survey.store_name}</span>
                  <span className="text-sm text-gray-500">{format(new Date(survey.visit_date), 'MMM d, yyyy')}</span>
                  <span className="text-sm text-gray-500">by {survey.shopper_name}</span>
                  <div className="flex items-center">
                    <Star className="w-4 h-4 text-yellow-400 fill-current mr-1" />
                    <span className="font-semibold">{survey[config.categories[0]?.id]}</span>
                  </div>
                </button>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => downloadSurveyPDF(survey.id)}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                    title="Download PDF"
                  >
                    <FileText className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => toggleSurvey(survey.id)}
                    className="p-2 text-gray-400 hover:text-gray-600"
                  >
                    {expandedSurvey === survey.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {expandedSurvey === survey.id && (
                <div className="p-4 bg-white">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {config.categories.map((cat) => {
                      const rating = survey[cat.id];
                      const comment = survey[`${cat.id}_comment`];
                      const photos = survey[`${cat.id}_photos`] || [];
                      
                      if (!rating && !comment && photos.length === 0) return null;
                      
                      return (
                        <div key={cat.id} className="border rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-sm">{cat.label}</span>
                            {rating && (
                              <div className="flex items-center">
                                <Star className="w-4 h-4 text-yellow-400 fill-current mr-1" />
                                <span>{rating}/5</span>
                              </div>
                            )}
                          </div>
                          {comment && (
                            <p className="text-sm text-gray-600 mb-2">
                              <MessageSquare className="w-3 h-3 inline mr-1" />
                              {comment}
                            </p>
                          )}
                          {renderPhotoGallery(photos)}
                        </div>
                      );
                    })}
                  </div>
                  
                  {survey.general_comments && (
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm font-medium text-gray-700 mb-1">General Comments:</p>
                      <p className="text-sm text-gray-600">{survey.general_comments}</p>
                    </div>
                  )}
                  
                  {survey.general_photos && survey.general_photos.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">General Photos:</p>
                      {renderPhotoGallery(survey.general_photos)}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}