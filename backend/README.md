# Textile E-Commerce Backend

Production-ready Node.js + Express + MongoDB backend for the Textile e-commerce application.

## Features

✅ **RESTful API** - Clean, well-organized endpoints
✅ **JWT Authentication** - Secure access & refresh tokens
✅ **Role-Based Access Control** - User, Admin, Accountant, Manager roles
✅ **Request Validation** - Zod schema validation
✅ **Error Handling** - Centralized error management
✅ **CORS Support** - Web & mobile (Capacitor) support
✅ **MongoDB** - Mongoose ODM with proper indexing
✅ **Security** - Helmet, password hashing, token management
✅ **Logging** - Morgan HTTP logger
✅ **TypeScript** - Full type safety

## Prerequisites

- Node.js 18+ (LTS)
- MongoDB 5.0+
- npm or yarn

## Installation

```bash
# Clone or navigate to the backend directory
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Update .env with your configuration
```

## Environment Variables

See `.env.example` for all available options:

```env
MONGODB_URI=mongodb://localhost:27017/textile
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_REFRESH_SECRET=your_super_secret_refresh_key
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173
MOBILE_CORS_ORIGIN=capacitor://localhost
```

## Development

```bash
# Start development server with hot reload
npm run dev

# The API will be available at http://localhost:5000
```

## Building for Production

```bash
# Build TypeScript to JavaScript
npm run build

# Start production server
npm start
```

## Project Structure

```
src/
├── config/              # Configuration files
│   ├── index.ts         # Environment & app config
│   └── database.ts      # MongoDB connection
├── middleware/          # Express middleware
│   ├── auth.ts          # JWT authentication
│   ├── errorHandler.ts  # Error handling
│   └── validation.ts    # Request validation
├── models/              # Mongoose schemas
│   ├── User.ts          # User model
│   └── Product.ts       # Product model
├── controllers/         # Request handlers
│   ├── authController.ts
│   └── productController.ts
├── routes/              # API routes
│   ├── auth.ts
│   └── product.ts
├── schemas/             # Zod validation schemas
│   ├── auth.ts
│   └── product.ts
├── utils/               # Utility functions
│   ├── jwt.ts           # JWT token generation/verification
│   └── password.ts      # Password hashing/comparison
├── types/               # TypeScript types
├── errors/              # Custom error classes
├── app.ts               # Express app setup
└── index.ts             # Server entry point
```

## API Endpoints

### Authentication (`/api/auth`)

- `POST /register` - Register new user
- `POST /login` - Login user
- `POST /refresh` - Refresh access token (public)
- `GET /me` - Get current user (protected)
- `PUT /profile` - Update profile (protected)
- `POST /logout` - Logout (protected)

### Products (`/api/products`)

- `GET /` - List all products (with pagination, filters, search)
- `GET /categories` - Get all categories
- `GET /:id` - Get product by ID
- `POST /` - Create product (admin only)
- `PUT /:id` - Update product (admin only)
- `DELETE /:id` - Delete product (admin only)

## Authentication Flow

### Login/Register

1. User registers or logs in
2. Server returns `access_token` (15m expiry) and `refresh_token` (7d expiry)
3. Client stores tokens securely

### Making Authenticated Requests

Include the access token in the `Authorization` header:

```
Authorization: Bearer <access_token>
```

### Token Refresh

When access token expires:

1. Send refresh token to `/api/auth/refresh`

> **Note:** registration and login routes persist users to MongoDB. Make sure your `MONGODB_URI` is pointing to a running database.  Emails are normalized (trimmed and converted to lowercase) on both client and server to avoid mismatches.
2. Receive new access token
3. Continue making requests

### Mobile (Capacitor) Token Storage

```typescript
// Secure token storage using Capacitor Storage
import { Storage } from '@capacitor/storage';

const tokens = {
  access_token,
  refresh_token,
  expires_in,
};

// Store securely
await Storage.set({
  key: 'textile_tokens',
  value: JSON.stringify(tokens),
});

// Retrieve
const result = await Storage.get({ key: 'textile_tokens' });
const stored_tokens = JSON.parse(result.value || '{}');
```

## API Request Examples

### Register

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

### Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

### Get Products (with filters)

```bash
curl "http://localhost:5000/api/products?page=1&limit=10&category=cotton&search=shirts"
```

### Create Product (Admin)

```bash
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Cotton Shirt",
    "description": "High quality cotton shirt",
    "price": 29.99,
    "category": "cotton",
    "stock": 100
  }'
```

## Error Response Format

All errors follow a consistent format:

```json
{
  "success": false,
  "error": "Error message",
  "details": {},
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

## Security Best Practices

1. **Environment Variables** - Never commit `.env` file
2. **JWT Secrets** - Use strong, random secrets in production
3. **HTTPS** - Always use HTTPS in production
4. **Password Hashing** - Passwords are bcrypt hashed (10 rounds)
5. **Token Expiry** - Short-lived access tokens, longer-lived refresh tokens
6. **CORS** - Configured for frontend and mobile URLs
7. **Helmet** - Security headers configured
8. **Input Validation** - All inputs validated with Zod

## Database

### Users Collection

```javascript
{
  _id: ObjectId,
  email: string,      // unique
  password: string,   // bcrypt hashed
  firstName: string,
  lastName: string,
  phone?: string,
  address?: string,
  city?: string,
  state?: string,
  postalCode?: string,
  country?: string,
  avatar?: string,
  role: 'user'|'admin'|'accountant'|'manager',
  isActive: boolean,
  lastLogin?: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Products Collection

```javascript
{
  _id: ObjectId,
  name: string,       // indexed for search
  description: string,
  price: number,
  category: string,   // indexed
  image?: string,
  stock: number,
  sku?: string,       // unique
  rating: number,
  reviews: number,
  createdAt: Date,
  updatedAt: Date
}
```

## Testing

```bash
# Run tests
npm test

# Watch mode
npm test:watch

# Coverage
npm test -- --coverage
```

## Linting

```bash
# Run ESLint
npm run lint

# Format code
npm run format
```

## Deployment

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use strong, unique JWT secrets
- [ ] Configure production MongoDB URI
- [ ] Enable HTTPS
- [ ] Set up proper CORS for production domain
- [ ] Configure logging service
- [ ] Set up monitoring/alerting
- [ ] Use process manager (PM2, systemd)
- [ ] Set up database backups
- [ ] Configure rate limiting
- [ ] Set up API documentation (Swagger)

### Example PM2 Configuration

```javascript
module.exports = {
  apps: [
    {
      name: 'textile-api',
      script: './dist/index.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
```

## Troubleshooting

### MongoDB Connection Failed

```bash
# Check MongoDB is running
# macOS with Homebrew
brew services start mongodb-community

# Linux with systemd
sudo systemctl start mongod

# Windows
net start MongoDB
```

### Port Already in Use

```bash
# Change PORT in .env or:
PORT=5001 npm run dev
```

### CORS Errors

- Check `CORS_ORIGIN` and `MOBILE_CORS_ORIGIN` in `.env`
- Ensure frontend URL matches exactly (protocol, domain, port)

## Support

For issues or questions, refer to:
- Express: https://expressjs.com
- Mongoose: https://mongoosejs.com
- JWT: https://jwt.io
- Zod: https://zod.dev

## License

MIT
