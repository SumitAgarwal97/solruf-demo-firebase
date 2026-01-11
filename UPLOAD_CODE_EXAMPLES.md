# Photo Upload Code Examples

Collection of ready-to-use code snippets for enhancing the photo upload functionality.

## Table of Contents
1. [Basic Upload](#basic-upload)
2. [Upload with Progress](#upload-with-progress)
3. [Client-Side Validation](#client-side-validation)
4. [Image Compression](#image-compression)
5. [Multiple File Upload](#multiple-file-upload)
6. [Delete with Cleanup](#delete-with-cleanup)
7. [Error Handling](#error-handling)
8. [Custom Metadata](#custom-metadata)

---

## 1. Basic Upload

**Current implementation in `DashboardView.tsx`:**

```typescript
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../lib/firebase';

const uploadImage = async (file: File, userId: string) => {
  // Generate unique filename
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}-${Math.random()}.${fileExt}`;
  
  // Create storage reference
  const storageRef = ref(storage, `portfolios/${fileName}`);
  
  // Upload file
  await uploadBytes(storageRef, file);
  
  // Get download URL
  const downloadURL = await getDownloadURL(storageRef);
  
  return downloadURL;
};

// Usage
const imageUrl = await uploadImage(newProject.file, user.uid);
```

---

## 2. Upload with Progress

**Show upload progress to users:**

```typescript
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

interface UploadProgress {
  percent: number;
  bytesTransferred: number;
  totalBytes: number;
}

const uploadImageWithProgress = (
  file: File, 
  userId: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    const storageRef = ref(storage, `portfolios/${fileName}`);
    
    // Create upload task
    const uploadTask = uploadBytesResumable(storageRef, file);
    
    // Listen to state changes
    uploadTask.on('state_changed',
      (snapshot) => {
        // Progress callback
        const progress = {
          percent: (snapshot.bytesTransferred / snapshot.totalBytes) * 100,
          bytesTransferred: snapshot.bytesTransferred,
          totalBytes: snapshot.totalBytes
        };
        onProgress?.(progress);
      },
      (error) => {
        // Error callback
        reject(error);
      },
      async () => {
        // Complete callback
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        resolve(downloadURL);
      }
    );
  });
};

// Usage in component
const [uploadProgress, setUploadProgress] = useState(0);

const handleUpload = async () => {
  try {
    const imageUrl = await uploadImageWithProgress(
      file, 
      user.uid,
      (progress) => setUploadProgress(progress.percent)
    );
    console.log('Upload complete:', imageUrl);
  } catch (error) {
    console.error('Upload failed:', error);
  }
};

// UI Component
<div className="w-full bg-gray-200 rounded-full h-2.5">
  <div 
    className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" 
    style={{ width: `${uploadProgress}%` }}
  />
</div>
```

---

## 3. Client-Side Validation

**Validate files before upload:**

```typescript
interface ValidationResult {
  isValid: boolean;
  error?: string;
}

const validateImageFile = (file: File): ValidationResult => {
  // Check if file exists
  if (!file) {
    return { isValid: false, error: 'No file selected' };
  }
  
  // Check file type
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  if (!validTypes.includes(file.type)) {
    return { 
      isValid: false, 
      error: 'Invalid file type. Please upload JPG, PNG, WebP, or GIF' 
    };
  }
  
  // Check file size (5MB)
  const maxSize = 5 * 1024 * 1024; // 5MB in bytes
  if (file.size > maxSize) {
    return { 
      isValid: false, 
      error: `File size exceeds 5MB. Current size: ${(file.size / 1024 / 1024).toFixed(2)}MB` 
    };
  }
  
  // Check file dimensions (optional)
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      // Minimum dimensions
      if (img.width < 200 || img.height < 200) {
        resolve({ 
          isValid: false, 
          error: 'Image too small. Minimum size: 200x200 pixels' 
        });
      }
      // Maximum dimensions
      else if (img.width > 4096 || img.height > 4096) {
        resolve({ 
          isValid: false, 
          error: 'Image too large. Maximum size: 4096x4096 pixels' 
        });
      }
      else {
        resolve({ isValid: true });
      }
    };
    img.onerror = () => {
      resolve({ isValid: false, error: 'Invalid image file' });
    };
    img.src = URL.createObjectURL(file);
  });
};

// Usage
const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;
  
  const validation = await validateImageFile(file);
  
  if (!validation.isValid) {
    alert(validation.error);
    e.target.value = ''; // Reset input
    return;
  }
  
  // File is valid, proceed
  setNewProject({ 
    ...newProject, 
    file: file, 
    preview: URL.createObjectURL(file) 
  });
};

// HTML
<input 
  type="file" 
  accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
  onChange={handleFileSelect}
/>
```

---

## 4. Image Compression

**Compress images before upload to reduce storage costs:**

### Option A: Canvas API (Built-in)

```typescript
const compressImage = (file: File, maxWidth: number = 1920, quality: number = 0.8): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Calculate dimensions
      let width = img.width;
      let height = img.height;
      
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      
      // Create canvas
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      
      // Draw and compress
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Compression failed'));
          }
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
};

