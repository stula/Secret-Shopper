// Configurable Survey Questions
// Modify this file to adjust questions, categories, and rating labels

export const surveyConfig = {
  // Main survey categories - add/remove/modify as needed
  categories: [
    {
      id: 'overall_rating',
      label: 'Overall Experience',
      description: 'How was your overall dining experience?',
      required: true,
      enableComment: true,
      enablePhoto: true,
      ratingLabels: ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent']
    },
    {
      id: 'food_quality',
      label: 'Food Quality',
      description: 'Rate the taste, temperature, and presentation of your food',
      required: true,
      enableComment: true,
      enablePhoto: true,
      ratingLabels: ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent']
    },
    {
      id: 'service_speed',
      label: 'Service Speed',
      description: 'How quickly did you receive your order?',
      required: true,
      enableComment: true,
      enablePhoto: false,
      ratingLabels: ['Very Slow', 'Slow', 'Average', 'Fast', 'Very Fast']
    },
    {
      id: 'staff_friendliness',
      label: 'Staff Friendliness',
      description: 'How friendly and attentive was the staff?',
      required: true,
      enableComment: true,
      enablePhoto: true,
      ratingLabels: ['Unfriendly', 'Neutral', 'Friendly', 'Very Friendly', 'Exceptional']
    },
    {
      id: 'cleanliness',
      label: 'Cleanliness',
      description: 'Rate the cleanliness of the dining area, restrooms, and kitchen visibility',
      required: true,
      enableComment: true,
      enablePhoto: true,
      ratingLabels: ['Dirty', 'Needs Improvement', 'Clean', 'Very Clean', 'Spotless']
    },
    {
      id: 'value_for_money',
      label: 'Value for Money',
      description: 'Was the meal worth the price paid?',
      required: true,
      enableComment: true,
      enablePhoto: false,
      ratingLabels: ['Poor Value', 'Fair Value', 'Good Value', 'Great Value', 'Excellent Value']
    },
    {
      id: 'atmosphere',
      label: 'Atmosphere',
      description: 'Rate the ambiance, lighting, music, and overall vibe',
      required: true,
      enableComment: true,
      enablePhoto: true,
      ratingLabels: ['Unpleasant', 'Neutral', 'Pleasant', 'Very Pleasant', 'Exceptional']
    }
  ],

  // General survey settings
  settings: {
    allowGeneralComment: true,
    allowGeneralPhotos: true,
    maxPhotosPerCategory: 3,
    maxGeneralPhotos: 5,
    photoMaxSizeMB: 5,
    allowedPhotoTypes: ['image/jpeg', 'image/png', 'image/webp']
  },

  // Additional questions (optional)
  additionalQuestions: [
    {
      id: 'would_recommend',
      type: 'boolean',
      label: 'Would you recommend this restaurant to friends and family?',
      required: true
    },
    {
      id: 'visit_type',
      type: 'select',
      label: 'What type of visit was this?',
      options: ['Dine-in', 'Takeout', 'Delivery', 'Bigger Rewards App', 'Online Order', 'Phone Order'],
      required: true
    },
    {
      id: 'party_size',
      type: 'select',
      label: 'How many people were in your party?',
      options: ['1', '2', '3-4', '5-6', '7+'],
      required: true
    }
  ]
};

export default surveyConfig;