import { Router } from 'express';
import * as likeController from '../controllers/likeController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// toggle like/unlike
router.post('/:id/like', authMiddleware, likeController.toggleLike);
// get liked products
router.get('/user', authMiddleware, likeController.getLikedProducts);

export default router;