// Usage
const handleUploadWithCompression = async () => {
  try {
    // Compress image
    const compressedBlob = await compressImage(originalFile, 1920, 0.8);
    const compressedFile = new File([compressedBlob], originalFile.name, {
      type: 'image/jpeg'
    });
    
    console.log('Original size:', (originalFile.size / 1024).toFixed(2), 'KB');
    console.log('Compressed size:', (compressedFile.size / 1024).toFixed(2), 'KB');
    
    // Upload compressed file
    const imageUrl = await uploadImage(compressedFile, user.uid);
  } catch (error) {
    console.error('Compression/upload failed:', error);
  }
};
```

### Option B: browser-image-compression Library

```typescript
// Install: npm install browser-image-compression
import imageCompression from 'browser-image-compression';

const compressImageWithLibrary = async (file: File) => {
  const options = {
    maxSizeMB: 1,              // Max file size in MB
    maxWidthOrHeight: 1920,    // Max width or height
    useWebWorker: true,        // Use web worker for better performance
    fileType: 'image/jpeg',    // Output format
    initialQuality: 0.8        // Initial quality (0-1)
  };
  
  try {
    const compressedFile = await imageCompression(file, options);
    console.log('Compressed size:', (compressedFile.size / 1024).toFixed(2), 'KB');
    return compressedFile;
  } catch (error) {
    console.error('Compression failed:', error);
    throw error;
  }
};

// Usage
const handleUpload = async () => {
  const compressedFile = await compressImageWithLibrary(originalFile);
  const imageUrl = await uploadImage(compressedFile, user.uid);
};
```

---

## 5. Multiple File Upload

**Upload multiple images at once:**

```typescript
interface UploadResult {
  fileName: string;
  url: string;
  size: number;
}

