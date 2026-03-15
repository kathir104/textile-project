
import { Router } from 'express';
import * as companyController from '../controllers/companyController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { registerCompanySchema, updateCompanyStatusSchema } from '../schemas/company.js';
import { Company } from '../models/Company.js';

const router = Router();

// Public routes
// Register a new company (for wholesale customers)
router.post('/', validateBody(registerCompanySchema), companyController.registerCompany);

// Protected routes - requires authentication
// Get current user's company
router.get('/me', authMiddleware, companyController.getMyCompany);

// Get company by ID
router.get('/:id', authMiddleware, companyController.getCompanyById);

// Update company (for users to resubmit documents)
router.put('/:id', authMiddleware, companyController.updateCompany);

// Admin/Manager routes - company management
router.get('/', authMiddleware, roleMiddleware('admin', 'manager'), companyController.listCompanies);

// Get pending company verifications
router.get('/pending', authMiddleware, roleMiddleware('admin', 'manager'), async (req, res, next) => {
  try {
    const companies = await Company.find({ status: 'pending' })
      .populate('user', 'firstName lastName email')
      .lean();
    res.json({ success: true, data: companies });
  } catch (error) {
    next(error);
  }
});

router.put('/:id/status', authMiddleware, roleMiddleware('admin', 'manager'), validateBody(updateCompanyStatusSchema), companyController.updateCompanyStatus);

export default router;

