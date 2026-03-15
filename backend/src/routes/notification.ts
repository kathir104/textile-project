import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import * as notificationController from '../controllers/notificationController.js';

const router = Router();

/**
 * @route GET /api/notifications
 * @desc Get user notifications
 * @access Private - Admin only
 */
router.get(
  '/',
  authMiddleware,
  roleMiddleware('admin'),
  notificationController.getNotifications
);

/**
 * @route GET /api/notifications/unread-count
 * @desc Get unread notification count for admin
 * @access Private - Admin only
 */
router.get(
  '/unread-count',
  authMiddleware,
  roleMiddleware('admin'),
  notificationController.getUnreadCount
);

/**
 * @route PUT /api/notifications/:id/read
 * @desc Mark notification as read
 * @access Private - Admin only
 */
router.put(
  '/:id/read',
  authMiddleware,
  roleMiddleware('admin'),
  notificationController.markAsRead
);

/**
 * @route PUT /api/notifications/read-all
 * @desc Mark all notifications as read
 * @access Private - Admin only
 */
router.put(
  '/read-all',
  authMiddleware,
  roleMiddleware('admin'),
  notificationController.markAllAsRead
);

/**
 * @route DELETE /api/notifications/:id
 * @desc Delete a notification
 * @access Private - Admin only
 */
router.delete(
  '/:id',
  authMiddleware,
  roleMiddleware('admin'),
  notificationController.deleteNotification
);

export default router;

