# Textile E-Commerce - Full Stack Setup Guide

Complete guide for the Textile e-commerce application with Node.js + Express backend, React frontend, and Capacitor mobile support.

## Project Structure

```
textile/
├── backend/                  # Node.js + Express backend
│   ├── src/
│   │   ├── config/          # Database & env config
│   │   ├── middleware/      # Auth, error handling, validation
│   │   ├── models/          # MongoDB Mongoose schemas
│   │   ├── controllers/     # Request handlers
│   │   ├── routes/          # API endpoints
│   │   ├── schemas/         # Zod validation
│   │   ├── utils/           # JWT, password utilities
│   │   ├── types/           # TypeScript types
│   │   ├── errors/          # Custom error classes
│   │   ├── app.ts           # Express app
│   │   └── index.ts         # Server entry point
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── README.md
│
├── src/                     # React + Vite frontend
│   ├── components/          # React components
│   ├── pages/               # Page components
│   ├── hooks/
│   │   ├── use-auth.ts      # Authentication hook
│   │   └── use-offline.ts   # Offline mode hook
│   ├── utils/
│   │   ├── platform.ts      # Platform detection
│   │   ├── tokenstorage.ts  # Secure token storage
│   │   ├── apiclient.ts     # API client with interceptors
│   │   └── utils.ts         # Other utilities
│   ├── App.tsx
│   └── main.tsx
│
├── capacitor.config.ts      # Capacitor configuration
├── CAPACITOR_SETUP.md       # Mobile setup guide
├── FULLSTACK_GUIDE.md       # This file
├── vite.config.ts
├── package.json
├── tsconfig.json
└── index.html
```

## Quick Start

### 1. Backend Setup (15 minutes)

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Update .env with your values
# MONGODB_URI=mongodb://localhost:27017/textile
# JWT_SECRET=your_super_secret_key

# Start MongoDB
# macOS: brew services start mongodb-community
# Linux: sudo systemctl start mongod
# Windows: net start MongoDB
# Docker: docker run -d -p 27017:27017 mongo:latest

# Start development server
npm run dev

# Server running at http://localhost:5000
```

Test the backend:
```bash
curl http://localhost:5000/health
```

### 2. Frontend Setup (10 minutes)

```bash
cd textile

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Start development server
npm run dev

# App running at http://localhost:5173
```

### 3. Connect Frontend to Backend

The frontend automatically connects to the backend:

```typescript
// src/utils/platform.ts configures the API URL:
// - Development: http://localhost:5000
// - Mobile (Android emulator): http://10.0.2.2:5000
// - Mobile (iOS/Physical Android): your machine IP
// - Production: https://api.varshatextile.com
```

### 4. Test Authentication

```typescript
// In your React component
import { useAuth } from '@/hooks/use-auth';

function LoginExample() {
  const { login, user, isLoading, error } = useAuth();

  const handleLogin = async () => {
    const result = await login('user@example.com', 'password123');
    if (result.success) {
      console.log('Logged in:', result.data);
    }
  };

  return <>
    <button onClick={handleLogin} disabled={isLoading}>
      {isLoading ? 'Loading...' : 'Login'}
    </button>
    {error && <p>{error}</p>}
    {user && <p>Welcome {user.firstName}!</p>}
  </>;
}
```

## Backend API Reference

### Authentication Endpoints

#### Register
```bash
POST /api/auth/register

*Request body must include `email`, `password`, `firstName`.*
*Emails are trimmed and lower‑cased automatically by validation middleware.*
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123",
  "firstName": "John",
  "lastName": "Doe"
}

