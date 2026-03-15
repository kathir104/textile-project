import { Router } from 'express';
import * as orderController from '../controllers/orderController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { createOrderSchema, updateOrderStatusSchema } from '../schemas/order.js';

const router = Router();

// user routes
router.post('/', authMiddleware, validateBody(createOrderSchema), orderController.createOrder);
router.get('/user', authMiddleware, orderController.getUserOrders);

// admin/manager routes
router.get('/', authMiddleware, roleMiddleware('admin', 'manager'), orderController.getAllOrders);
router.put('/:id/status', authMiddleware, roleMiddleware('admin', 'manager'), validateBody(updateOrderStatusSchema), orderController.updateOrderStatus);

export default router;
