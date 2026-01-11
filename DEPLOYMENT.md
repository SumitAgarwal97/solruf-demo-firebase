# Firebase Security Rules & Hosting Guide

## 1. Firestore Security Rules

Go to **Firebase Console > Firestore Database > Rules** and replace with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users collection - users can only read/write their own profile
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Projects collection - users can only read/write their own projects
    match /projects/{projectId} {
      allow read: if request.auth != null && resource.data.vendorId == request.auth.uid;
      allow create: if request.auth != null && request.resource.data.vendorId == request.auth.uid;
      allow update, delete: if request.auth != null && resource.data.vendorId == request.auth.uid;
    }
  }
}
```

## 2. Storage Security Rules

Go to **Firebase Console > Storage > Rules** and replace with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /portfolios/{fileName} {
      // Only authenticated users can upload
      allow write: if request.auth != null 
                   && request.resource.size < 5 * 1024 * 1024  // Max 5MB
                   && request.resource.contentType.matches('image/.*');
      
      // Anyone can read (for public portfolio display)
      allow read: if true;
    }
  }
}
```

## 3. Deployment (Firebase Hosting)

This project is deployed using Firebase Hosting.

1. Install Firebase CLI:
   ```bash
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```bash
   firebase login
   ```

3. Initialize hosting (if not already done):
   ```bash
   firebase init hosting
   ```
   - Select your project
   - Set public directory to `dist`
   - Configure as single-page app: Yes
   - Don't overwrite index.html

4. Build and deploy:
   ```bash
   npm run build
   firebase deploy --only hosting
   ```

## 4. Production Checklist

- [ ] Remove test phone numbers from Firebase Console
- [ ] Update Firestore rules (see above)
- [ ] Update Storage rules (see above)
- [ ] Add your production domain to Firebase Console > Authentication > Settings > Authorized domains
- [ ] Set up SMS region policy to prevent abuse
- [ ] Enable billing for Firebase (required for production SMS)
- [ ] Set environment variables on hosting platform
