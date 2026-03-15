## 🚀 Quick Start - Fixed & Ready to Run

All npm dependencies have been corrected and installed successfully!

### Backend Status ✅
- **Location**: `d:\textile\backend\`
- **Dependencies**: Installed (338 packages)
- **Status**: Ready to start
- **Vulnerabilities**: 5 remaining (dev-only, non-critical)

### Frontend Status ✅
- **Location**: `d:\textile\textile\`
- **Dependencies**: Installed (495 packages)
- **Status**: Ready to start
- **Vulnerabilities**: 8 remaining (can be fixed with `npm audit fix`)

---

## 📋 Next Steps

### 1. Start MongoDB (Required for Backend)

Choose one:

**Option A: Local MongoDB**
```powershell
net start MongoDB
# For Windows with MongoDB installed
```

**Option B: Docker (Recommended)**
```powershell
docker run -d -p 27017:27017 --name textile-mongo mongo:latest
```

**Option C: MongoDB Atlas (Cloud)**
- Get connection string from: https://www.mongodb.com/cloud/atlas
- Add to `backend/.env`

### 2. Configure Backend Environment

```powershell
cd d:\textile\backend
copy .env.example .env
```

Edit `backend/.env`:
```env
MONGODB_URI=mongodb://localhost:27017/textile
JWT_SECRET=your_super_secret_key_change_this
JWT_REFRESH_SECRET=your_refresh_secret_key
NODE_ENV=development
PORT=5000
```

### 3. Start Backend

```powershell
cd d:\textile\backend
npm run dev
```

Expected output:
```
✓ MongoDB connected successfully
╔════════════════════════════════════════════════════════╗
║        🛍️  Textile Backend Server Started 🛍️        ║
║  http://localhost:5000                                 ║
```

### 4. Start Frontend (New Terminal)

```powershell
cd d:\textile\textile
npm run dev
```

Expected output:
```
  VITE v5.4.19  ready in 234 ms

  ➜  Local:   http://localhost:5173/
```

### 5. Test Everything

**Backend Health Check**:
```powershell
curl http://localhost:5000/health
```

**Response should be:**
```json
{
  "status": "OK",
  "timestamp": "2026-02-15T...",
  "uptime": 12.345
}
```

---

## 📱 Capacitor Mobile Setup (Later)

Once both are running, set up mobile:

```powershell
cd d:\textile\textile

# Build frontend first
npm run build

# Install Capacitor CLI and core
npm install @capacitor/core @capacitor/cli

# Initialize Capacitor
npx cap init
# When prompted:
# - App name: Varsha Textile
# - App Package ID: com.varshatextile.app
# - Web Asset Directory: dist

# Add Android
npx cap add android

# Add iOS (macOS only)
npx cap add ios
```

---

## 📚 Documentation

- [Backend Setup Guide](backend/README.md)
- [Full Stack Guide](FULLSTACK_GUIDE.md)
- [Capacitor Mobile Setup](CAPACITOR_SETUP.md)

---

## ✅ What's Fixed

### Backend Issues Resolved
- ✅ jsonwebtoken@^9.1.2 → 9.0.2 (version exists)
- ✅ Express vulnerabilities → Updated to 4.22.1
- ✅ Mongoose vulnerabilities → Updated to 8.23.0
- ✅ Peer dependency conflicts → Resolved
- ✅ TypeScript setup → Configured
- ✅ All 338 packages installed

### Frontend Issues Resolved
- ✅ Removed non-existent Capacitor 6.x packages
- ✅ Removed Capacitor from initial install (will add via CLI)
- ✅ Added axios for API calls
- ✅ All 495 packages installed
- ✅ Ready for development

---

## 🔧 Troubleshooting

### Port Already in Use
```powershell
# Backend using 5000
netstat -ano | findstr :5000
taskkill /PID {PID} /F

# Frontend using 5173
netstat -ano | findstr :5173
taskkill /PID {PID} /F
```

### MongoDB Not Running
```powershell
# Check status
net start MongoDB

# If using Docker
docker ps | findstr mongo
```

### Clean Re-install
```powershell
# Backend
cd backend
Remove-Item node_modules -Recurse -Force
Remove-Item package-lock.json -Force
npm cache clean --force
npm install

# Frontend
cd ../textile
Remove-Item node_modules -Recurse -Force
Remove-Item package-lock.json -Force
npm cache clean --force
npm install
```

---

## 🎯 Development Workflow

### In Terminal 1: Backend
```powershell
cd d:\textile\backend
npm run dev
```

### In Terminal 2: Frontend
```powershell
cd d:\textile\textile
npm run dev
```

### In Terminal 3: Test/Debug
```powershell
# Test backend API
curl http://localhost:5000/api/auth/register

> After you start the backend (see `npm run dev` in `backend/`), the registration endpoint will write new users into MongoDB. You can run automated API tests by switching into `backend/` and running `npm run test` (which spins up an in-memory database).

# Test frontend
# Open http://localhost:5173 in browser
```

---

## 📝 Commands Cheat Sheet

```powershell
# Backend
cd d:\textile\backend
npm run dev          # Start dev server
npm run build        # Build for production
npm run lint         # Check code quality
npm run format       # Auto-format code
npm test             # Run tests

# Frontend
cd d:\textile\textile
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview built app
npm run lint         # Check code quality
npm test             # Run tests

# Capacitor (after npm install @capacitor/cli)
npx cap sync         # Sync web to native
npx cap run android  # Run on Android
npx cap run ios      # Run on iOS
npx cap open android # Open in Android Studio
npx cap open ios     # Open in Xcode
```

---

**Ready to build! 🚀**

Start the backend and frontend, then visit http://localhost:5173
