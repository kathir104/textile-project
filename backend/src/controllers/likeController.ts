import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { ApiResponse } from '../types/api.js';
import { NotFoundError, ConflictError } from '../errors/AppError.js';

export async function toggleLike(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const productId = req.params.id;

    const product = await Product.findById(productId);
    if (!product) {
      throw new NotFoundError('Product not found');
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const index = user.likedProducts?.findIndex(
      (p) => p.toString() === productId
    );

    if (index !== -1 && index !== undefined) {
      user.likedProducts!.splice(index, 1);
      await user.save();
      res.json({ success: true, message: 'Product unliked' });
      return;
    }

    user.likedProducts = user.likedProducts || [];
    user.likedProducts.push(product._id);
    await user.save();

    res.json({ success: true, message: 'Product liked' });
  } catch (error) {
    next(error);
  }
}

export async function getLikedProducts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const user = await User.findById(userId).populate('likedProducts').lean();
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const response: ApiResponse = {
      success: true,
      data: user.likedProducts || [],
      timestamp: new Date().toISOString(),
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}
