import { Request, Response, NextFunction } from 'express';
import { DyeingOrder } from '../models/DyeingOrder.js';
import { Order, IOrderItem } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { ApiResponse } from '../types/api.js';
import { NotFoundError } from '../errors/AppError.js';

/**
 * Add items to dyeing list when order is approved
 * Aggregates same material + design + color
 */
export async function addToDyeingList(
  orderId: string,
  items: IOrderItem[]
): Promise<void> {
  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) continue;

    // Get customization details from order item
    const design = item.customization?.pattern || 'Plain';
    const color = item.customization?.color || 'Natural';

    // Check if there's already an entry for this product + design + color
    const existingEntry = await DyeingOrder.findOne({
      productName: product.name,
      design,
      color,
      status: 'pending',
    });

    if (existingEntry) {
      // Accumulate quantity
      existingEntry.meters += item.quantity;
      existingEntry.orderIds.push(new (await import('mongoose')).Types.ObjectId(orderId));
      await existingEntry.save();
    } else {
      // Create new entry
      await DyeingOrder.create({
        productName: product.name,
        meters: item.quantity,
        design,
        color,
        orderIds: [orderId],
        status: 'pending',
      });
    }
  }
}

/**
 * Reduce meters from dyeing list when order is cancelled
 */
export async function removeFromDyeingList(
  orderId: string
): Promise<void> {
  // Find all dyeing orders that contain this order
  const dyeingOrders = await DyeingOrder.find({
    orderIds: orderId,
    status: 'pending',
  });

  for (const dyeingOrder of dyeingOrders) {
    // Find the original order to get the meters
    const originalOrder = await Order.findById(orderId);
    if (!originalOrder) continue;

    // Find matching item in the original order
    for (const item of originalOrder.items) {
      const product = await Product.findById(item.product);
      if (!product) continue;

      const design = item.customization?.pattern || 'Plain';
      const color = item.customization?.color || 'Natural';

      // Only reduce if it matches this dyeing order
      if (
        dyeingOrder.productName === product.name &&
        dyeingOrder.design === design &&
        dyeingOrder.color === color
      ) {
        dyeingOrder.meters = Math.max(0, dyeingOrder.meters - item.quantity);
        // Remove orderId from the array
        dyeingOrder.orderIds = dyeingOrder.orderIds.filter(
          (id) => id.toString() !== orderId
        );

        // If no more orders, delete the entry
        if (dyeingOrder.orderIds.length === 0 || dyeingOrder.meters === 0) {
          await DyeingOrder.findByIdAndDelete(dyeingOrder._id);
        } else {
          await dyeingOrder.save();
        }
        break;
      }
    }
  }
}

/**
 * Get all dyeing orders
 */
export async function getDyeingOrders(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status } = req.query;
    
    const filter: any = {};
    if (status) {
      filter.status = status;
    }

    const dyeingOrders = await DyeingOrder.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    const response: ApiResponse = {
      success: true,
      data: dyeingOrders,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Update dyeing order status (completed/cancelled)
 */
export async function updateDyeingOrderStatus(
  req: Request<{ id: string }, {}, { status: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status } = req.body;
    
    const dyeingOrder = await DyeingOrder.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!dyeingOrder) {
      throw new NotFoundError('Dyeing order not found');
    }

    const response: ApiResponse = {
      success: true,
      data: dyeingOrder,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a dyeing order
 */
export async function deleteDyeingOrder(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dyeingOrder = await DyeingOrder.findByIdAndDelete(req.params.id);

    if (!dyeingOrder) {
      throw new NotFoundError('Dyeing order not found');
    }

    const response: ApiResponse = {
      success: true,
      message: 'Dyeing order deleted',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

