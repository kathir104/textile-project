import { Request, Response, NextFunction } from 'express';
import { Order } from '../models/Order.js';
import { Invoice } from '../models/Invoice.js';
import { ApiResponse } from '../types/api.js';
import { NotFoundError } from '../errors/AppError.js';
import PdfKit from 'pdfkit';
import { arrayToCsv } from '../utils/reportUtils.js';

// GET pending orders ready for invoice (manager approved orders without invoice)
export async function getPendingInvoiceOrders(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Get orders that are approved but don't have invoices yet
    // Include both wholesale and retail orders
    const orders = await Order.find({
      status: 'approved',
      $or: [
        { invoiceId: { $exists: false } },
        { invoiceId: null }
      ]
    })
    .populate('user', 'firstName lastName email phone')
    .populate('company', 'companyName gstNumber companyAddress contactPerson phone email')
    .populate('items.product', 'name productType category')
    .sort({ createdAt: -1 })
    .lean();

    // Format orders for display
    const formattedOrders = orders.map((order: any) => ({
      _id: order._id,
      orderId: order._id,
      isWholesale: order.isWholesale,
      createdAt: order.createdAt,
      totalAmount: order.totalAmount,
      items: order.items.map((item: any) => ({
        product: item.product?.name || 'Unknown Product',
        productType: item.product?.productType || 'Unknown',
        quantity: item.quantity,
        price: item.price,
        customization: item.customization,
        total: item.price * item.quantity
      })),
      customerDetails: order.customerDetails,
      companyDetails: order.companyDetails,
      user: order.user
    }));

    const response: ApiResponse = {
      success: true,
      data: formattedOrders,
      timestamp: new Date().toISOString(),
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

// GET all invoices for accountant
export async function getAllAccountantInvoices(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { status, startDate, endDate, search } = req.query;

    const filter: any = {};

    // Filter by payment status
    if (status && status !== 'all') {
      filter.paymentStatus = status;
    }

    // Filter by date range
    if (startDate || endDate) {
      filter.generatedAt = {};
      if (startDate) filter.generatedAt.$gte = new Date(startDate as string);
      if (endDate) filter.generatedAt.$lte = new Date(endDate as string);
    }

    // Search by invoice ID or customer/company name
    if (search) {
      filter.$or = [
        { invoiceId: { $regex: search, $options: 'i' } },
        { 'customerDetails.fullName': { $regex: search, $options: 'i' } },
        { 'companyDetails.companyName': { $regex: search, $options: 'i' } }
      ];
    }

    const invoices = await Invoice.find(filter)
      .populate('user', 'firstName lastName email')
      .populate('company', 'companyName gstNumber')
      .populate('order')
      .sort({ generatedAt: -1 })
      .lean();

    // Format invoices for display
    const formattedInvoices = invoices.map((invoice: any) => ({
      _id: invoice._id,
      invoiceId: invoice.invoiceId,
      orderId: invoice.order,
      isWholesale: invoice.isWholesale,
      generatedAt: invoice.generatedAt,
      customerDetails: invoice.customerDetails,
      companyDetails: invoice.companyDetails,
      items: invoice.items,
      subtotal: invoice.subtotal,
      gst: invoice.gst,
      totalAmount: invoice.totalAmount,
      paymentStatus: invoice.paymentStatus,
      amountPaid: invoice.amountPaid || 0,
      paymentMethod: invoice.paymentMethod,
      paymentDate: invoice.paymentDate,
      gstDetails: invoice.gstDetails,
      // Calculate remaining balance
      remainingBalance: invoice.totalAmount - (invoice.amountPaid || 0)
    }));

    const response: ApiResponse = {
      success: true,
      data: formattedInvoices,
      timestamp: new Date().toISOString(),
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

// GET invoice statistics for dashboard
export async function getInvoiceStatistics(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Total invoices count
    const totalInvoices = await Invoice.countDocuments();

    // Payment status breakdown
    const paymentStatusCounts = await Invoice.aggregate([
      {
        $group: {
          _id: '$paymentStatus',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          totalPaid: { $sum: '$amountPaid' }
        }
      }
    ]);

    // Total amounts
    const totals = await Invoice.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalCollected: { $sum: '$amountPaid' },
          totalGST: { $sum: '$gst' }
        }
      }
    ]);

    // Monthly statistics for current year
    const currentYear = new Date().getFullYear();
    const monthlyStats = await Invoice.aggregate([
      {
        $match: {
          generatedAt: {
            $gte: new Date(currentYear, 0, 1),
            $lte: new Date(currentYear, 11, 31, 23, 59, 59)
          }
        }
      },
      {
        $group: {
          _id: { $month: '$generatedAt' },
          invoiceCount: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          totalGST: { $sum: '$gst' },
          totalPaid: { $sum: '$amountPaid' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Format payment status counts
    const statusCounts = {
      paid: { count: 0, amount: 0, paid: 0 },
      unpaid: { count: 0, amount: 0, paid: 0 },
      partial: { count: 0, amount: 0, paid: 0 },
      pending: { count: 0, amount: 0, paid: 0 }
    };

    paymentStatusCounts.forEach((item: any) => {
      const status = item._id || 'pending';
      if (statusCounts[status as keyof typeof statusCounts]) {
        statusCounts[status as keyof typeof statusCounts] = {
          count: item.count,
          amount: item.totalAmount,
          paid: item.totalPaid
        };
      }
    });

    const response: ApiResponse = {
      success: true,
      data: {
        totalInvoices,
        totalRevenue: totals[0]?.totalRevenue || 0,
        totalCollected: totals[0]?.totalCollected || 0,
        totalGST: totals[0]?.totalGST || 0,
        pendingAmount: (totals[0]?.totalRevenue || 0) - (totals[0]?.totalCollected || 0),
        statusCounts,
        monthlyStats: monthlyStats.map((item: any) => ({
          month: item._id,
          invoiceCount: item.invoiceCount,
          totalAmount: item.totalAmount,
          totalGST: item.totalGST,
          totalPaid: item.totalPaid
        }))
      },
      timestamp: new Date().toISOString(),
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

// POST record payment against invoice
export async function recordPayment(
  req: Request<{ id: string }, {}, {
    amountPaid: number;
    paymentMethod: string;
    paymentDate?: string;
    notes?: string;
  }>,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    const { amountPaid, paymentMethod, paymentDate, notes } = req.body;

    // Find the invoice
    const invoice = await Invoice.findOne({ invoiceId: id });
    if (!invoice) {
      throw new NotFoundError('Invoice not found');
    }

    // Calculate new amount paid
    const newAmountPaid = (invoice.amountPaid || 0) + amountPaid;
    const totalAmount = invoice.totalAmount;

    // Determine payment status
    let paymentStatus: 'paid' | 'partial' | 'unpaid';
    if (newAmountPaid >= totalAmount) {
      paymentStatus = 'paid';
    } else if (newAmountPaid > 0) {
      paymentStatus = 'partial';
    } else {
      paymentStatus = 'unpaid';
    }

    // Update invoice
    invoice.amountPaid = newAmountPaid;
    invoice.paymentStatus = paymentStatus;
    invoice.paymentMethod = paymentMethod;
    if (paymentDate) {
      invoice.paymentDate = new Date(paymentDate);
    } else if (paymentStatus === 'paid') {
      invoice.paymentDate = new Date();
    }

    await invoice.save();

    // Also update the order payment status
    await Order.findByIdAndUpdate(invoice.order, {
      paymentStatus: paymentStatus === 'paid' ? 'paid' : 'pending',
      amountPaid: newAmountPaid,
      paymentMethod
    });

    const response: ApiResponse = {
      success: true,
      data: {
        invoiceId: invoice.invoiceId,
        amountPaid: invoice.amountPaid,
        remainingBalance: totalAmount - invoice.amountPaid,
        paymentStatus: invoice.paymentStatus,
        paymentDate: invoice.paymentDate
      },
      message: 'Payment recorded successfully',
      timestamp: new Date().toISOString(),
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

// GET GST Report
export async function gstReport(
  req: Request<{}, {}, {}, { start?: string; end?: string; format?: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const { start, end, format = 'csv' } = req.query;

    const match: any = {
      gst: { $gt: 0 }  // Only invoices with GST
    };

    if (start || end) {
      match.generatedAt = {};
      if (start) match.generatedAt.$gte = new Date(start as string);
      if (end) match.generatedAt.$lte = new Date(end as string);
    }

    // Get GST data from invoices
    const gstData = await Invoice.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalInvoices: { $sum: 1 },
          totalSubtotal: { $sum: '$subtotal' },
          totalGST: { $sum: '$gst' },
          totalCGST: { $sum: '$gstDetails.cgst' },
          totalSGST: { $sum: '$gstDetails.sgst' },
          totalIGST: { $sum: '$gstDetails.igst' },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    const summary = gstData[0] || {
      totalInvoices: 0,
      totalSubtotal: 0,
      totalGST: 0,
      totalCGST: 0,
      totalSGST: 0,
      totalIGST: 0,
      totalAmount: 0
    };

    // Get detailed invoice-wise data
    const detailedInvoices = await Invoice.find(match)
      .populate('user', 'firstName lastName')
      .populate('company', 'companyName')
      .sort({ generatedAt: -1 })
      .lean();

    const detailedData = detailedInvoices.map((inv: any) => ({
      invoiceId: inv.invoiceId,
      customerName: inv.isWholesale 
        ? inv.companyDetails?.companyName 
        : inv.customerDetails?.fullName || 'N/A',
      gstNumber: inv.companyDetails?.gstNumber || 'N/A',
      date: inv.generatedAt.toISOString().split('T')[0],
      subtotal: inv.subtotal,
      cgst: inv.gstDetails?.cgst || 0,
      sgst: inv.gstDetails?.sgst || 0,
      igst: inv.gstDetails?.igst || 0,
      totalGST: inv.gst,
      totalAmount: inv.totalAmount
    }));

    if (format === 'pdf') {
      const doc = new PdfKit({ size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=gst_report.pdf');

      // Header
      doc.fontSize(20).text('GST Report', { align: 'center', underline: true });
      doc.moveDown();

      if (start || end) {
        doc.fontSize(12).text(`Period: ${start || 'Start'} to ${end || 'Present'}`);
        doc.moveDown();
      }

      // Summary
      doc.fontSize(14).text('Summary', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(11);
      doc.text(`Total Invoices: ${summary.totalInvoices}`);
      doc.text(`Total Subtotal: ₹${summary.totalSubtotal.toLocaleString()}`);
      doc.text(`Total CGST: ₹${summary.totalCGST.toLocaleString()}`);
      doc.text(`Total SGST: ₹${summary.totalSGST.toLocaleString()}`);
      doc.text(`Total IGST: ₹${summary.totalIGST.toLocaleString()}`);
      doc.moveDown();
      doc.font('Helvetica-Bold').text(`Total GST Collected: ₹${summary.totalGST.toLocaleString()}`);
      doc.font('Helvetica').text(`Total Invoice Amount: ₹${summary.totalAmount.toLocaleString()}`);

      doc.moveDown(2);

      // Detailed Invoices
      doc.font('Helvetica-Bold').fontSize(14).text('Invoice Details', { underline: true });
      doc.moveDown(0.5);

      detailedData.forEach((inv: any) => {
        doc.font('Helvetica').fontSize(10);
        doc.text(`${inv.invoiceId} | ${inv.customerName} | ₹${inv.totalGST.toLocaleString()} GST | ${inv.date}`);
      });

      doc.end();
      doc.pipe(res);
      return;
    }

    // CSV format
    const csv = arrayToCsv(detailedData);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=gst_report.csv');
    res.send(csv);
  } catch (error) {
    next(error);
  }
}

