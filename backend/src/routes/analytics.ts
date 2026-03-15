import { Router } from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Sales overview (month-by-month) - available to admin, manager, accountant
router.get(
  '/sales',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'accountant'),
  analyticsController.getMonthlySales
);

// Sales by product category - available to admin, manager, accountant
router.get(
  '/category-sales',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'accountant'),
  analyticsController.getCategorySales
);

// Order status counts - available to admin, manager, accountant
router.get(
  '/order-status',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'accountant'),
  analyticsController.getOrderStatusCounts
);

export default router;
