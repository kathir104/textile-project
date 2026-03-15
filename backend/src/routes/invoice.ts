import { Router } from 'express';
import * as invoiceController from '../controllers/invoiceController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { generateInvoiceSchema } from '../schemas/invoice.js';

const router = Router();

// Generate invoice from order
router.post('/generate', authMiddleware, validateBody(generateInvoiceSchema), invoiceController.generateInvoice);

// Get user's invoices (for regular users)
router.get('/user', authMiddleware, invoiceController.getUserInvoices);

// Get all invoices (for admin/manager/accountant)
router.get('/all', authMiddleware, roleMiddleware('admin', 'manager', 'accountant'), invoiceController.getAllInvoices);

// Get approved orders ready for invoice (for accountant)
router.get('/pending-orders', authMiddleware, roleMiddleware('admin', 'manager', 'accountant'), invoiceController.getApprovedOrdersForInvoice);

// Download invoice PDF
router.get('/:id/download', authMiddleware, invoiceController.downloadInvoice);

// Update payment status
router.put('/:id/payment', authMiddleware, roleMiddleware('admin', 'manager', 'accountant'), invoiceController.updatePaymentStatus);

// Default route - managers/admin can view all
router.get('/', authMiddleware, roleMiddleware('admin', 'manager', 'accountant'), invoiceController.getAllInvoices);

export default router;

