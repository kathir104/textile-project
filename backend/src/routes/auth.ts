import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import * as staffController from '../controllers/staffController.js';
import { validateBody } from '../middleware/validation.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { User } from '../models/User.js';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  updateProfileSchema,
} from '../schemas/auth.js';

const router = Router();

/**
 * @route POST /api/auth/register
 * @desc Register a new user
 * @access Public
 */
router.post(
  '/register',
  validateBody(registerSchema),
  authController.register
);

/**
 * @route POST /api/auth/login
 * @desc Login user
 * @access Public
 */
// login can optionally include a role segment (e.g. /login/admin)
// frontend will send business users here so we can enforce the role
router.post('/login/:role?', validateBody(loginSchema), authController.login);

/**
 * @route GET /api/auth/users
 * @desc Get all users (admin only)
 * @access Private (admin)
 */
router.get('/users', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const users = await User.find().select('-password').lean();
    res.json({
      success: true,
      data: {
        users,
        total: users.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch users' });
  }
});

/**
 * @route POST /api/auth/refresh
 * @desc Refresh access token
 * @access Public
 */
router.post(
  '/refresh',
  validateBody(refreshTokenSchema),
  authController.refreshToken
);

/**
 * @route GET /api/auth/me
 * @desc Get current user
 * @access Private
 */
router.get('/me', authMiddleware, authController.getCurrentUser);

/**
 * @route PUT /api/auth/profile
 * @desc Update user profile
 * @access Private
 */
router.put(
  '/profile',
  authMiddleware,
  validateBody(updateProfileSchema),
  authController.updateProfile
);

/**
 * @route POST /api/auth/logout
 * @desc Logout user
 * @access Private
 */
router.post('/logout', authMiddleware, authController.logout);

/**
 * @route POST /api/auth/change-password
 * @desc Change password (for staff first login or regular password change)
 * @access Private
 */
router.post('/change-password', authMiddleware, staffController.changePassword);

export default router;
