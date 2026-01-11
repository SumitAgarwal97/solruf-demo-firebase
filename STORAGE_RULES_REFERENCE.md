# Firebase Storage Rules - Quick Reference

## Current Rules Configuration

These rules should be configured in the **Firebase Console → Storage → Rules** section.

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

## Rule Breakdown

### Upload Rules (write)

| Condition | Purpose | Value |
|-----------|---------|-------|
| `request.auth != null` | User must be authenticated | Required |
| `request.resource.size < 5 * 1024 * 1024` | File size limit | 5 MB max |
| `request.resource.contentType.matches('image/.*')` | Only images allowed | image/jpeg, image/png, etc. |

### Download Rules (read)

| Condition | Purpose | Value |
|-----------|---------|-------|
| `true` | Public access | Anyone can view uploaded images |

## How to Apply Rules

### Step 1: Access Firebase Console
1. Go to https://console.firebase.google.com/
2. Select project: **solruf-demo**

### Step 2: Navigate to Storage Rules
1. Click **Storage** in left sidebar
2. Click **Rules** tab at the top

### Step 3: Update Rules
1. Delete existing rules
2. Copy-paste the rules from above
3. Click **Publish**

### Step 4: Verify
- Upload should work for authenticated users
- Upload should fail for unauthenticated users
- Files larger than 5MB should be rejected
- Non-image files should be rejected
- Anyone should be able to view images via URL

## Testing Rules

### Test Upload Permissions

```javascript
// ✅ Should SUCCEED (authenticated user, valid image, <5MB)
const user = auth.currentUser; // authenticated
const file = new File(['...'], 'test.jpg', { type: 'image/jpeg' }); // 1MB
await uploadBytes(ref(storage, 'portfolios/test.jpg'), file);
```

```javascript
// ❌ Should FAIL (unauthenticated)
auth.signOut();
await uploadBytes(ref(storage, 'portfolios/test.jpg'), file);
// Error: storage/unauthorized
```

```javascript
// ❌ Should FAIL (file too large)
const largeFile = new File(['...'], 'large.jpg', { type: 'image/jpeg' }); // 6MB
await uploadBytes(ref(storage, 'portfolios/large.jpg'), largeFile);
// Error: storage/unauthorized
```

```javascript
// ❌ Should FAIL (not an image)
const pdfFile = new File(['...'], 'doc.pdf', { type: 'application/pdf' });
await uploadBytes(ref(storage, 'portfolios/doc.pdf'), pdfFile);
// Error: storage/unauthorized
```

### Test Read Permissions

```javascript
// ✅ Should SUCCEED (public read access)
const url = 'https://firebasestorage.googleapis.com/v0/b/solruf-demo.firebasestorage.app/o/portfolios%2Ftest.jpg?alt=media';
const img = new Image();
img.src = url; // Works without authentication
```

## Alternative Rule Configurations

### Private Uploads (User-Only Access)

```javascript
match /portfolios/{fileName} {
  // Users can only upload files that start with their UID
  allow write: if request.auth != null 
               && fileName.matches("^" + request.auth.uid + "-.*")
               && request.resource.size < 5 * 1024 * 1024
               && request.resource.contentType.matches('image/.*');
  
  // Users can only read their own files
  allow read: if request.auth != null 
              && fileName.matches("^" + request.auth.uid + "-.*");
}
```

### Larger File Sizes

```javascript
match /portfolios/{fileName} {
  allow write: if request.auth != null 
               && request.resource.size < 10 * 1024 * 1024  // 10MB max
               && request.resource.contentType.matches('image/.*');
  allow read: if true;
}
```

### Allow PDFs and Images

```javascript
match /portfolios/{fileName} {
  allow write: if request.auth != null 
               && request.resource.size < 5 * 1024 * 1024
               && (request.resource.contentType.matches('image/.*') 
                   || request.resource.contentType == 'application/pdf');
  allow read: if true;
}
```

### Admin-Only Uploads

```javascript
match /portfolios/{fileName} {
  // Only specific users can upload
  allow write: if request.auth != null 
               && request.auth.uid in ['admin-uid-1', 'admin-uid-2']
               && request.resource.size < 5 * 1024 * 1024
               && request.resource.contentType.matches('image/.*');
  allow read: if true;
}
```

## Common Error Messages

| Error Code | Meaning | Solution |
|------------|---------|----------|
| `storage/unauthorized` | Rules denied access | Check if user is authenticated and file meets requirements |
| `storage/object-not-found` | File doesn't exist | Verify file path and that file was uploaded |
| `storage/quota-exceeded` | Storage quota exceeded | Upgrade Firebase plan or delete old files |
| `storage/unauthenticated` | No authentication token | Ensure user is signed in |
| `storage/retry-limit-exceeded` | Too many failed attempts | Wait before retrying |

## Security Best Practices

### ✅ DO:
- Limit file sizes to prevent abuse
- Validate file types (images, PDFs, etc.)
- Require authentication for uploads
- Use user UID in filename for ownership
- Set up billing alerts
- Monitor storage usage regularly

### ❌ DON'T:
- Allow public write access (`allow write: if true;`)
- Accept unlimited file sizes
- Store sensitive data without encryption
- Use predictable filenames
- Forget to test rules before deploying

## Development vs Production

### Development Rules (Permissive)

For testing only - **NEVER use in production:**

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true;  // ⚠️ INSECURE - Testing only!
    }
  }
}
```

### Production Rules (Secure)

Always use restrictive rules in production:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /portfolios/{fileName} {
      allow write: if request.auth != null 
                   && request.resource.size < 5 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
      allow read: if true;
    }
  }
}
```

## Monitoring & Logging

### View Rule Evaluations

1. Firebase Console → Storage
2. Click on file
3. View "Access" section
4. See which rule allowed/denied access

### Enable Debug Mode

Add logging to rules (for testing):

```javascript
match /portfolios/{fileName} {
  allow write: if request.auth != null 
               && debug(request.resource.size) < 5 * 1024 * 1024
               && debug(request.resource.contentType).matches('image/.*');
  allow read: if true;
}
```

View debug output in Firebase Console → Storage → Rules → Test.

## Rule Testing Simulator

Use the Firebase Console Rules Simulator:

1. Firebase Console → Storage → Rules
2. Click **"Rules Playground"** or **"Test Rules"**
3. Configure test scenario:
   - Operation: `write` or `read`
   - Path: `portfolios/test.jpg`
   - Auth: Authenticated user
   - File: Upload test file
4. Click **Run** to see if rules allow/deny

## Resources

- [Security Rules Reference](https://firebase.google.com/docs/storage/security)
- [Storage Rules Conditions](https://firebase.google.com/docs/storage/security/rules-conditions)
- [Testing Rules](https://firebase.google.com/docs/rules/unit-tests)

---

*Apply these rules to both development and production environments*