const uploadMultipleImages = async (
  files: FileList, 
  userId: string,
  onProgress?: (index: number, progress: number) => void
): Promise<UploadResult[]> => {
  const uploadPromises = Array.from(files).map(async (file, index) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}-${Date.now()}-${index}.${fileExt}`;
    const storageRef = ref(storage, `portfolios/${fileName}`);
    
    // Upload with progress
    return new Promise<UploadResult>((resolve, reject) => {
      const uploadTask = uploadBytesResumable(storageRef, file);
      
      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          onProgress?.(index, progress);
        },
        (error) => reject(error),
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({ fileName, url, size: file.size });
        }
      );
    });
  });
  
  return Promise.all(uploadPromises);
};

// Usage in component
const [files, setFiles] = useState<File[]>([]);
const [uploadProgress, setUploadProgress] = useState<number[]>([]);

const handleMultipleUpload = async () => {
  try {
    const fileList = /* ... get FileList from input ... */;
    
    // Initialize progress tracking
    setUploadProgress(Array(fileList.length).fill(0));
    
    const results = await uploadMultipleImages(
      fileList,
      user.uid,
      (index, progress) => {
        setUploadProgress(prev => {
          const updated = [...prev];
          updated[index] = progress;
          return updated;
        });
      }
    );
    
    console.log('All uploads complete:', results);
  } catch (error) {
    console.error('Upload failed:', error);
  }
};

// HTML
<input 
  type="file" 
  multiple 
  accept="image/*"
  onChange={(e) => {
    const files = Array.from(e.target.files || []);
    setFiles(files);
  }}
/>

{/* Progress bars */}
{files.map((file, i) => (
  <div key={i}>
    <p>{file.name}</p>
    <div className="w-full bg-gray-200 h-2">
      <div 
        className="bg-blue-600 h-2" 
        style={{ width: `${uploadProgress[i]}%` }}
      />
    </div>
  </div>
))}
```

---

## 6. Delete with Cleanup

**Delete image from Storage when deleting project:**

```typescript
import { deleteObject, ref } from 'firebase/storage';

const extractFileNameFromUrl = (url: string): string | null => {
  try {
    // Firebase Storage URL format:
    // https://firebasestorage.googleapis.com/v0/b/BUCKET/o/PATH%2FFILENAME?alt=media&token=...
    const decodedUrl = decodeURIComponent(url);
    const match = decodedUrl.match(/\/o\/(.+?)\?/);
    return match ? match[1] : null;
  } catch (error) {
    console.error('Error parsing URL:', error);
    return null;
  }
};

const deleteImageFromStorage = async (imageUrl: string): Promise<void> => {
  if (!imageUrl) return;
  
  const filePath = extractFileNameFromUrl(imageUrl);
  if (!filePath) {
    console.error('Could not extract file path from URL');
    return;
  }
  
  try {
    const fileRef = ref(storage, filePath);
    await deleteObject(fileRef);
    console.log('Image deleted successfully');
  } catch (error: any) {
    if (error.code === 'storage/object-not-found') {
      console.warn('Image already deleted or not found');
    } else {
      console.error('Error deleting image:', error);
      throw error;
    }
  }
};

// Enhanced removeProject function
const removeProjectWithCleanup = async (project: Project) => {
  try {
    // Delete from Firestore
    await deleteDoc(doc(db, 'projects', project.id));
    
    // Delete image from Storage
    if (project.imageUrl) {
      await deleteImageFromStorage(project.imageUrl);
    }
    
    // Refresh projects list
    fetchProjects();
  } catch (error) {
    console.error('Error deleting project:', error);
    alert('Failed to delete project. Please try again.');
  }
};

// Alternative: Delete by reference path
const deleteByPath = async (filePath: string) => {
  const fileRef = ref(storage, filePath);
  await deleteObject(fileRef);
};

// Usage
await deleteByPath('portfolios/user123-0.12345.jpg');
```

---

## 7. Error Handling

**Comprehensive error handling for uploads:**

```typescript
import { StorageError } from 'firebase/storage';

const handleStorageError = (error: StorageError): string => {
  switch (error.code) {
    case 'storage/unauthorized':
      return 'You do not have permission to upload files. Please sign in.';
    
    case 'storage/canceled':
      return 'Upload was canceled.';
    
    case 'storage/unknown':
      return 'An unknown error occurred. Please try again.';
    
    case 'storage/object-not-found':
      return 'File not found.';
    
    case 'storage/bucket-not-found':
      return 'Storage bucket not configured.';
    
    case 'storage/project-not-found':
      return 'Firebase project not found.';
    
    case 'storage/quota-exceeded':
      return 'Storage quota exceeded. Please contact support.';
    
    case 'storage/unauthenticated':
      return 'You must be signed in to upload files.';
    
    case 'storage/invalid-checksum':
      return 'File upload corrupted. Please try again.';
    
    case 'storage/retry-limit-exceeded':
      return 'Too many upload attempts. Please wait and try again.';
    
    default:
      return `Upload error: ${error.message}`;
  }
};

// Usage in upload function
const uploadWithErrorHandling = async (file: File, userId: string) => {
  try {
    setIsUploading(true);
    setError(null);
    
    // Validate file
    const validation = await validateImageFile(file);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }
    
    // Upload file
    const imageUrl = await uploadImage(file, userId);
    
    return imageUrl;
    
  } catch (error: any) {
    const errorMessage = error.code 
      ? handleStorageError(error as StorageError)
      : error.message || 'Upload failed';
    
    setError(errorMessage);
    console.error('Upload error:', error);
    
    throw error;
  } finally {
    setIsUploading(false);
  }
};

// Component with error display
const [error, setError] = useState<string | null>(null);

{error && (
  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
    {error}
  </div>
)}
```

---

## 8. Custom Metadata

**Add metadata to uploaded files:**

```typescript
import { ref, uploadBytes, getDownloadURL, updateMetadata } from 'firebase/storage';

interface FileMetadata {
  originalName: string;
  uploadedBy: string;
  uploadedAt: string;
  projectId?: string;
  contentType: string;
}

const uploadWithMetadata = async (
  file: File, 
  userId: string, 
  projectId?: string
): Promise<string> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}-${Date.now()}.${fileExt}`;
  const storageRef = ref(storage, `portfolios/${fileName}`);
  
  // Upload file
  const snapshot = await uploadBytes(storageRef, file);
  
  // Set custom metadata
  const metadata = {
    customMetadata: {
      originalName: file.name,
      uploadedBy: userId,
      uploadedAt: new Date().toISOString(),
      projectId: projectId || '',
      description: 'Project portfolio image'
    },
    contentType: file.type,
    cacheControl: 'public,max-age=31536000' // Cache for 1 year
  };
  
  await updateMetadata(storageRef, metadata);
  
  // Get download URL
  const downloadURL = await getDownloadURL(storageRef);
  
  return downloadURL;
};

