import { Router } from 'express';
import * as staffController from '../controllers/staffController.js';
import { authMiddleware } from '../middleware/auth.js';
import { roleMiddleware } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';

const router = Router();

// All staff routes require authentication and admin role
router.use(authMiddleware);
router.use(roleMiddleware('admin'));

// Create new staff member (manager or accountant)
router.post('/', staffController.createStaff);

// Get all staff members
router.get('/', staffController.getStaffList);

// Toggle staff status (activate/deactivate)
router.patch('/:staffId/status', staffController.toggleStaffStatus);

// Update staff member
router.patch('/:staffId', staffController.updateStaff);

// Soft delete staff member
router.delete('/:staffId', staffController.deleteStaff);

export default router;

