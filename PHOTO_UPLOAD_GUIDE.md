# Photo Upload Functionality - Complete Guide

## Overview

Your Solruf Installer Hub application uses **Firebase Cloud Storage** to handle photo uploads for project portfolios. This guide explains how the photo upload functionality works in both **localhost** and **production** environments.

## Architecture

### Components Involved

1. **Firebase Storage** (`lib/firebase.ts`)
   - Cloud storage service for file uploads
   - Automatically works across all environments
   - Storage bucket: `solruf-demo.firebasestorage.app`

2. **DashboardView Component** (`components/DashboardView.tsx`)
   - Handles the photo upload UI
   - Manages file selection and upload process
   - Displays uploaded project images

3. **Security Rules** (configured via Firebase Console)
   - Controls who can upload/read files
   - Enforces file size and type restrictions

---

## How Photo Upload Works

### 1. File Selection (Client Side)

**Location:** `components/DashboardView.tsx`, lines 157-162

```tsx
<input id="file-in" type="file" hidden onChange={e => {
  const f = e.target.files?.[0];
  if (f) setNewProject({ ...newProject, file: f, preview: URL.createObjectURL(f) });
}} />
```

**What Happens:**
- User clicks on the upload area
- Browser opens file picker dialog
- Selected file is stored in component state
- `URL.createObjectURL()` creates a temporary preview URL

### 2. File Upload (Firebase Storage)

**Location:** `components/DashboardView.tsx`, lines 59-66

```tsx
if (newProject.file) {
  const fileExt = newProject.file.name.split('.').pop();
  const fileName = `${user.uid}-${Math.random()}.${fileExt}`;
  const storageRef = ref(storage, `portfolios/${fileName}`);
  
  await uploadBytes(storageRef, newProject.file);
  imageUrl = await getDownloadURL(storageRef);
}
```

**What Happens:**
1. **Filename Generation:** Creates unique filename using `userId-randomNumber.extension`
2. **Storage Reference:** Creates reference to `portfolios/` folder in Firebase Storage
3. **Upload:** `uploadBytes()` uploads file to Firebase Storage
4. **Get URL:** `getDownloadURL()` retrieves permanent public URL
5. **Save to Firestore:** URL is saved with project metadata

### 3. Storage Path Structure

All photos are stored in Firebase Storage at:
```
portfolios/
  ├── uid1-0.12345.jpg
  ├── uid1-0.67890.png
  ├── uid2-0.34567.jpg
  └── ...
```

**Naming Convention:**
- Format: `{userId}-{randomNumber}.{extension}`
- Example: `AbC123XyZ-0.8475293.jpg`
- Ensures uniqueness and user association

---

## Configuration for Localhost vs Production

### Firebase Configuration (`lib/firebase.ts`)

The Firebase SDK configuration **works identically** in both localhost and production:

```typescript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDehfEFGmCWFd1FlX_czhI2hVsEyDISCGU",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "solruf-demo.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "solruf-demo",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "solruf-demo.firebasestorage.app",
  // ... other config
};

export const storage = getStorage(app);
```

### Key Points:

1. **Environment Variables (Optional):**
   - You can use `.env.local` to override defaults
   - If not provided, falls back to hardcoded values
   - Same Firebase project used for both environments

2. **No Localhost-Specific Code:**
   - Firebase Storage works the same in dev and prod
   - No conditional logic based on environment
   - Files uploaded in localhost go to the same Firebase Storage bucket

3. **Storage Instance:**
   - `storage` is exported from `lib/firebase.ts`
   - Shared across entire application
   - Automatically handles authentication tokens

---

## Security Rules

### Current Storage Rules (from `DEPLOYMENT.md`)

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

### What These Rules Do:

**Write/Upload Permissions:**
- ✅ Only authenticated users can upload
- ✅ File size limit: 5MB maximum
- ✅ File type: Images only (`image/*`)
- ❌ Unauthenticated users cannot upload

**Read Permissions:**
- ✅ Anyone can read/view uploaded images
- ✅ No authentication required for viewing
- ✅ Public portfolio display

### How to Update Rules:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (`solruf-demo`)
3. Navigate to **Storage** → **Rules**
4. Paste the rules from `DEPLOYMENT.md`
5. Click **Publish**

