# Capacitor Setup Guide for Textile App

This guide covers setting up Capacitor for the Textile React application to build native iOS and Android apps.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Configuration](#configuration)
4. [Building for Android](#building-for-android)
5. [Building for iOS](#building-for-ios)
6. [Development Workflow](#development-workflow)
7. [API Configuration](#api-configuration)
8. [Secure Token Storage](#secure-token-storage)
9. [Offline Mode](#offline-mode)
10. [Best Practices](#best-practices)

## Prerequisites

### Required Software

- **Node.js** 18+ LTS
- **npm** 9+ or **Yarn**
- **Git**

### For Android Development

- **Android Studio** (recommended)
- **Java Development Kit (JDK)** 11 or newer
- **Android SDK** (API Level 24+)
- **Android Virtual Device (AVD)** or physical device for testing

### For iOS Development (macOS only)

- **Xcode** 14+
- **CocoaPods** (install via `sudo gem install cocoapods`)
- **iOS Deployment Target** 13.0+

## Installation

### Step 1: Install Capacitor Dependencies

```bash
cd textile

# Install Capacitor CLI and core packages
npm install @capacitor/core @capacitor/cli

# Install essential plugins
npm install @capacitor/storage @capacitor/network @capacitor/keyboard @capacitor/status-bar @capacitor/app
```

### Step 2: Initialize Capacitor

```bash
# Initialize Capacitor (interactive)
npx cap init

# When prompted:
# - App name: Varsha Textile
# - App Package ID: com.varshatextile.app
# - Web Asset Directory: dist
```

This creates `capacitor.config.ts` in the project root.

### Step 3: Build the Frontend

```bash
# Build Vite project first
npm run build

# Output is in: textile/dist
```

## Configuration

### Update capacitor.config.ts

The configuration file has been created at the project root:

```typescript
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.varshatextile.app',
  appName: 'Varsha Textile',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true, // For development only - REMOVE in production
  },
  plugins: {
    Storage: {
      group: 'com.varshatextile.app',
    },
  },
};

export default config;
```

### Environment Configuration

Create a `.env` file from `.env.example`:

```bash
cp .env.example .env
```

```env
# Development setup
VITE_API_URL=http://localhost:5000

# For Android emulator (use 10.0.2.2 instead of localhost)
# VITE_API_URL=http://10.0.2.2:5000
```

## Building for Android

### Step 1: Add Android Platform

```bash
# Add Android platform
npx cap add android

# This creates the android/ directory with a native Android project
```

### Step 2: Configure Android SDK

```bash
# Open Android project
npx cap open android

# OR manually configure environment variables:
export ANDROID_HOME=$HOME/Library/Android/Sdk  # macOS
# Windows: Set ANDROID_HOME=C:\Users\YourUsername\AppData\Local\Android\Sdk
```

### Step 3: Build APK/AAB

```bash
cd android

# Build debug APK
./gradlew assembleDebug
# Output: app/build/outputs/apk/debug/app-debug.apk

# Build release APK
./gradlew assembleRelease
# Output: app/build/outputs/apk/release/app-release.apk

# Build App Bundle (for Google Play)
./gradlew bundleRelease
# Output: app/build/outputs/bundle/release/app-release.aab
```

### Step 4: Run on Android Device/Emulator

```bash
# Build and run debug APK
npx cap run android

# OR install APK manually
adb install app/build/outputs/apk/debug/app-debug.apk
```

## Building for iOS

### Step 1: Add iOS Platform

```bash
# Add iOS platform (macOS only)
npx cap add ios

# This creates the ios/ directory with a native iOS project
```

### Step 2: Open Xcode

```bash
# Open iOS project in Xcode
npx cap open ios

# OR manually
open ios/App/App.xcworkspace
```

### Step 3: Configure Signing

In Xcode:
1. Select "App" project in left sidebar
2. Select "App" target
3. Go to "Signing & Capabilities" tab
4. Configure team and signing certificate

### Step 4: Build and Run

```bash
# Build and run on simulator
npx cap run ios

# OR use Xcode to build and run
```

## Development Workflow

### Hot Reload During Development

The typical development workflow with Capacitor:

```bash
# Terminal 1: Start Vite dev server
npm run dev

# Terminal 2: Build and watch for changes
npx cap run android --live-reload

# OR for iOS
npx cap run ios --live-reload
```

### Sync Changes After Frontend Modifications

After making changes to the React code:

```bash
# 1. Stop the running build
# (Press Ctrl+C)

# 2. Rebuild frontend
npm run build

# 3. Copy new files to native projects
npx cap sync

# 4. Run again
npx cap run android

# Or run all in one command:
npm run build && npx cap sync && npx cap run android
```

### Complete Build and Deploy Workflow

```bash
# 1. Ensure clean build
rm -rf dist

# 2. Build frontend with optimizations
npm run build

# 3. Sync all changes
npx cap sync

# 4. For Android - open in Android Studio for final build
npx cap open android
# Then use Android Studio to build signed APK/AAB

# 5. For iOS - open in Xcode  
npx cap open ios
# Then use Xcode to build and archive
```

## API Configuration

### Platform-Aware API Endpoints

The app automatically configures API URLs based on the platform:

```typescript
// In src/utils/platform.ts
export function getApiBaseUrl(): string {
  if (Platform.is('hybrid')) {
    // Mobile - use your backend server
    return 'http://10.0.2.2:5000'; // Android emulator
    // return 'http://localhost:5000';  // Physical device or iOS
  }
  
  // Web
  return 'http://localhost:5000'; // Development
  // return 'https://api.varshatextile.com'; // Production
}
```

### Update API URLs for Your Infrastructure

**Development:**
```typescript
// src/utils/platform.ts
if (Platform.is('hybrid')) {
  return 'http://10.0.2.2:5000'; // Android emulator localhost
}
return 'http://localhost:5000'; // Web dev
```

**Production:**
```typescript
if (Platform.is('hybrid')) {
  return 'https://api.varshatextile.com'; // Mobile production
}
return 'https://api.varshatextile.com'; // Web production
```

### Testing on Different Devices

**Android Emulator:**
```typescript
VITE_API_URL=http://10.0.2.2:5000
```

**Android Physical Device:**
```typescript
// Find your machine's IP address
// macOS/Linux: ipconfig getifaddr en0
// Windows: ipconfig | findstr "IPv4"
VITE_API_URL=http://192.168.x.x:5000
```

**iOS Simulator:**
```typescript
VITE_API_URL=http://localhost:5000
```

**iOS Physical Device:**
```typescript
// Use your machine's IP address
VITE_API_URL=http://192.168.x.x:5000
```

## Secure Token Storage

### Using Capacitor Storage Plugin

Tokens are stored securely using the `@capacitor/storage` plugin:

```typescript
// From src/utils/tokenstorage.ts
import { Storage } from '@capacitor/storage';

// Store tokens securely
await Storage.set({
  key: 'textile_tokens',
  value: JSON.stringify({ access_token, refresh_token, expires_in }),
});

// Retrieve tokens
const result = await Storage.get({ key: 'textile_tokens' });
const tokens = JSON.parse(result.value || '{}');
```

### Platform Storage Behavior

- **Android**: Encrypted keystore storage
- **iOS**: Encrypted keychain storage
- **Web**: LocalStorage (consider implementing encryption)

### Token Refresh Flow

```typescript
// File: src/utils/apiclient.ts
// Automatically handles token refresh on 401 response
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Attempt to refresh token
      const newToken = await refreshAccessToken();
      // Retry original request
      return apiClient(originalRequest);
    }
  }
);
```

## Offline Mode

### Network Status Detection

```typescript
// From src/hooks/use-offline.ts
import { useNetworkStatus } from '@/hooks/use-offline';

function MyComponent() {
  const isOnline = useNetworkStatus();
  
  return <>
    {!isOnline && <p>You're offline. Some features are limited.</p>}
  </>;
}
```

### Offline-Aware Queries with React Query

```typescript
import { useOfflineQuery } from '@/hooks/use-offline';

function ProductList() {
  const { data, isLoading, isOfflineWithCache } = useOfflineQuery(
    ['products'],
    () => fetchProducts()
  );
  
  return <>
    {isOfflineWithCache && <p>Showing cached data</p>}
    {/* Render products */}
  </>;
}
```

### Syncing When Coming Online

```typescript
import { useOfflineSync } from '@/hooks/use-offline';

function App() {
  // Automatically refetch when coming online
  useOfflineSync();
  
  return <></>;
}
```

## Best Practices

### 1. Security

- ✅ Never store sensitive data in plaintext
- ✅ Use Capacitor Storage for tokens (platform-encrypted)
- ✅ Always use HTTPS in production
- ✅ Implement certificate pinning for sensitive APIs
- ✅ Validate and sanitize all user inputs

```typescript
// ✅ Correct: Secure token storage
await Storage.set({
  key: 'textile_tokens',
  value: JSON.stringify(tokens),
});

// ❌ Wrong: Storing in localStorage
localStorage.setItem('token', accessToken);
```

### 2. API Configuration

- ✅ Use environment variables for API URLs
- ✅ Handle platform-specific base URLs
- ✅ Implement proper error handling
- ✅ Add request/response interceptors

```typescript
// ✅ Correct
const apiUrl = Platform.is('hybrid') 
  ? 'http://10.0.2.2:5000' 
  : 'http://localhost:5000';

// ❌ Wrong
const apiUrl = 'http://localhost:5000'; // Works on web, not mobile
```

### 3. Offline Handling

- ✅ Cache important data locally
- ✅ Display offline indicators
- ✅ Queue mutations when offline
- ✅ Sync when connection returns

```typescript
// ✅ Correct: Offline-aware query
const { data, isOnline } = useOnlineAwareQuery(
  ['products'],
  fetchProducts,
  {
    staleTime: 5 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  }
);

// ❌ Wrong: No offline support
const { data } = useQuery(['products'], fetchProducts);
```

### 4. Build & Deploy

- ✅ Always run `npm run build` before syncing
- ✅ Use `npx cap sync` after native changes
- ✅ Test on multiple devices
- ✅ Use version codes for Android releases

```bash
# ✅ Correct workflow
npm run build && npx cap sync && npx cap open android

# ❌ Wrong: Forgetting build step
npx cap open android  # Old code will be deployed
```

### 5. Performance

- ✅ Lazy load images
- ✅ Minimize bundle size
- ✅ Use code splitting
- ✅ Implement proper caching strategies

```typescript
// ✅ Correct: Proper cache duration
useOfflineQuery(
  ['products'],
  fetchProducts,
  {
    staleTime: 5 * 60 * 1000,      // 5 minutes
    gcTime: 24 * 60 * 60 * 1000,   // 24 hours
  }
);

// ❌ Wrong: No caching
useQuery(['products'], fetchProducts);
```

### 6. Testing

Run on multiple platforms and devices:

```bash
# Android Emulator
npm run build && npx cap sync && npx cap run android

# Android Physical Device
# Make sure device is connected via ADB
adb devices
npm run build && npx cap sync && npx cap run android

# iOS Simulator
npm run build && npx cap sync && npx cap run ios

# iOS Physical Device
# Configure signing in Xcode first
npm run build && npx cap sync && npx cap open ios
```

## Troubleshooting

### Common Issues

#### 1. Android API URL Not Working

**Problem:** `http://localhost:5000` fails on Android emulator

**Solution:**
```typescript
// Use 10.0.2.2 for Android emulator
const url = Platform.is('android') && Platform.is('hybrid')
  ? 'http://10.0.2.2:5000'
  : 'http://localhost:5000';
```

#### 2. CORS Errors on Mobile

**Problem:** Requests blocked by CORS

**Solution:** Ensure backend has correct CORS configuration:
```typescript
// Backend src/app.ts
corsOptions: {
  origin: [
    'http://localhost:5173',
    'http://10.0.2.2:5000',
    'capacitor://localhost',
  ],
}
```

#### 3. Token Refresh Loop

**Problem:** App stuck in infinite token refresh

**Solution:** Check token expiry and refresh logic in `src/utils/apiclient.ts`

#### 4. White Screen of Death

**Problem:** App shows blank screen

**Solution:**
```bash
npx cap run android --verbose  # See detailed logs
adb logcat                      # Check Android logs
```

## Additional Resources

- [Capacitor Documentation](https://capacitorjs.com)
- [Capacitor Plugins](https://capacitorjs.com/docs/plugins)
- [Android Development](https://developer.android.com)
- [iOS Development](https://developer.apple.com)
- [React Query Documentation](https://tanstack.com/query/latest)

## Support

For issues specific to:
- **Capacitor**: https://github.com/ionic-team/capacitor
- **React**: https://react.dev
- **Vite**: https://vitejs.dev
