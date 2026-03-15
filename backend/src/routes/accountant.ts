import { Router } from 'express';
import { roleMiddleware } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import * as accountantController from '../controllers/accountantController.js';
import * as invoiceController from '../controllers/invoiceController.js';

const router = Router();

// All routes require accountant, admin, or manager role
const authMiddleware = roleMiddleware('admin', 'manager', 'accountant');

// GET pending orders ready for invoice
router.get('/orders/pending-invoice', authMiddleware, accountantController.getPendingInvoiceOrders);

// GET all invoices for accountant
router.get('/invoices', authMiddleware, accountantController.getAllAccountantInvoices);

// GET invoice statistics for dashboard
router.get('/statistics', authMiddleware, accountantController.getInvoiceStatistics);

// POST record payment against invoice
router.post('/invoices/:id/payment', authMiddleware, accountantController.recordPayment);

// GET GST Report
router.get('/reports/gst', authMiddleware, accountantController.gstReport);

// Generate invoice from order (reuse existing invoice controller)
router.post('/generate-invoice', authMiddleware, invoiceController.generateInvoice);

// Download invoice PDF (reuse existing invoice controller)
router.get('/invoices/:id/download', authMiddleware, invoiceController.downloadInvoice);

export default router;