---

## Localhost Development

### How It Works in Localhost:

1. **Run Development Server:**
   ```bash
   npm run dev
   ```

2. **Access at:** `http://localhost:5173` (or your Vite port)

3. **Authentication Check:**
   - Test mode enabled for localhost (lines 29-31 in `lib/firebase.ts`)
   - Uses real Firebase Authentication
   - Uses test phone numbers for development

4. **Upload Process:**
   - Files upload to **production Firebase Storage**
   - No emulator or local storage
   - Uses the same bucket as production: `solruf-demo.firebasestorage.app`

5. **CORS Handling:**
   - Firebase automatically handles CORS
   - No special configuration needed
   - Works out of the box

### Important Notes:

⚠️ **Localhost uploads to REAL Firebase Storage**
- Files uploaded during development are stored in production bucket
- Consider creating a separate Firebase project for development if needed

⚠️ **Test Mode Only for Auth**
```typescript
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    auth.settings.appVerificationDisabledForTesting = true;
}
```
- This only disables reCAPTCHA for phone auth
- Storage functionality is identical to production

---

## Production Deployment

### How It Works in Production:

1. **Build Application:**
   ```bash
   npm run build
   ```

2. **Deploy to Hosting:**
   
   **Option A: Firebase Hosting**
   ```bash
   firebase deploy --only hosting
   ```
   
   **Option B: Vercel/Netlify**
   - Connect GitHub repository
   - Auto-deploy on push

3. **Same Configuration:**
   - Uses identical Firebase config
   - Same Storage bucket
   - Same Security Rules
   - No code changes needed

4. **Environment Variables (Optional):**
   - Set `VITE_FIREBASE_*` variables in hosting platform
   - Override default values if needed
   - Useful for multiple environments

### Production Checklist:

- [ ] **Update Storage Security Rules** (see DEPLOYMENT.md)
- [ ] **Update Firestore Security Rules** (see DEPLOYMENT.md)
- [ ] **Add production domain** to Firebase Console → Authentication → Authorized domains
- [ ] **Enable Firebase Blaze Plan** (required for Storage)
- [ ] **Set up billing alerts** to monitor usage
- [ ] **Test file uploads** in production environment
- [ ] **Verify CORS configuration** (usually automatic)

---

## File Upload Flow Diagram

```
User Action
    ↓
[Click Upload Area]
    ↓
[Browser File Picker]
    ↓
[File Selected] ──→ [Create Preview]
    ↓
[Fill Project Details]
    ↓
[Click "Publish to Solruf"]
    ↓
[Generate Unique Filename]
    ↓
[Create Storage Reference] ──→ portfolios/{userId}-{random}.{ext}
    ↓
[Upload to Firebase Storage] ──→ uploadBytes()
    ↓
[Get Download URL] ──→ getDownloadURL()
    ↓
[Save to Firestore] ──→ projects collection
    ↓
[Display in Gallery]
```

---

## Code Deep Dive

### 1. Firebase Storage Initialization

**File:** `lib/firebase.ts`

```typescript
import { getStorage } from 'firebase/storage';

// Initialize Firebase Storage
export const storage = getStorage(app);
```

**What This Does:**
- Creates a Storage instance connected to your Firebase project
- Uses the `storageBucket` from `firebaseConfig`
- Works globally across your app

### 2. Upload Implementation

**File:** `components/DashboardView.tsx`

```typescript
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const handleAddProject = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsUploading(true);

  try {
    const user = auth.currentUser;
    if (!user) return;

    let imageUrl = '';
    if (newProject.file) {
      // Step 1: Generate unique filename
      const fileExt = newProject.file.name.split('.').pop();
      const fileName = `${user.uid}-${Math.random()}.${fileExt}`;
      
      // Step 2: Create storage reference
      const storageRef = ref(storage, `portfolios/${fileName}`);

      // Step 3: Upload file
      await uploadBytes(storageRef, newProject.file);
      
      // Step 4: Get public URL
      imageUrl = await getDownloadURL(storageRef);
    }

    // Step 5: Save to Firestore with image URL
    await addDoc(collection(db, 'projects'), {
      vendorId: user.uid,
      name: newProject.name,
      capacity: newProject.capacity,
      location: newProject.location,
      imageUrl: imageUrl,
      date: new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
      createdAt: new Date().toISOString()
    });

    // Refresh and reset
    fetchProjects();
    setShowAddModal(false);
    setNewProject({ name: '', capacity: '', location: '', file: null, preview: '' });
  } catch (err) {
    console.error(err);
    alert("Error saving project: " + JSON.stringify(err));
  } finally {
    setIsUploading(false);
  }
};
```

