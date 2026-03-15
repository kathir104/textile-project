import { Request, Response, NextFunction } from 'express';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { ApiResponse } from '../types/api.js';

// aggregate total sales by month for the past year (or scoped by query params)
export async function getMonthlySales(
  req: Request<{}, {}, {}, { start?: string; end?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // optionally filter by date range
    const match: any = {};
    if (req.query.start || req.query.end) {
      match.createdAt = {};
      if (req.query.start) match.createdAt.$gte = new Date(req.query.start);
      if (req.query.end) match.createdAt.$lte = new Date(req.query.end);
    }
    // only count orders that have been paid/fulfilled
    match.status = { $nin: ['cancelled'] };

    const results = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          total: { $sum: '$totalAmount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const formatted = results.map((r) => ({
      year: r._id.year,
      month: r._id.month,
      total: r.total,
    }));

    res.json({ success: true, data: formatted, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
}

export async function getCategorySales(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // join orders with products to group by category
    const results = await Order.aggregate([
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productInfo',
        },
      },
      { $unwind: '$productInfo' },
      {
        $group: {
          _id: '$productInfo.category',
          total: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $project: { category: '$_id', total: 1, _id: 0 } },
    ]);

    res.json({ success: true, data: results, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
}

export async function getOrderStatusCounts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const results = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } },
    ]);
    res.json({ success: true, data: results, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
}
