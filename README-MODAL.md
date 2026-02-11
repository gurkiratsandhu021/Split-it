# Add Expense Modal - Standalone Version

This is a standalone HTML/CSS/JavaScript version of the Add Expense Modal with Firebase Authentication and localStorage integration.

## 📋 Features

- ✅ **Firebase Authentication** - Integrates with Firebase Auth
- ✅ **localStorage Persistence** - Saves expenses to browser localStorage
- ✅ **Real-time Split Calculation** - Automatically calculates split amounts
- ✅ **Group Member Management** - Loads members from groups and friends
- ✅ **Brutalist Design** - Matches your project's design system

## 🔧 Setup Instructions

### 1. Configure Firebase

Open `add-expense-modal.js` and replace the Firebase configuration with your actual credentials:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

You can find these values in your Firebase project settings.

### 2. Open the Modal

Open `add-expense-modal.html` in your browser. You can pass a `groupId` parameter:

```
add-expense-modal.html?groupId=your-group-id
```

If no `groupId` is provided, it will use the first available group from localStorage.

## 🎮 Usage

### Authentication

The modal requires Firebase authentication. You can test authentication using the browser console:

```javascript
// Sign up a new user
testSignup('user@example.com', 'password123');

// Login an existing user
testLogin('user@example.com', 'password123');

// Logout
testLogout();

// Check current user
getCurrentUser();
```

### Adding Data

Before using the modal, you need to have:

1. **A logged-in user** (via Firebase Auth)
2. **Groups in localStorage** with key `splitclone:groups`
3. **Friends in localStorage** with key `splitclone:friends` (optional)

### Example Data Structure

**Groups:**
```javascript
localStorage.setItem('splitclone:groups', JSON.stringify([
  {
    id: 'group1',
    name: 'Trip to Paris',
    members: ['user1', 'user2', 'user3'],
    createdAt: '2025-11-30T10:00:00.000Z'
  }
]));
```

**Friends:**
```javascript
localStorage.setItem('splitclone:friends', JSON.stringify([
  {
    id: 'user2',
    name: 'Alice',
    email: 'alice@example.com',
    createdAt: '2025-11-30T10:00:00.000Z'
  },
  {
    id: 'user3',
    name: 'Bob',
    email: 'bob@example.com',
    createdAt: '2025-11-30T10:00:00.000Z'
  }
]));
```

## 📊 Viewing Expenses

After adding expenses, you can view them in the browser console:

```javascript
getAllExpenses();
```

Or directly from localStorage:

```javascript
JSON.parse(localStorage.getItem('splitclone:expenses'));
```

## 🔗 Integration with Your React App

To integrate this with your existing React app:

1. The expenses are stored in localStorage with the same structure as your React app
2. You can listen for the `expenseAdded` event to update your UI:

```javascript
window.addEventListener('expenseAdded', (event) => {
  console.log('New expense added:', event.detail);
  // Refresh your expense list
});
```

## 🎨 Customization

The modal uses CSS variables from your project's design system. You can customize colors and spacing by modifying the CSS variables in `add-expense-modal.css`.

## 🐛 Troubleshooting

**Modal doesn't load:**
- Check browser console for errors
- Ensure Firebase config is correct
- Make sure you're using a modern browser that supports ES6 modules

**No members showing:**
- Ensure you have groups in localStorage
- Check that the group has members array
- Verify friends data is in localStorage

**Can't add expense:**
- Make sure you're logged in (check with `getCurrentUser()`)
- Ensure a group is selected
- Check browser console for error messages

## 📝 Notes

- All data is stored locally in the browser's localStorage
- Firebase is only used for authentication
- The modal works offline once loaded
- Data persists across browser sessions
