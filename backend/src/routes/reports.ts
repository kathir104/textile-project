import { Router } from 'express';
import * as reportsController from '../controllers/reportsController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Sales report - available to admin, manager, accountant
router.get(
  '/sales',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'accountant'),
  reportsController.salesReport
);

// Orders report - available to admin, manager, accountant
router.get(
  '/orders',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'accountant'),
  reportsController.ordersReport
);

// Product performance report - admin only
router.get(
  '/products',
  authMiddleware,
  roleMiddleware('admin'),
  reportsController.productReport
);

// Revenue report - available to admin and accountant
router.get(
  '/revenue',
  authMiddleware,
  roleMiddleware('admin', 'accountant'),
  reportsController.revenueReport
);

// Monthly revenue report - available to admin and accountant
router.get(
  '/revenue/monthly',
  authMiddleware,
  roleMiddleware('admin', 'accountant'),
  reportsController.monthlyRevenueReport
);

// Payment report - available to admin and accountant
router.get(
  '/payments',
  authMiddleware,
  roleMiddleware('admin', 'accountant'),
  reportsController.paymentReport
);

export default router;