### 3. Display Uploaded Images

**File:** `components/DashboardView.tsx`

```tsx
{projects.map((p) => (
  <div key={p.id} className="...">
    <div className="h-64 bg-slate-100 overflow-hidden relative">
      {p.imageUrl ? 
        <img src={p.imageUrl} className="w-full h-full object-cover" /> : 
        <Sun className="m-auto h-full text-slate-200" size={60} />
      }
    </div>
    {/* ... project details ... */}
  </div>
))}
```

**What This Does:**
- Fetches projects from Firestore
- Displays uploaded image using the stored URL
- Falls back to icon if no image

---

## Environment Variables

### Optional Configuration

Create `.env.local` file (already gitignored):

```env
# Firebase Environment Variables
VITE_FIREBASE_API_KEY=your-api-key-here
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_MEASUREMENT_ID=your-measurement-id
```

### When to Use:

1. **Multiple Environments:**
   - Development project
   - Staging project
   - Production project

2. **Security Preference:**
   - Hide Firebase config from source code
   - Different teams using different projects

3. **Currently:**
   - Default values in `firebase.ts` work fine
   - Environment variables are optional
   - Same project for dev and prod

---

## Common Issues & Solutions

### Issue 1: Upload Fails with Permission Denied

**Cause:** Storage Security Rules not configured

**Solution:**
1. Go to Firebase Console → Storage → Rules
2. Update rules from `DEPLOYMENT.md`
3. Ensure user is authenticated before uploading

### Issue 2: CORS Error in Localhost

**Cause:** Usually not an issue with Firebase Storage

**Solution:**
- Firebase automatically handles CORS for allowed domains
- Add `localhost` to authorized domains if needed
- Firebase Console → Authentication → Settings → Authorized domains

### Issue 3: File Size Too Large

**Cause:** Exceeds 5MB limit in security rules

**Solution:**
- Compress image before upload (client-side)
- Increase limit in Storage Rules (if needed)
- Add frontend validation for file size

### Issue 4: Wrong File Type Uploaded

**Cause:** Security rules only allow images

**Solution:**
- Add client-side validation:
```typescript
<input 
  type="file" 
  accept="image/*"  // Add this
  onChange={handleFileChange}
/>
```

### Issue 5: Upload Works in Localhost but Not Production

**Cause:** Usually authentication or domain issues

**Solution:**
1. Verify production domain is in authorized domains
2. Check Firebase billing plan (Blaze required)
3. Verify storage rules are published
4. Check browser console for specific errors

---

## Best Practices

### 1. File Validation

Add client-side validation before upload:

```typescript
const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  // Check file type
  if (!file.type.startsWith('image/')) {
    alert('Please select an image file');
    return;
  }

  // Check file size (5MB)
  if (file.size > 5 * 1024 * 1024) {
    alert('File size must be less than 5MB');
    return;
  }

  // Set file and preview
  setNewProject({ 
    ...newProject, 
    file: file, 
    preview: URL.createObjectURL(file) 
  });
};
```

### 2. Error Handling

Improve error handling for better UX:

```typescript
try {
  await uploadBytes(storageRef, newProject.file);
  imageUrl = await getDownloadURL(storageRef);
} catch (error) {
  if (error.code === 'storage/unauthorized') {
    alert('You do not have permission to upload files');
  } else if (error.code === 'storage/canceled') {
    alert('Upload was canceled');
  } else if (error.code === 'storage/unknown') {
    alert('An unknown error occurred during upload');
  }
  throw error;
}
```

### 3. Upload Progress

Add upload progress indicator:

