
import { Request, Response, NextFunction } from 'express';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { ApiResponse } from '../types/api.js';
import { NotFoundError, ConflictError, BadRequestError } from '../errors/AppError.js';
import mongoose from 'mongoose';

interface AddToCartBody {
  productId: string;
  quantity: number;
  price: number;
  customization?: {
    material?: string;
    color?: string;
    designFileName?: string;
  };
  variantId?: string;
  variantColor?: string;
  variantColorCode?: string;
}

export async function addToCart(
  req: Request<{}, {}, AddToCartBody>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { productId, quantity, price, customization, variantId, variantColor, variantColorCode } = req.body as AddToCartBody;

    const product = await Product.findById(productId);
    if (!product) throw new NotFoundError('Product not found');

    // Validate stock
    if (product.hasVariants && variantId) {
      const variantObjectId = new mongoose.Types.ObjectId(variantId);
      const variant = product.variants?.find(v => v._id && v._id.equals(variantObjectId));
      if (!variant) {
        throw new NotFoundError('Invalid variant selected');
      }
      if (variant.stock < quantity) {
        throw new ConflictError(`Only ${variant.stock} items available in this color`);
      }

      const existingItem = await Cart.findOne({
        user: userId,
        product: productId,
        variantId: variantObjectId,
      });

      if (existingItem) {
        existingItem.quantity += quantity;
        if (existingItem.quantity > variant.stock) {
          throw new ConflictError(`Only ${variant.stock} items available in this color`);
        }
        existingItem.price = price;
        if (customization) existingItem.customization = customization;
        await existingItem.save();
        const response: ApiResponse = {
          success: true,
          data: existingItem,
          message: 'Cart updated',
          timestamp: new Date().toISOString(),
        };
        res.json(response);
        return;
      }

      const cartItem = new Cart({
        user: userId,
        product: productId,
        quantity,
        price,
        customization,
        variantId: variantObjectId,
        variantColor,
        variantColorCode,
      });
      await cartItem.save();
      const response: ApiResponse = {
        success: true,
        data: cartItem,
        message: 'Added to cart',
        timestamp: new Date().toISOString(),
      };
      res.json(response);
      return;
    }

    // non-variant product
    if (product.stock < quantity) {
      throw new ConflictError(`Only ${product.stock} items available`);
    }

    const existingItem = await Cart.findOne({
      user: userId,
      product: productId,
      variantId: { $exists: false },
    });

    if (existingItem) {
      existingItem.quantity += quantity;
      if (existingItem.quantity > product.stock) {
        throw new ConflictError(`Only ${product.stock} items available`);
      }
      existingItem.price = price;
      if (customization) existingItem.customization = customization;
      await existingItem.save();
      const response: ApiResponse = {
        success: true,
        data: existingItem,
        message: 'Cart updated',
        timestamp: new Date().toISOString(),
      };
      res.json(response);
      return;
    }

    const cartItem = new Cart({
      user: userId,
      product: productId,
      quantity,
      price,
      customization,
    });
    await cartItem.save();
    const response: ApiResponse = {
      success: true,
      data: cartItem,
      message: 'Added to cart',
      timestamp: new Date().toISOString(),
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function getCart(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const items = await Cart.find({ user: userId }).populate('product').lean();
    const total = items.reduce((sum: number, it: any) => {
      return sum + (it.price * it.quantity);
    }, 0);
    const response: ApiResponse = {
      success: true,
      data: { items, total },
      timestamp: new Date().toISOString(),
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function removeFromCart(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const item = await Cart.findOneAndDelete({ _id: req.params.id, user: userId });
    if (!item) throw new NotFoundError('Cart item not found');
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
}

