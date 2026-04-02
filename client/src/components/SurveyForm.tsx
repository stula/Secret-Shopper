import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CheckCircle, Star, Calendar, User, Mail, MessageSquare, Camera, X, ChevronDown, ChevronUp } from 'lucide-react';

interface Store {
  id: string;
  name: string;
  location: string;
}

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

export default function SurveyForm() {
  const [stores, setStores] = useState<Store[]>([]);
  const [config, setConfig] = useState<SurveyConfig | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [surveyId, setSurveyId] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [uploadingPhotos, setUploadingPhotos] = useState<Set<string>>(new Set());
  
  const [formData, setFormData] = useState<Record<string, any>>({
    store_id: '',
    shopper_name: '',
    shopper_email: '',
    visit_date: new Date().toISOString().split('T')[0],
    would_recommend: false,
    visit_type: '',
    party_size: '',
    general_comments: ''
  });

  const [photos, setPhotos] = useState<Record<string, File[]>>({});
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string[]>>({});

  useEffect(() => {
    fetchStores();
    fetchConfig();
  }, []);

  const fetchStores = async () => {
    try {
      const response = await axios.get(`${API_URL}/stores`);
      setStores(response.data);
      if (response.data.length > 0) {
        setFormData(prev => ({ ...prev, store_id: response.data[0].id }));
      }
    } catch (error) {
      console.error('Error fetching stores:', error);
    }
  };

  const fetchConfig = async () => {
    try {
      const response = await axios.get(`${API_URL}/config`);
      setConfig(response.data);
      
      // Initialize form data with category fields
      const initialData: Record<string, any> = { ...formData };
      response.data.categories.forEach((cat: Category) => {
        initialData[cat.id] = 3;
        initialData[`${cat.id}_comment`] = '';
      });
      setFormData(initialData);
    } catch (error) {
      console.error('Error fetching config:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // First submit the survey data
      const response = await axios.post(`${API_URL}/surveys`, formData);
      const newSurveyId = response.data.id;
      setSurveyId(newSurveyId);

      // Then upload photos if any
      const photoUploadPromises: Promise<any>[] = [];
      
      Object.entries(photos).forEach(([category, files]) => {
        if (files.length > 0) {
          const formDataPhotos = new FormData();
          files.forEach(file => formDataPhotos.append('photos', file));
          formDataPhotos.append('category', category === 'general' ? '' : category);
          
          photoUploadPromises.push(
            axios.post(`${API_URL}/surveys/${newSurveyId}/photos`, formDataPhotos, {
              headers: { 'Content-Type': 'multipart/form-data' }
            })
          );
        }
      });

      await Promise.all(photoUploadPromises);
      setSubmitted(true);
    } catch (error) {
      console.error('Error submitting survey:', error);
      alert('Error submitting survey. Please try again.');
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = (category: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const maxPhotos = category === 'general' 
      ? config?.settings.maxGeneralPhotos 
      : config?.settings.maxPhotosPerCategory;

    const currentPhotos = photos[category] || [];
    const remainingSlots = (maxPhotos || 3) - currentPhotos.length;
    
    if (remainingSlots <= 0) {
      alert(`Maximum ${maxPhotos} photos allowed for this category`);
      return;
    }

    const newFiles = files.slice(0, remainingSlots);
    const updatedPhotos = { ...photos, [category]: [...currentPhotos, ...newFiles] };
    setPhotos(updatedPhotos);

    // Create previews
    newFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreviews(prev => ({
          ...prev,
          [category]: [...(prev[category] || []), reader.result as string]
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (category: string, index: number) => {
    setPhotos(prev => ({
      ...prev,
      [category]: prev[category].filter((_, i) => i !== index)
    }));
    setPhotoPreviews(prev => ({
      ...prev,
      [category]: prev[category].filter((_, i) => i !== index)
    }));
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  const renderPhotoUpload = (category: string, label: string) => {
    const maxPhotos = category === 'general' 
      ? config?.settings.maxGeneralPhotos 
      : config?.settings.maxPhotosPerCategory;
    const currentPhotos = photos[category] || [];
    const canAddMore = currentPhotos.length < (maxPhotos || 3);

    return (
      <div className="mt-3">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <Camera className="w-4 h-4 inline mr-1" />
          Photos ({currentPhotos.length}/{maxPhotos})
        </label>
        
        {photoPreviews[category] && photoPreviews[category].length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {photoPreviews[category].map((preview, idx) => (
              <div key={idx} className="relative">
                <img 
                  src={preview} 
                  alt={`Preview ${idx + 1}`}
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(category, idx)}
                  className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {canAddMore && (
          <label className="flex items-center justify-center w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 transition-colors">
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handlePhotoChange(category, e)}
            />
            <Camera className="w-6 h-6 text-gray-400" />
          </label>
        )}
      </div>
    );
  };

  const renderCategory = (cat: Category) => {
    const isExpanded = expandedCategories.has(cat.id);
    const rating = formData[cat.id] || 3;
    const hasComment = formData[`${cat.id}_comment`]?.length > 0;
    const hasPhotos = photos[cat.id]?.length > 0;

    return (
      <div key={cat.id} className="mb-4 border rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => toggleCategory(cat.id)}
          className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
        >
          <div className="flex items-center">
            <span className="font-medium">{cat.label}</span>
            {cat.required && <span className="text-red-500 ml-1">*</span>}
            {(hasComment || hasPhotos) && (
              <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                {hasComment && '💬'}{hasPhotos && '📷'}
              </span>
            )}
          </div>
          <div className="flex items-center">
            <div className="flex mr-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-5 h-5 ${star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                />
              ))}
            </div>
            {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </div>
        </button>

        {isExpanded && (
          <div className="p-4 bg-white">
            <p className="text-sm text-gray-600 mb-3">{cat.description}</p>
            
            {/* Rating */}
            <div className="mb-4">
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((starRating) => (
                  <button
                    key={starRating}
                    type="button"
                    onClick={() => handleChange(cat.id, starRating)}
                    className={`p-1 rounded transition-colors ${
                      rating >= starRating ? 'text-yellow-400' : 'text-gray-300'
                    }`}
                  >
                    <Star className="w-8 h-8 fill-current" />
                  </button>
                ))}
                <span className="ml-3 text-sm text-gray-600">
                  {cat.ratingLabels[rating - 1]}
                </span>
              </div>
            </div>

            {/* Comment */}
            {cat.enableComment && (
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <MessageSquare className="w-4 h-4 inline mr-1" />
                  Comments
                </label>
                <textarea
                  rows={2}
                  value={formData[`${cat.id}_comment`] || ''}
                  onChange={(e) => handleChange(`${cat.id}_comment`, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  placeholder={`Add specific feedback about ${cat.label.toLowerCase()}...`}
                />
              </div>
            )}

            {/* Photos */}
            {cat.enablePhoto && renderPhotoUpload(cat.id, cat.label)}
          </div>
        )}
      </div>
    );
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h2>
          <p className="text-gray-600 mb-6">Your secret shopper survey has been submitted successfully.</p>
          <button
            onClick={() => {
              setSubmitted(false);
              setSurveyId(null);
              setPhotos({});
              setPhotoPreviews({});
              setExpandedCategories(new Set());
              if (config) {
                const initialData: Record<string, any> = {
                  store_id: stores[0]?.id || '',
                  shopper_name: '',
                  shopper_email: '',
                  visit_date: new Date().toISOString().split('T')[0],
                  would_recommend: false,
                  visit_type: '',
                  party_size: '',
                  general_comments: ''
                };
                config.categories.forEach((cat: Category) => {
                  initialData[cat.id] = 3;
                  initialData[`${cat.id}_comment`] = '';
                });
                setFormData(initialData);
              }
            }}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Submit Another Survey
          </button>
        </div>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Secret Shopper Evaluation</h2>
        
        <form onSubmit={handleSubmit}>
          {/* Store Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Store *
            </label>
            <select
              required
              value={formData.store_id}
              onChange={(e) => handleChange('store_id', e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name} - {store.location}
                </option>
              ))}
            </select>
          </div>

          {/* Shopper Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <User className="w-4 h-4 inline mr-1" />
                Your Name *
              </label>
              <input
                type="text"
                required
                value={formData.shopper_name}
                onChange={(e) => handleChange('shopper_name', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Mail className="w-4 h-4 inline mr-1" />
                Email *
              </label>
              <input
                type="email"
                required
                value={formData.shopper_email}
                onChange={(e) => handleChange('shopper_email', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="john@example.com"
              />
            </div>
          </div>

          {/* Visit Date */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Visit Date *
            </label>
            <input
              type="date"
              required
              value={formData.visit_date}
              onChange={(e) => handleChange('visit_date', e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Additional Questions */}
          {config.additionalQuestions.map((q: any) => (
            <div key={q.id} className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {q.label}
                {q.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              {q.type === 'boolean' ? (
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData[q.id] || false}
                    onChange={(e) => handleChange(q.id, e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Yes</span>
                </label>
              ) : q.type === 'select' ? (
                <select
                  value={formData[q.id] || ''}
                  onChange={(e) => handleChange(q.id, e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select...</option>
                  {q.options.map((opt: string) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : null}
            </div>
          ))}

          <hr className="my-6" />

          <h3 className="text-lg font-semibold text-gray-900 mb-4">Rate Your Experience</h3>
          <p className="text-sm text-gray-600 mb-4">Click on each category to expand and add ratings, comments, and photos.</p>

          {/* Categories */}
          {config.categories.map(renderCategory)}

          {/* General Comments */}
          {config.settings.allowGeneralComment && (
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MessageSquare className="w-4 h-4 inline mr-1" />
                Additional Comments
              </label>
              <textarea
                rows={4}
                value={formData.general_comments}
                onChange={(e) => handleChange('general_comments', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Share any additional observations or feedback..."
              />
            </div>
          )}

          {/* General Photos */}
          {config.settings.allowGeneralPhotos && renderPhotoUpload('general', 'General')}

          <button
            type="submit"
            className="w-full mt-6 bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Submit Evaluation
          </button>
        </form>
      </div>
    </div>
  );
}