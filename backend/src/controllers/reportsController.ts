import { Request, Response, NextFunction } from 'express';
import PdfKit from 'pdfkit';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Payment } from '../models/Payment.js';
import { ApiResponse } from '../types/api.js';
import { arrayToCsv } from '../utils/reportUtils.js';

// helper to apply common filters from query
function buildDateFilter(start?: string, end?: string) {
  const filter: any = {};
  if (start) filter.$gte = new Date(start);
  if (end) filter.$lte = new Date(end);
  return Object.keys(filter).length ? filter : undefined;
}

// sales report (orders aggregated)
export async function salesReport(
  req: Request<{}, {}, {}, { start?: string; end?: string; category?: string; orderType?: string; format?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { start, end, category, orderType, format = 'csv' } = req.query;

    const match: any = {
      status: { $nin: ['cancelled'] },
    };
    if (orderType) {
      match.isWholesale = orderType === 'wholesale';
    }
    const dateFilter = buildDateFilter(start, end);
    if (dateFilter) match.createdAt = dateFilter;

    if (category) {
      // need to lookup via items.product.category
      // will handle in aggregation below
    }

    // build aggregation to compute sales per order
    const pipeline: any[] = [{ $match: match }];
    if (category) {
      pipeline.push({ $unwind: '$items' });
      pipeline.push({
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'prod',
        },
      });
      pipeline.push({ $unwind: '$prod' });
      pipeline.push({ $match: { 'prod.category': category } });
      pipeline.push({
        $group: {
          _id: '$_id',
          user: { $first: '$user' },
          totalAmount: { $first: '$totalAmount' },
          createdAt: { $first: '$createdAt' },
        },
      });
    }

    // finally project minimal fields
    pipeline.push({
      $project: {
        _id: 1,
        totalAmount: 1,
        createdAt: 1,
        isWholesale: 1,
      },
    });

    const rows = await Order.aggregate(pipeline);

    if (format === 'pdf') {
      const doc = new PdfKit({ size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=sales_report.pdf');
      doc.text('Sales Report', { align: 'center', underline: true });
      doc.moveDown();
      rows.forEach((r: any) => {
        doc.text(`Order ${r._id} - ₹${r.totalAmount} - ${r.createdAt.toISOString()}`);
      });
      doc.end();
      doc.pipe(res);
      return;
    }

    const csv = arrayToCsv(
      rows.map((r: any) => ({
        orderId: r._id,
        totalAmount: r.totalAmount,
        createdAt: r.createdAt.toISOString(),
        wholesale: r.isWholesale,
      }))
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=sales_report.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

// orders report: list each order with details & optionally category filter
export async function ordersReport(
  req: Request<{}, {}, {}, { start?: string; end?: string; category?: string; orderType?: string; format?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { start, end, category, orderType, format = 'csv' } = req.query;
    const filter: any = {};
    if (orderType) filter.isWholesale = orderType === 'wholesale';
    const dateFilter = buildDateFilter(start, end);
    if (dateFilter) filter.createdAt = dateFilter;
    let query = Order.find(filter).lean();

    if (category) {
      // more complicated: filter orders whose items include products in category
      // we'll simply perform aggregation like in salesReport but output details
      const pipeline: any[] = [{ $match: filter }, { $unwind: '$items' }];
      pipeline.push({
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'prod',
        },
      });
      pipeline.push({ $unwind: '$prod' });
      pipeline.push({ $match: { 'prod.category': category } });
      pipeline.push({
        $group: {
          _id: '$_id',
          user: { $first: '$user' },
          totalAmount: { $first: '$totalAmount' },
          status: { $first: '$status' },
          createdAt: { $first: '$createdAt' },
          items: { $push: '$items' },
        },
      });
      const rows = await Order.aggregate(pipeline);
      if (format === 'pdf') {
        const doc = new PdfKit();
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=orders_report.pdf');
        doc.text('Orders Report', { align: 'center', underline: true });
        doc.moveDown();
        rows.forEach((r: any) => {
          doc.text(`${r._id} - ₹${r.totalAmount} - ${r.status}`);
        });
        doc.end();
        doc.pipe(res);
        return;
      }
      const csv = arrayToCsv(
        rows.map((r: any) => ({
          orderId: r._id,
          totalAmount: r.totalAmount,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
          wholesale: r.isWholesale,
        }))
      );
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=orders_report.csv');
      res.send(csv);
      return;
    }

    const orders = await query;
    if (format === 'pdf') {
      const doc = new PdfKit();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=orders_report.pdf');
      doc.text('Orders Report', { align: 'center', underline: true });
      doc.moveDown();
      orders.forEach((o: any) => {
        doc.text(`${o._id} - ₹${o.totalAmount} - ${o.status}`);
      });
      doc.end();
      doc.pipe(res);
      return;
    }
    const csv = arrayToCsv(
      orders.map((o: any) => ({
        orderId: o._id,
        totalAmount: o.totalAmount,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
        wholesale: o.isWholesale,
      }))
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=orders_report.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

// product performance report (e.g. total quantity sold per product)
export async function productReport(
  req: Request<{}, {}, {}, { start?: string; end?: string; category?: string; format?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { start, end, category, format = 'csv' } = req.query;
    const match: any = { 'items.0': { $exists: true } };
    const dateFilter = buildDateFilter(start, end);
    if (dateFilter) match.createdAt = dateFilter;

    const pipeline: any[] = [{ $match: match }, { $unwind: '$items' }];
    pipeline.push({
      $group: {
        _id: '$items.product',
        quantity: { $sum: '$items.quantity' },
      },
    });
    pipeline.push({
      $lookup: {
        from: 'products',
        localField: '_id',
        foreignField: '_id',
        as: 'product',
      },
    });
    pipeline.push({ $unwind: '$product' });
    if (category) {
      pipeline.push({ $match: { 'product.category': category } });
    }
    pipeline.push({
      $project: {
        productId: '$_id',
        name: '$product.name',
        category: '$product.category',
        quantity: 1,
        _id: 0,
      },
    });

    const rows = await Order.aggregate(pipeline);

    if (format === 'pdf') {
      const doc = new PdfKit();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=product_report.pdf');
      doc.text('Product Performance', { align: 'center', underline: true });
      doc.moveDown();
      rows.forEach((r: any) => {
        doc.text(`${r.name} (${r.category}) - qty ${r.quantity}`);
      });
      doc.end();
      doc.pipe(res);
      return;
    }

    const csv = arrayToCsv(rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=product_report.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

// Revenue report - summary of total revenue
export async function revenueReport(
  req: Request<{}, {}, {}, { start?: string; end?: string; format?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { start, end, format = 'csv' } = req.query;

    const match: any = {
      status: { $nin: ['cancelled'] },
    };
    const dateFilter = buildDateFilter(start as string, end as string);
    if (dateFilter) match.createdAt = dateFilter;

    // Get total revenue
    const revenueData = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 },
          avgOrderValue: { $avg: '$totalAmount' },
        },
      },
    ]);

    const result = revenueData[0] || { totalRevenue: 0, orderCount: 0, avgOrderValue: 0 };

    if (format === 'pdf') {
      const doc = new PdfKit({ size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=revenue_report.pdf');
      doc.fontSize(20).text('Revenue Report', { align: 'center', underline: true });
      doc.moveDown();
      doc.fontSize(14).text(`Total Revenue: ₹${result.totalRevenue.toLocaleString()}`);
      doc.text(`Total Orders: ${result.orderCount}`);
      doc.text(`Average Order Value: ₹${Math.round(result.avgOrderValue).toLocaleString()}`);
      if (start || end) {
        doc.moveDown();
        doc.text(`Period: ${start || 'Start'} to ${end || 'Present'}`);
      }
      doc.end();
      doc.pipe(res);
      return;
    }

    const csv = arrayToCsv([{
      totalRevenue: result.totalRevenue,
      orderCount: result.orderCount,
      avgOrderValue: Math.round(result.avgOrderValue),
      period: start && end ? `${start} to ${end}` : 'All time',
    }]);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=revenue_report.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

// Monthly revenue report - detailed breakdown by month
export async function monthlyRevenueReport(
  req: Request<{}, {}, {}, { year?: string; format?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { year, format = 'csv' } = req.query;

    const match: any = {
      status: { $nin: ['cancelled'] },
    };

    // Filter by year if provided
    if (year) {
      const startDate = new Date(parseInt(year as string), 0, 1);
      const endDate = new Date(parseInt(year as string), 11, 31, 23, 59, 59);
      match.createdAt = { $gte: startDate, $lte: endDate };
    }

    const monthlyData = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          revenue: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const rows = monthlyData.map((item: any) => ({
      year: item._id.year,
      month: monthNames[item._id.month],
      revenue: item.revenue,
      orderCount: item.orderCount,
      avgOrderValue: Math.round(item.revenue / item.orderCount),
    }));

    if (format === 'pdf') {
      const doc = new PdfKit({ size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=monthly_revenue_report.pdf');
      doc.fontSize(20).text('Monthly Revenue Report', { align: 'center', underline: true });
      doc.moveDown();
      
      if (year) {
        doc.fontSize(14).text(`Year: ${year}`);
      }
      doc.moveDown();
      
      rows.forEach((r: any) => {
        doc.text(`${r.month} ${r.year}: Revenue ₹${r.revenue.toLocaleString()} | Orders: ${r.orderCount} | Avg: ₹${r.avgOrderValue.toLocaleString()}`);
      });
      
      const totalRevenue = rows.reduce((sum: number, r: any) => sum + r.revenue, 0);
      const totalOrders = rows.reduce((sum: number, r: any) => sum + r.orderCount, 0);
      doc.moveDown();
      doc.text(`Total Revenue: ₹${totalRevenue.toLocaleString()}`);
      doc.text(`Total Orders: ${totalOrders}`);
      
      doc.end();
      doc.pipe(res);
      return;
    }

    const csv = arrayToCsv(rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=monthly_revenue_report.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

// Payment report - summary of payment statuses
export async function paymentReport(
  req: Request<{}, {}, {}, { start?: string; end?: string; format?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { start, end, format = 'csv' } = req.query;

    const match: any = {};
    const dateFilter = buildDateFilter(start as string, end as string);
    if (dateFilter) match.createdAt = dateFilter;

    // Get payment data from Order model (payment status is stored there)
    const paymentData = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$paymentStatus',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
    ]);

    // Also get order status breakdown
    const orderStatusData = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
    ]);

    const rows = paymentData.map((item: any) => ({
      paymentStatus: item._id || 'unknown',
      count: item.count,
      totalAmount: item.totalAmount,
    }));

    const statusRows = orderStatusData.map((item: any) => ({
      orderStatus: item._id,
      count: item.count,
      totalAmount: item.totalAmount,
    }));

    if (format === 'pdf') {
      const doc = new PdfKit({ size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=payment_report.pdf');
      doc.fontSize(20).text('Payment Report', { align: 'center', underline: true });
      doc.moveDown();

      if (start || end) {
        doc.text(`Period: ${start || 'Start'} to ${end || 'Present'}`);
        doc.moveDown();
      }

      doc.fontSize(14).text('Payment Status Summary:');
      doc.moveDown();
      rows.forEach((r: any) => {
        doc.text(`${r.paymentStatus}: ${r.count} payments | Total: ₹${r.totalAmount.toLocaleString()}`);
      });

      doc.moveDown();
      doc.fontSize(14).text('Order Status Summary:');
      doc.moveDown();
      statusRows.forEach((r: any) => {
        doc.text(`${r.orderStatus}: ${r.count} orders | Total: ₹${r.totalAmount.toLocaleString()}`);
      });

      doc.end();
      doc.pipe(res);
      return;
    }

    // Combine both for CSV
    const allRows = [
      ...rows.map((r: any) => ({ type: 'payment', status: r.paymentStatus, count: r.count, totalAmount: r.totalAmount })),
      ...statusRows.map((r: any) => ({ type: 'order', status: r.orderStatus, count: r.count, totalAmount: r.totalAmount })),
    ];

    const csv = arrayToCsv(allRows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=payment_report.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
