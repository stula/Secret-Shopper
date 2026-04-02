# 📝 Customizing Your Secret Shopper Survey

## How to Adjust Questions

All survey questions are configured in a single file:

**File:** `server/config/surveyConfig.js`

### Quick Overview

```javascript
export const surveyConfig = {
  categories: [...],      // Main rating categories
  settings: {...},        // Photo limits, file types, etc.
  additionalQuestions: [...]  // Extra questions (boolean, select, etc.)
};
```

---

## 🎯 Modifying Categories

Each category has these properties:

```javascript
{
  id: 'food_quality',              // Unique identifier (no spaces)
  label: 'Food Quality',           // Display name
  description: 'Rate the taste...', // Help text shown to shoppers
  required: true,                  // Must be rated?
  enableComment: true,             // Allow text comments?
  enablePhoto: true,               // Allow photo uploads?
  ratingLabels: ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent']
}
```

### Adding a New Category

Simply add a new object to the `categories` array:

```javascript
categories: [
  // ... existing categories ...
  {
    id: 'menu_variety',
    label: 'Menu Variety',
    description: 'Was there a good selection of options?',
    required: true,
    enableComment: true,
    enablePhoto: false,
    ratingLabels: ['Very Limited', 'Limited', 'Average', 'Good Variety', 'Excellent Variety']
  }
]
```

### Removing a Category

Delete the entire category object from the array.

### Changing Rating Labels

Modify the `ratingLabels` array (must have 5 items for 1-5 stars):

```javascript
ratingLabels: ['Terrible', 'Bad', 'Okay', 'Good', 'Amazing']
```

---

## ⚙️ Adjusting Settings

```javascript
settings: {
  allowGeneralComment: true,        // Show "Additional Comments" box
  allowGeneralPhotos: true,         // Allow general photos (not tied to category)
  maxPhotosPerCategory: 3,          // Max photos per category
  maxGeneralPhotos: 5,              // Max general photos
  photoMaxSizeMB: 5,                // Max file size in MB
  allowedPhotoTypes: [              // Allowed file formats
    'image/jpeg', 
    'image/png', 
    'image/webp'
  ]
}
```

---

## ❓ Adding Extra Questions

### Boolean (Yes/No)

```javascript
{
  id: 'would_return',
  type: 'boolean',
  label: 'Would you come back again?',
  required: true
}
```

### Select (Dropdown)

```javascript
{
  id: 'meal_type',
  type: 'select',
  label: 'What meal did you have?',
  options: ['Breakfast', 'Lunch', 'Dinner', 'Snack'],
  required: false
}
```

---

## 🔄 After Making Changes

1. **Edit** `server/config/surveyConfig.js`
2. **Restart** the server:
   ```bash
   cd server
   npm run dev
   ```
   
   Or if running both:
   ```bash
   npm run dev
   ```

3. **Refresh** your browser

---

## 💡 Example Configurations

### Restaurant Focus (Food Heavy)

```javascript
categories: [
  {
    id: 'food_quality',
    label: 'Food Quality',
    description: 'Taste, temperature, presentation',
    required: true,
    enableComment: true,
    enablePhoto: true,
    ratingLabels: ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent']
  },
  {
    id: 'portion_size',
    label: 'Portion Size',
    description: 'Was the portion adequate?',
    required: true,
    enableComment: true,
    enablePhoto: true,
    ratingLabels: ['Too Small', 'Small', 'Just Right', 'Large', 'Too Large']
  },
  {
    id: 'menu_accuracy',
    label: 'Menu Accuracy',
    description: 'Did the food match the menu description?',
    required: true,
    enableComment: true,
    enablePhoto: false,
    ratingLabels: ['Very Different', 'Somewhat Different', 'Close', 'Accurate', 'Exactly as Described']
  }
  // ... more categories
]
```

### Service Focus

```javascript
categories: [
  {
    id: 'greeting',
    label: 'Initial Greeting',
    description: 'Were you welcomed promptly?',
    required: true,
    enableComment: true,
    enablePhoto: false,
    ratingLabels: ['Ignored', 'Delayed', 'Adequate', 'Prompt', 'Exceptional']
  },
  {
    id: 'order_accuracy',
    label: 'Order Accuracy',
    description: 'Was your order correct?',
    required: true,
    enableComment: true,
    enablePhoto: false,
    ratingLabels: ['All Wrong', 'Mostly Wrong', 'Some Issues', 'Mostly Correct', 'Perfect']
  },
  {
    id: 'problem_resolution',
    label: 'Problem Resolution',
    description: 'How were issues handled?',
    required: false,
    enableComment: true,
    enablePhoto: false,
    ratingLabels: ['Ignored', 'Poor', 'Adequate', 'Good', 'Excellent']
  }
]
```

### Retail/Quick Service

```javascript
categories: [
  {
    id: 'wait_time',
    label: 'Wait Time',
    description: 'How long did you wait?',
    required: true,
    enableComment: true,
    enablePhoto: false,
    ratingLabels: ['Extremely Long', 'Long', 'Acceptable', 'Short', 'Very Fast']
  },
  {
    id: 'product_availability',
    label: 'Product Availability',
    description: 'Were items in stock?',
    required: true,
    enableComment: true,
    enablePhoto: true,
    ratingLabels: ['Mostly Out', 'Many Missing', 'Some Missing', 'Mostly Available', 'Fully Stocked']
  }
]
```

---

## 🗄️ Database Note

When you add new categories, the database schema automatically updates on the next server restart. **Existing survey data will be preserved.**

If you remove a category, existing data for that category remains in the database but won't be shown in the app.

---

## 🎨 Tips for Good Questions

1. **Be Specific**: "Food Quality" is better than "Experience"
2. **Use Clear Labels**: "Very Fast" vs "Fast" is clearer than "Good" vs "Very Good"
3. **Enable Photos Strategically**: Enable for visual categories (cleanliness, food) but not for abstract ones (speed, value)
4. **Keep It Short**: 5-7 categories is ideal
5. **Test It**: Fill out a test survey yourself to see how it flows

---

## 🆘 Need Help?

If you break something:

1. Check the server console for error messages
2. Verify your JSON syntax (no trailing commas!)
3. Make sure all `id` values are unique
4. Ensure `ratingLabels` has exactly 5 items

Still stuck? The default config is always available in the git history or documentation.