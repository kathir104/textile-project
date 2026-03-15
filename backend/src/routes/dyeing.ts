import { Router } from 'express';
import * as dyeingController from '../controllers/dyeingController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

/**
 * @route GET /api/dyeing-orders
 * @desc Get all dyeing orders
 * @access Private - Admin and Manager
 */
router.get(
  '/',
  authMiddleware,
  roleMiddleware('admin', 'manager'),
  dyeingController.getDyeingOrders
);

/**
 * @route PUT /api/dyeing-orders/:id/status
 * @desc Update dyeing order status
 * @access Private - Admin and Manager
 */
router.put(
  '/:id/status',
  authMiddleware,
  roleMiddleware('admin', 'manager'),
  dyeingController.updateDyeingOrderStatus
);

/**
 * @route DELETE /api/dyeing-orders/:id
 * @desc Delete a dyeing order
 * @access Private - Admin only
 */
router.delete(
  '/:id',
  authMiddleware,
  roleMiddleware('admin'),
  dyeingController.deleteDyeingOrder
);

export default router;