```typescript
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

const uploadTask = uploadBytesResumable(storageRef, newProject.file);

uploadTask.on('state_changed', 
  (snapshot) => {
    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
    setUploadProgress(progress);
  },
  (error) => {
    console.error('Upload error:', error);
  },
  async () => {
    const imageUrl = await getDownloadURL(uploadTask.snapshot.ref);
    // Save to Firestore...
  }
);
```

### 4. Image Optimization

Consider compressing images before upload:

```typescript
// Use a library like browser-image-compression
import imageCompression from 'browser-image-compression';

const options = {
  maxSizeMB: 1,
  maxWidthOrHeight: 1920,
  useWebWorker: true
};

const compressedFile = await imageCompression(originalFile, options);
```

### 5. Cleanup Old Files

When deleting a project, also delete the image:

```typescript
import { deleteObject, ref } from 'firebase/storage';

const removeProject = async (project: Project) => {
  try {
    // Delete from Firestore
    await deleteDoc(doc(db, 'projects', project.id));
    
    // Delete from Storage if image exists
    if (project.imageUrl) {
      const imageRef = ref(storage, project.imageUrl);
      await deleteObject(imageRef);
    }
    
    fetchProjects();
  } catch (err) {
    console.error("Error deleting project", err);
  }
};
```

---

## Monitoring & Analytics

### Firebase Console - Storage Tab

View upload statistics:
1. Go to Firebase Console → Storage
2. Click on Files tab
3. Browse `portfolios/` folder
4. See file sizes, upload dates, download URLs

### Usage Metrics

Monitor storage usage:
1. Firebase Console → Storage → Usage
2. View:
   - Total storage used
   - Bandwidth (downloads)
   - Operations (uploads, reads)

### Cost Monitoring

Firebase Storage pricing (as of 2024):
- **Free Tier (Spark Plan):** 1GB storage, 10GB/month downloads
- **Blaze Plan (Pay-as-you-go):**
  - Storage: $0.026/GB per month
  - Downloads: $0.12/GB
  - Uploads: Free
  - Operations: Minimal cost

**Set up billing alerts:**
1. Google Cloud Console
2. Billing → Budgets & alerts
3. Create budget for Firebase project

---

## Testing Checklist

### Localhost Testing

- [ ] File upload works with authenticated user
- [ ] File preview displays correctly
- [ ] Upload progress indicator works
- [ ] Error handling for failed uploads
- [ ] File size validation (5MB limit)
- [ ] File type validation (images only)
- [ ] Uploaded image displays in gallery
- [ ] Multiple uploads work sequentially

### Production Testing

- [ ] Upload works on production domain
- [ ] CORS doesn't block requests
- [ ] Authenticated users can upload
- [ ] Unauthenticated users cannot upload
- [ ] Images load quickly
- [ ] Storage rules are enforced
- [ ] Billing is set up correctly
- [ ] Error messages are user-friendly

---

## Summary

### How Photo Upload Works in Your App:

1. **Localhost & Production use the SAME Firebase Storage**
   - No separate configuration needed
   - Files go to `solruf-demo.firebasestorage.app`
   - Same security rules apply

2. **Upload Flow:**
   - User selects file → Preview shown
   - Form submitted → File uploaded to `portfolios/` folder
   - Download URL retrieved → Saved to Firestore
   - Gallery refreshed → Image displayed

3. **Security:**
   - Only authenticated users can upload
   - 5MB size limit
   - Images only
   - Public read access

4. **No Environment-Specific Code:**
   - Firebase SDK handles everything
   - Same code works in dev and prod
   - Optional: Use env variables for different projects

### Key Files:

- `lib/firebase.ts` - Firebase initialization & storage instance
- `components/DashboardView.tsx` - Upload UI and logic
- `DEPLOYMENT.md` - Security rules configuration
- `.env.example` - Environment variable template

---

## Additional Resources

- [Firebase Storage Documentation](https://firebase.google.com/docs/storage)
- [Security Rules Guide](https://firebase.google.com/docs/storage/security)
- [Web SDK Reference](https://firebase.google.com/docs/reference/js/storage)
- [Pricing Calculator](https://firebase.google.com/pricing)

---

*Last Updated: 2026-01-11*