Response:
{
  "success": true,
  "data": {
    "user": {...},
    "access_token": "eyJhbGc...",
    "refresh_token": "eyJhbGc...",
    "expires_in": 900
  },
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

#### Login
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

#### Refresh Token
```bash
POST /api/auth/refresh
Content-Type: application/json

{
  "refresh_token": "eyJhbGc..."
}
```

#### Get Current User
```bash
GET /api/auth/me
Authorization: Bearer <access_token>
```

#### Update Profile
```bash
PUT /api/auth/profile
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "firstName": "Jane",
  "phone": "+1234567890"
}
```

### Product Endpoints

#### Get All Products
```bash
GET /api/products?page=1&limit=10&category=cotton&search=shirt
```

#### Get Product by ID
```bash
GET /api/products/:id
```

#### Get Categories
```bash
GET /api/products/categories
```

#### Create Product (Admin only)
```bash
POST /api/products
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "name": "Cotton Shirt",
  "description": "High quality cotton shirt",
  "price": 29.99,
  "category": "shirts",
  "stock": 100
}
```

#### Update Product (Admin only)
```bash
PUT /api/products/:id
Authorization: Bearer <admin_token>
```

#### Delete Product (Admin only)
```bash
DELETE /api/products/:id
Authorization: Bearer <admin_token>
```

## Frontend Features

### Authentication
- ✅ Secure token storage using Capacitor Storage
- ✅ Automatic token refresh on expiry
- ✅ Persistent login across sessions
- ✅ Role-based access control

### Offline Support
- ✅ Automatic offline detection
- ✅ Local caching with React Query
- ✅ Sync mutations when online
- ✅ UI indicators for offline status

### API Integration
- ✅ Centralized API client
- ✅ Request/response interceptors
- ✅ Error handling
- ✅ Platform-aware base URLs

## Capacitor Mobile Setup

For detailed mobile app setup, see [CAPACITOR_SETUP.md](CAPACITOR_SETUP.md)

### Quick Start

```bash
# Install Capacitor
npm install @capacitor/core @capacitor/cli
npm install @capacitor/storage @capacitor/network

# Initialize
npx cap init
# - App name: Varsha Textile
# - App Package ID: com.varshatextile.app
# - Web Asset Directory: dist

# Add Android platform
npx cap add android

# Add iOS platform (macOS only)
npx cap add ios

# Build and run
npm run build
npx cap sync
npx cap run android
```

## Deployment

### Backend Deployment

**Option 1: Heroku**
```bash
# Create Heroku app
heroku create textile-api

# Add MongoDB add-on
heroku addons:create mongolab:sandbox

# Define environment variables
heroku config:set JWT_SECRET=your_super_secret_key
heroku config:set NODE_ENV=production

# Deploy
git push heroku main
```

**Option 2: DigitalOcean/AWS/GCP**
```bash
# Build for production
npm run build

# Start with PM2
pm2 start dist/index.js --name "textile-api"
pm2 save
pm2 startup
```

### Frontend Deployment

**Web**
```bash
# Build for production
npm run build

# Deploy dist/ folder to:
# - Vercel: npm i -g vercel && vercel deploy dist
# - Netlify: netlify deploy --prod --dir=dist
# - GitHub Pages, AWS S3, CloudFlare, etc.
```

**Mobile**
```bash
# Build Android APK
npm run build
npx cap sync
npx cap open android
# Use Android Studio to build signed APK/AAB

# Build iOS IPA
npm run build
npx cap sync
npx cap open ios
# Use Xcode to build and archive
```

## Development Tools

### Monitor Backend

```bash
# Check health
curl http://localhost:5000/health

# View logs
npm run dev

# Run tests
npm test
```

### Debug Frontend

```bash
# React DevTools
# Chrome/Firefox extension: React Developer Tools

# Vite Debug
# Built-in with hot module replacement (HMR)

# Mobile Debugging
# Android: chrome://inspect -> Remote debugging
# iOS: Safari Developer Tools
```

## Environment Configuration

### Backend (.env)
```env
# Database
MONGODB_URI=mongodb://localhost:27017/textile

# JWT
JWT_SECRET=your_super_secret_key_change_in_production
JWT_REFRESH_SECRET=your_refresh_secret
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d

# Server
NODE_ENV=development
PORT=5000
API_URL=http://localhost:5000

# CORS
CORS_ORIGIN=http://localhost:5173
MOBILE_CORS_ORIGIN=capacitor://localhost
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000
```

## Testing

### Backend Tests
```bash
cd backend
npm test
npm test:watch   # Watch mode
npm test -- --coverage
```

### Frontend Tests
```bash
npm test
npm test:watch
```

## Code Quality

### Linting
```bash
# Backend
cd backend && npm run lint

# Frontend
npm run lint
```

### Formatting
```bash
# Backend
cd backend && npm run format

# Frontend
npm run format  # If configured in package.json
```

## Security Checklist

### Development
- [ ] Use strong JWT secrets
- [ ] Validate all inputs with Zod
- [ ] Hash passwords with bcrypt
- [ ] Use HTTPS in production
- [ ] Set secure CORS origins
- [ ] Store tokens securely (Capacitor Storage)
- [ ] Use environment variables for secrets

### Production
- [ ] Enable HTTPS/TLS
- [ ] Use strong, unique secrets
- [ ] Implement rate limiting
- [ ] Add request logging/monitoring
- [ ] Set up database backups
- [ ] Implement API versioning
- [ ] Use API keys for external services
- [ ] Regular security audits

## Troubleshooting

### Backend Issues

**MongoDB Connection Failed**
```bash
# Check if MongoDB is running
# macOS
brew services list

# Linux
systemctl status mongod

# Windows
net start MongoDB

# Docker
docker ps | grep mongo
```

**Port Already in Use**
```bash
# Change PORT in .env or
PORT=5001 npm run dev
```

**CORS Errors**
- Check `CORS_ORIGIN` in backend `.env`
- Ensure frontend URL matches exactly (protocol, domain, port)
- Add `capacitor://localhost` for mobile

### Frontend Issues

**API Not Responding**
```typescript
// Check API URL configuration
import { getPlatformInfo } from '@/utils/platform';
console.log(getPlatformInfo());

// Verify backend is running
curl http://localhost:5000/health
```

**Token Storage Issues**
```typescript
// Check token storage
import { getStoredTokens } from '@/utils/tokenstorage';
const tokens = await getStoredTokens();
console.log(tokens);
```

**Offline Mode Not Working**
```typescript
// Check network status
import { useNetworkStatus } from '@/hooks/use-offline';
const isOnline = useNetworkStatus();
console.log('Is online:', isOnline);
```

## Performance Optimization

### Backend
- [ ] Add database indexes (already done for users, products)
- [ ] Implement pagination for list endpoints
- [ ] Use lean() queries for read-only operations
- [ ] Add caching layer (Redis)
- [ ] Monitor query performance

### Frontend
- [ ] Code splitting with React lazy
- [ ] Image optimization
- [ ] Bundle analysis with `npm run build -- --analyze`
- [ ] React Query caching (staleTime, gcTime)
- [ ] Service Worker for offline support

## Next Steps

1. **Database Setup**: Configure MongoDB connection
2. **Test API**: Create test users and products
3. **Frontend Integration**: Connect auth flows
4. **Mobile Build**: Set up Capacitor for Android/iOS
5. **Deployment**: Deploy to production
6. **Monitoring**: Set up logging/metrics
7. **Documentation**: Generate API docs with Swagger

## Resources

- [Backend README](backend/README.md)
- [Capacitor Setup Guide](CAPACITOR_SETUP.md)
- [Express.js Documentation](https://expressjs.com)
- [React Documentation](https://react.dev)
- [Capacitor Documentation](https://capacitorjs.com)
- [MongoDB Documentation](https://docs.mongodb.com)

## Support & Contact

For issues or questions:
- Check the relevant README file
- Review error messages and logs
- Search GitHub issues
- Create a new issue with detailed information

---

**Last Updated**: February 2026
**Version**: 1.0.0