// Retrieve metadata later
import { getMetadata } from 'firebase/storage';

const getFileMetadata = async (filePath: string) => {
  const fileRef = ref(storage, filePath);
  const metadata = await getMetadata(fileRef);
  
  console.log('Original name:', metadata.customMetadata?.originalName);
  console.log('Uploaded by:', metadata.customMetadata?.uploadedBy);
  console.log('Uploaded at:', metadata.customMetadata?.uploadedAt);
  console.log('Project ID:', metadata.customMetadata?.projectId);
  console.log('Content type:', metadata.contentType);
  console.log('Size:', metadata.size, 'bytes');
  console.log('Created:', metadata.timeCreated);
  console.log('Updated:', metadata.updated);
  
  return metadata;
};
```

---

## Complete Enhanced Upload Component

**Putting it all together:**

```typescript
import React, { useState } from 'react';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage, auth, db } from '../lib/firebase';
import { addDoc, collection } from 'firebase/firestore';

interface EnhancedUploadProps {
  onSuccess: (imageUrl: string) => void;
  onError: (error: string) => void;
}

const EnhancedUpload: React.FC<EnhancedUploadProps> = ({ onSuccess, onError }) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const validateAndSetFile = async (selectedFile: File) => {
    // Validate file type
    if (!selectedFile.type.startsWith('image/')) {
      onError('Please select an image file');
      return;
    }
    
    // Validate file size (5MB)
    if (selectedFile.size > 5 * 1024 * 1024) {
      onError('File size must be less than 5MB');
      return;
    }
    
    // Create preview
    const previewUrl = URL.createObjectURL(selectedFile);
    setPreview(previewUrl);
    setFile(selectedFile);
  };
  
  const compressImage = async (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // Resize if too large
        const maxDimension = 1920;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = (height * maxDimension) / width;
            width = maxDimension;
          } else {
            width = (width * maxDimension) / height;
            height = maxDimension;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => blob ? resolve(blob) : reject(new Error('Compression failed')),
          'image/jpeg',
          0.85
        );
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };
  
  const uploadImage = async () => {
    if (!file) {
      onError('No file selected');
      return;
    }
    
    const user = auth.currentUser;
    if (!user) {
      onError('You must be signed in to upload');
      return;
    }
    
    setUploading(true);
    setProgress(0);
    
    try {
      // Compress image
      const compressedBlob = await compressImage(file);
      const compressedFile = new File([compressedBlob], file.name, {
        type: 'image/jpeg'
      });
      
      // Generate filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.uid}-${Date.now()}.${fileExt}`;
      const storageRef = ref(storage, `portfolios/${fileName}`);
      
      // Upload with progress tracking
      const uploadTask = uploadBytesResumable(storageRef, compressedFile);
      
      uploadTask.on('state_changed',
        (snapshot) => {
          const percent = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setProgress(percent);
        },
        (error) => {
          console.error('Upload error:', error);
          onError(`Upload failed: ${error.message}`);
          setUploading(false);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          onSuccess(downloadURL);
          setUploading(false);
          setProgress(100);
        }
      );
      
    } catch (error: any) {
      console.error('Upload error:', error);
      onError(error.message || 'Upload failed');
      setUploading(false);
    }
  };
  
  return (
    <div className="space-y-4">
      {/* File input */}
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) validateAndSetFile(file);
          }}
          className="hidden"
          id="file-upload"
        />
        <label htmlFor="file-upload" className="cursor-pointer">
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-64 mx-auto" />
          ) : (
            <div className="text-center">
              <p className="text-gray-500">Click to select image</p>
              <p className="text-sm text-gray-400">Max 5MB, JPG/PNG</p>
            </div>
          )}
        </label>
      </div>
      
      {/* Progress bar */}
      {uploading && (
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className="bg-blue-600 h-3 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
          <p className="text-sm text-gray-600 mt-1 text-center">
            {progress.toFixed(0)}% uploaded
          </p>
        </div>
      )}
      
      {/* Upload button */}
      <button
        onClick={uploadImage}
        disabled={!file || uploading}
        className="w-full py-3 bg-blue-600 text-white rounded-lg disabled:bg-gray-300 disabled:cursor-not-allowed"
      >
        {uploading ? 'Uploading...' : 'Upload Image'}
      </button>
    </div>
  );
};

