import { Router } from 'express';
import * as paymentController from '../controllers/paymentController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { createPaymentSchema, verifyPaymentSchema } from '../schemas/payment.js';

const router = Router();

router.post('/create-order', authMiddleware, validateBody(createPaymentSchema), paymentController.createPaymentOrder);
// verification from frontend after checkout
router.post('/verify', authMiddleware, validateBody(verifyPaymentSchema), paymentController.verifyPayment);

// older callback route (can still be used by gateway if needed)
router.post('/status', paymentController.updatePaymentStatus);

export default router;
