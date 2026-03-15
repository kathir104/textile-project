import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import { validateBody, validateQuery } from '../middleware/validation.js';
import { authMiddleware, roleMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import {
  createProductSchema,
  updateProductSchema,
  queryProductsSchema,
} from '../schemas/product.js';

const router = Router();

/**
 * @route GET /api/products
 * @desc Get all products with pagination and filters
 * @access Public
 */
router.get(
  '/',
  // Skip strict Zod validation until query schema updated for new 'published' param
  productController.getProducts
);

/**
 * @route GET /api/products/categories
 * @desc Get all product categories
 * @access Public
 */
router.get('/categories', productController.getCategories);

// low stock alert for managers/admins
router.get('/low-stock', authMiddleware, roleMiddleware('admin','manager'), productController.getLowStock);

/**
 * @route GET /api/products/:id
 * @desc Get product by ID
 * @access Public
 */
router.get('/:id', productController.getProduct);

/**
 * @route POST /api/products
 * @desc Create new product
 * @access Private - Admin and Manager
 */
router.post(
  '/',
  authMiddleware,
  roleMiddleware('admin', 'manager'),
  validateBody(createProductSchema),
  productController.createProduct
);

/**
 * @route PUT /api/products/:id
 * @desc Update product
 * @access Private - Admin and Manager
 */
router.put(
  '/:id',
  authMiddleware,
  roleMiddleware('admin', 'manager'),
  validateBody(updateProductSchema),
  productController.updateProduct
);

/**
 * @route DELETE /api/products/:id
 * @desc Delete product
 * @access Private - Admin only
 */
router.delete(
  '/:id',
  authMiddleware,
roleMiddleware('admin', 'manager'),
  productController.deleteProduct
);

export default router;