export default EnhancedUpload;
```

---

## Environment-Specific Configuration

**Different buckets for dev/prod:**

```typescript
// lib/firebase.ts

const isDevelopment = import.meta.env.DEV || window.location.hostname === 'localhost';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: isDevelopment
    ? import.meta.env.VITE_FIREBASE_STORAGE_BUCKET_DEV
    : import.meta.env.VITE_FIREBASE_STORAGE_BUCKET_PROD,
  // ... other config
};

// .env.local
VITE_FIREBASE_STORAGE_BUCKET_DEV=solruf-demo-dev.firebasestorage.app
VITE_FIREBASE_STORAGE_BUCKET_PROD=solruf-demo.firebasestorage.app
```

---

## Testing Functions

**Unit tests for upload utilities:**

```typescript
// __tests__/upload.test.ts

describe('Image Upload', () => {
  test('validates image file type', async () => {
    const imageFile = new File([''], 'test.jpg', { type: 'image/jpeg' });
    const result = await validateImageFile(imageFile);
    expect(result.isValid).toBe(true);
  });
  
  test('rejects non-image files', async () => {
    const pdfFile = new File([''], 'test.pdf', { type: 'application/pdf' });
    const result = await validateImageFile(pdfFile);
    expect(result.isValid).toBe(false);
  });
  
  test('rejects files over 5MB', async () => {
    const largeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], 'large.jpg', {
      type: 'image/jpeg'
    });
    const result = await validateImageFile(largeFile);
    expect(result.isValid).toBe(false);
    expect(result.error).toContain('exceeds 5MB');
  });
  
  test('generates unique filename', () => {
    const userId = 'user123';
    const file = new File([''], 'test.jpg', { type: 'image/jpeg' });
    const filename1 = generateFilename(file, userId);
    const filename2 = generateFilename(file, userId);
    expect(filename1).not.toBe(filename2);
    expect(filename1).toContain(userId);
  });
});
```

---

*Use these code snippets to enhance your photo upload functionality with validation, compression, progress tracking, and better error handling.*
