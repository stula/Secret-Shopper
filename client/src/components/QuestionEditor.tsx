import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Trash2, GripVertical, Save, AlertCircle } from 'lucide-react';

interface Category {
  id: string;
  label: string;
  description: string;
  required: boolean;
  enableComment: boolean;
  enablePhoto: boolean;
  ratingLabels: string[];
}

interface SurveyConfig {
  categories: Category[];
  settings: {
    allowGeneralComment: boolean;
    allowGeneralPhotos: boolean;
    maxPhotosPerCategory: number;
    maxGeneralPhotos: number;
    photoMaxSizeMB: number;
    allowedPhotoTypes: string[];
  };
  additionalQuestions: any[];
}

const API_URL = 'http://localhost:3001/api';

const defaultCategory: Category = {
  id: '',
  label: '',
  description: '',
  required: true,
  enableComment: true,
  enablePhoto: true,
  ratingLabels: ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent']
};

export default function QuestionEditor() {
  const { hasRole } = useAuth();
  const [config, setConfig] = useState<SurveyConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [editingCategory, setEditingCategory] = useState<number | null>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const response = await axios.get(`${API_URL}/config`);
      setConfig(response.data);
    } catch (error) {
      console.error('Error fetching config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!config) return;
    
    setSaving(true);
    setMessage('');
    
    try {
      await axios.post(`${API_URL}/config`, config);
      setMessage('Configuration saved! Please restart the server to apply changes.');
    } catch (error: any) {
      setMessage(error.response?.data?.error || 'Error saving configuration');
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    if (!config) return;
    
    const newCategory = {
      ...defaultCategory,
      id: `category_${Date.now()}`,
      label: 'New Category'
    };
    
    setConfig({
      ...config,
      categories: [...config.categories, newCategory]
    });
    setEditingCategory(config.categories.length);
  };

  const updateCategory = (index: number, updates: Partial<Category>) => {
    if (!config) return;
    
    const updatedCategories = [...config.categories];
    updatedCategories[index] = { ...updatedCategories[index], ...updates };
    
    setConfig({ ...config, categories: updatedCategories });
  };

  const updateRatingLabel = (catIndex: number, labelIndex: number, value: string) => {
    if (!config) return;
    
    const updatedCategories = [...config.categories];
    const updatedLabels = [...updatedCategories[catIndex].ratingLabels];
    updatedLabels[labelIndex] = value;
    updatedCategories[catIndex] = {
      ...updatedCategories[catIndex],
      ratingLabels: updatedLabels
    };
    
    setConfig({ ...config, categories: updatedCategories });
  };

  const removeCategory = (index: number) => {
    if (!config) return;
    if (!confirm('Are you sure you want to remove this category?')) return;
    
    const updatedCategories = config.categories.filter((_, i) => i !== index);
    setConfig({ ...config, categories: updatedCategories });
    setEditingCategory(null);
  };

  const moveCategory = (index: number, direction: 'up' | 'down') => {
    if (!config) return;
    
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= config.categories.length) return;
    
    const updatedCategories = [...config.categories];
    [updatedCategories[index], updatedCategories[newIndex]] = 
    [updatedCategories[newIndex], updatedCategories[index]];
    
    setConfig({ ...config, categories: updatedCategories });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!config) {
    return <div>Error loading configuration</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Question Editor</h2>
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
        <div className={`mb-4 p-4 rounded-lg ${message.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 mr-2" />
            {message}
          </div>
        </div>
      )}

      {/* Global Settings */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4">Global Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={config.settings.allowGeneralComment}
                onChange={(e) => setConfig({
                  ...config,
                  settings: { ...config.settings, allowGeneralComment: e.target.checked }
                })}
                className="mr-2"
              />
              Allow General Comments
            </label>
          </div>
          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={config.settings.allowGeneralPhotos}
                onChange={(e) => setConfig({
                  ...config,
                  settings: { ...config.settings, allowGeneralPhotos: e.target.checked }
                })}
                className="mr-2"
              />
              Allow General Photos
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Max Photos Per Category
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={config.settings.maxPhotosPerCategory}
              onChange={(e) => setConfig({
                ...config,
                settings: { ...config.settings, maxPhotosPerCategory: parseInt(e.target.value) }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="space-y-4">
        {config.categories.map((category, index) => (
          <div key={category.id} className="bg-white rounded-lg shadow-md overflow-hidden">
            {/* Category Header */}
            <div 
              className="flex items-center p-4 bg-gray-50 cursor-pointer hover:bg-gray-100"
              onClick={() => setEditingCategory(editingCategory === index ? null : index)}
            >
              <GripVertical className="w-5 h-5 text-gray-400 mr-2" />
              <span className="flex-1 font-medium">{category.label || 'Untitled Category'}</span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={(e) => { e.stopPropagation(); moveCategory(index, 'up'); }}
                  disabled={index === 0}
                  className="text-gray-400 hover:text-gray-600 disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); moveCategory(index, 'down'); }}
                  disabled={index === config.categories.length - 1}
                  className="text-gray-400 hover:text-gray-600 disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); removeCategory(index); }}
                  className="text-red-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Category Editor */}
            {editingCategory === index && (
              <div className="p-4 border-t">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category ID (no spaces)
                    </label>
                    <input
                      type="text"
                      value={category.id}
                      onChange={(e) => updateCategory(index, { id: e.target.value.replace(/\s/g, '_') })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="food_quality"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Display Label *
                    </label>
                    <input
                      type="text"
                      value={category.label}
                      onChange={(e) => updateCategory(index, { label: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="Food Quality"
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={category.description}
                    onChange={(e) => updateCategory(index, { description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder="Rate the taste and presentation of your food"
                  />
                </div>

                <div className="flex space-x-4 mb-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={category.required}
                      onChange={(e) => updateCategory(index, { required: e.target.checked })}
                      className="mr-2"
                    />
                    Required
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={category.enableComment}
                      onChange={(e) => updateCategory(index, { enableComment: e.target.checked })}
                      className="mr-2"
                    />
                    Enable Comments
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={category.enablePhoto}
                      onChange={(e) => updateCategory(index, { enablePhoto: e.target.checked })}
                      className="mr-2"
                    />
                    Enable Photos
                  </label>
                </div>

                {/* Rating Labels */}
                <div className="mb-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rating Labels (1-5 stars)
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {category.ratingLabels.map((label, labelIndex) => (
                      <div key={labelIndex}>
                        <div className="text-xs text-gray-500 mb-1">{labelIndex + 1} star</div>
                        <input
                          type="text"
                          value={label}
                          onChange={(e) => updateRatingLabel(index, labelIndex, e.target.value)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                          placeholder={`Level ${labelIndex + 1}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add Category Button */}
      <button
        onClick={addCategory}
        className="w-full mt-4 p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-blue-500 hover:text-blue-500 transition-colors flex items-center justify-center"
      >
        <Plus className="w-5 h-5 mr-2" />
        Add New Category
      </button>
    </div>
  );
}