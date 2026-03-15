import { Request, Response, NextFunction } from 'express';
import { Product } from '../models/Product.js';
import {
  CreateProductInput,
  UpdateProductInput,
  QueryProductsInput,
} from '../schemas/product.js';
import { NotFoundError, ConflictError } from '../errors/AppError.js';
import { ApiResponse, PaginatedResponse } from '../types/api.js';
import { createProductEditNotification } from './notificationController.js';

export async function getProducts(
  req: Request<{}, {}, {}, QueryProductsInput>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { 
      page = 1, 
      limit = 10, 
      productType, 
      search, 
      sortBy, 
      order, 
      lowStock,
      cottonMaterial,
      minPrice,
      maxPrice,
      published
    } = req.query as any;
    
    // Show all products except explicitly unpublished - fixes visibility issue
    const filter: any = { isPublished: { $ne: false } };

    const skip = (page - 1) * limit;
    const sortOrder = order === 'asc' ? 1 : -1;

    if (productType) {
      filter.productType = productType;
    }

    if (cottonMaterial) {
      filter.cottonMaterial = cottonMaterial;
    }

    if (lowStock) {

      // threshold provided or default 10
      const thresh = parseInt(lowStock as any, 10) || 10;
      filter.stock = { $lte: thresh };
    }

    if (search) {
      filter.$text = { $search: search };
    }

    // Price range filter
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice as string);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice as string);
    }


    const products = await Product.find(filter)
      .sort({ [sortBy || 'createdAt']: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Product.countDocuments(filter);

    const data: PaginatedResponse<typeof products[0]> = {
      items: products,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };

    const response: ApiResponse = {
      success: true,
      data,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function getProduct(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    const response: ApiResponse = {
      success: true,
      data: product,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function createProduct(
  req: Request<{}, {}, CreateProductInput>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { sku, ...data } = req.body;

    // Check if SKU already exists
    if (sku) {
      const existingSKU = await Product.findOne({ sku });
      if (existingSKU) {
        throw new ConflictError('SKU already exists');
      }
    }

    const product = new Product({
      ...data,
      isPublished: true,
      ...(sku && { sku }),
    });

    await product.save();

    // Create notification for admin if manager created the product
    if (req.user!.role === 'manager') {
      const userName = req.user!.firstName || 'Unknown';
      await createProductEditNotification(
        product._id.toString(),
        req.user!.userId,
        userName,
        product.name
      );
    }

    const response: ApiResponse = {
      success: true,
      data: product,
      message: 'Product created successfully',
      timestamp: new Date().toISOString(),
    };

    res.status(201).json(response);
  } catch (error) {

    next(error);
  }
}

export async function updateProduct(
  req: Request<{ id: string }, {}, UpdateProductInput>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { sku, ...data } = req.body;
    const userId = req.user!.userId;
    const userRole = req.user!.role;
    const userName = req.user!.firstName || 'Unknown';

    // Check if new SKU already exists
    if (sku) {
      const existingSKU = await Product.findOne({
        sku,
        _id: { $ne: req.params.id },
      });
      if (existingSKU) {
        throw new ConflictError('SKU already exists');
      }
    }

    // Check if it's a manager making the edit
    const isManagerEdit = userRole === 'manager';

    // Get existing product for notification
    const existingProduct = await Product.findById(req.params.id);

    const updateData: any = {
      ...data,
      ...(sku && { sku }),
    };

    // Add updatedBy tracking if manager is editing
    if (isManagerEdit && existingProduct) {
      updateData.updatedBy = {
        userId,
        role: userRole,
        name: userName,
        timestamp: new Date(),
      };
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    // Create notification for admin if manager edited the product
    if (isManagerEdit && existingProduct) {
      await createProductEditNotification(
        product._id.toString(),
        userId,
        userName,
        product.name
      );
    }

    const response: ApiResponse = {
      success: true,
      data: product,
      message: 'Product updated successfully',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new NotFoundError('Product not found');
    }

    await Product.findByIdAndDelete(req.params.id);

    // Create notification for admin if manager deleted the product
    if (req.user!.role === 'manager') {
      const userName = req.user!.firstName || 'Unknown';
      await createProductEditNotification(
        req.params.id,
        req.user!.userId,
        userName,
        product.name
      );
    }

    const response: ApiResponse = {
      success: true,
      data: product,
      message: 'Product deleted successfully',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}


export async function getLowStock(
  req: Request<{}, {}, {}, { threshold?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Use threshold from query or default to product's own stockThreshold
    const { threshold } = req.query as any;
    
    let products;
    if (threshold !== undefined) {
      // If threshold is explicitly provided, use that
      const thresh = parseInt(threshold, 10);
      products = await Product.find({ stock: { $lte: thresh } }).lean();
    } else {
      // Otherwise use each product's stockThreshold field
      products = await Product.find({
        $expr: { $lte: ['$stock', '$stockThreshold'] }
      }).lean();
    }
    
    const response: ApiResponse = {
      success: true,
      data: products,
      timestamp: new Date().toISOString(),
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function getCategories(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const categories = await Product.distinct('productType');

    const response: ApiResponse = {
      success: true,
      data: categories,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}
