import dotenv from "dotenv";

dotenv.config();

function requireEnv(name: string, defaultValue?: string) {
  const value = process.env[name] || defaultValue;

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const config = {
  node_env: process.env.NODE_ENV || "development",

  port: parseInt(process.env.PORT || "5000"),

  mongodb_uri:
    process.env.MONGODB_URI || "mongodb://localhost:27017/textile",

  api_url: process.env.API_URL || "http://localhost:5000",

  frontend_url: process.env.FRONTEND_URL || "http://localhost:5173",

  // JWT Configuration
  jwt: {
    secret:
      process.env.JWT_SECRET ||
      "your_super_secret_jwt_key_change_this",

    refresh_secret:
      process.env.JWT_REFRESH_SECRET ||
      "your_super_secret_refresh_key",

    expire: process.env.JWT_EXPIRE || "15m",

    refresh_expire: process.env.JWT_REFRESH_EXPIRE || "7d",
  },

  // CORS Configuration
  cors: {
    origin: (process.env.CORS_ORIGIN || "http://localhost:5173").split(
      ","
    ),
    mobile_origin:
      process.env.MOBILE_CORS_ORIGIN || "capacitor://localhost",
    credentials: true,
  },

  // Logging
  log_level: process.env.LOG_LEVEL || "debug",

  // Razorpay credentials
  razorpay: {
    key_id: requireEnv("RAZORPAY_KEY_ID"),
    key_secret: requireEnv("RAZORPAY_SECRET"),
  },

  // Environment checks
  is_production: process.env.NODE_ENV === "production",
  is_development: process.env.NODE_ENV === "development",
};