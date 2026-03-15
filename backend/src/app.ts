import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import 'express-async-errors';
import { config } from './config/index.js';

// Routes
import authRoutes from './routes/auth.js';
import productRoutes from './routes/product.js';
import likeRoutes from './routes/like.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/order.js';
import paymentRoutes from './routes/payment.js';
import companyRoutes from './routes/company.js';
import invoiceRoutes from './routes/invoice.js';
import analyticsRoutes from './routes/analytics.js';
import reportsRoutes from './routes/reports.js';
import notificationRoutes from './routes/notification.js';
import accountantRoutes from './routes/accountant.js';
import staffRoutes from './routes/staff.js';
import dyeingRoutes from './routes/dyeing.js';

// Middleware
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(): Express {
  const app = express();

  // Security middleware
  app.use(helmet());

  // CORS Configuration
  const corsOptions = {
    origin: [
      ...config.cors.origin,
      config.cors.mobile_origin,
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  };

  app.use(cors(corsOptions));

  // Request parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // Logging
  app.use(morgan(config.is_production ? 'combined' : 'dev'));

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/auth/staff', staffRoutes); // Staff management (admin only)
  app.use('/api/products', productRoutes);
  app.use('/api/likes', likeRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payment', paymentRoutes);
  app.use('/api/companies', companyRoutes);
  app.use('/api/invoices', invoiceRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/reports', reportsRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/accountant', accountantRoutes);
  app.use('/api/dyeing-orders', dyeingRoutes);

  // 404 handler
  app.use(notFoundHandler);

  // Error handler (must be last)
  app.use(errorHandler);

  return app;
}
