import { Router } from 'express';
import * as cartController from '../controllers/cartController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { addToCartSchema, updateCartSchema } from '../schemas/cart.js';

const router = Router();

router.post('/add', authMiddleware, validateBody(addToCartSchema), cartController.addToCart);
router.get('/', authMiddleware, cartController.getCart);
router.delete('/:id', authMiddleware, cartController.removeFromCart);

export default router;
