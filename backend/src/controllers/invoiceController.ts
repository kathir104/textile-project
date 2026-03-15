import { Request, Response, NextFunction } from 'express';
import { Invoice } from '../models/Invoice.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { ApiResponse } from '../types/api.js';
import { NotFoundError } from '../errors/AppError.js';
import path from 'path';
import fs from 'fs';
import PDFDocument from 'pdfkit';

// GST rate (can be configurable)
const GST_RATE = 18; // 18% GST

// Generate invoice ID
function generateInvoiceId(): string {
  return `INV_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Calculate GST
function calculateGST(subtotal: number, gstRate: number = GST_RATE) {
  const totalGST = (subtotal * gstRate) / 100;
  const cgst = totalGST / 2;
  const sgst = totalGST / 2;
  return {
    cgst: Math.round(cgst * 100) / 100,
    sgst: Math.round(sgst * 100) / 100,
    igst: 0,
    totalGST: Math.round(totalGST * 100) / 100,
    gstRate,
  };
}

// Create PDF invoice and return filepath
async function createPdf(invoice: any, order: any): Promise<string> {
  const doc = new PDFDocument({ margin: 50 });
  const filename = `invoice_${invoice.invoiceId}.pdf`;
  const filepath = path.join(process.cwd(), 'tmp', filename);
  
  // Ensure tmp directory exists
  const tmpDir = path.join(process.cwd(), 'tmp');
  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true });
  }
  
  const stream = fs.createWriteStream(filepath);
  doc.pipe(stream);

  // Header
  doc.fontSize(24).text('INVOICE', { align: 'center' });
  doc.moveDown(0.5);
  
  doc.fontSize(10).text(`Invoice ID: ${invoice.invoiceId}`, { align: 'right' });
  doc.text(`Date: ${new Date(invoice.generatedAt).toLocaleDateString('en-IN')}`);
  doc.text(`Order ID: ${order._id}`);
  doc.moveDown();

  // Company Info (From)
  doc.fontSize(12).font('Helvetica-Bold').text('From:');
  doc.font('Helvetica').fontSize(10).text('Varsha Textile');
  doc.text('123 Textile Market');
  doc.text('Coimbatore, Tamil Nadu - 641001');
  doc.text('GSTIN: 33AAAAA0000A1Z5');
  doc.moveDown();

  // Bill To (Customer/Company details)
  doc.font('Helvetica-Bold').fontSize(12).text('Bill To:');
  doc.font('Helvetica').fontSize(10);
  
  if (invoice.isWholesale && invoice.companyDetails) {
    doc.text(invoice.companyDetails.companyName);
    doc.text(`GSTIN: ${invoice.companyDetails.gstNumber}`);
    doc.text(`Contact: ${invoice.companyDetails.contactPerson}`);
    doc.text(invoice.companyDetails.phone);
    doc.text(invoice.companyDetails.email);
    doc.text(invoice.companyDetails.companyAddress);
  } else if (invoice.customerDetails) {
    doc.text(invoice.customerDetails.fullName);
    doc.text(invoice.customerDetails.phone);
    doc.text(invoice.customerDetails.email);
    doc.text(invoice.customerDetails.address);
    doc.text(`${invoice.customerDetails.city} - ${invoice.customerDetails.pincode}`);
  }
  
  doc.moveDown();

  // Items Table Header
  const tableTop = doc.y;
  const itemX = 50;
  const qtyX = 280;
  const priceX = 340;
  const totalX = 420;

  doc.font('Helvetica-Bold').fontSize(10);
  doc.text('Item', itemX, tableTop);
  doc.text('Qty', qtyX, tableTop);
  doc.text('Price', priceX, tableTop);
  doc.text('Total', totalX, tableTop);

  // Draw line
  doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

  // Items
  let y = tableTop + 25;
  doc.font('Helvetica').fontSize(9);
  
  for (const item of invoice.items) {
    const itemTotal = item.price * item.quantity;
    
    doc.text(item.name || 'Product', itemX, y);
    doc.text(item.quantity.toString(), qtyX, y);
    doc.text(`₹${item.price.toLocaleString('en-IN')}`, priceX, y);
    doc.text(`₹${itemTotal.toLocaleString('en-IN')}`, totalX, y);
    
    // Show customization if exists
    if (item.customization && (item.customization.material || item.customization.color)) {
      y += 12;
      doc.fontSize(8).fillColor('#666666');
      let customText = '';
      if (item.customization.material) customText += `Material: ${item.customization.material}`;
      if (item.customization.color) customText += `, Color: ${item.customization.color}`;
      doc.text(customText, itemX + 10, y);
      doc.fontSize(9).fillColor('#000000');
    }
    
    y += 18;
  }

  // Totals
  y += 20;
  doc.moveTo(300, y).lineTo(550, y).stroke();
  y += 10;

  doc.font('Helvetica').text('Subtotal:', 300, y);
  doc.text(`₹${invoice.subtotal.toLocaleString('en-IN')}`, 450, y, { width: 100, align: 'right' });
  
  if (invoice.isWholesale && invoice.gstDetails) {
    y += 15;
    doc.text(`GST (${invoice.gstDetails.gstRate}%):`, 300, y);
    doc.text(`₹${invoice.gstDetails.totalGST.toLocaleString('en-IN')}`, 450, y, { width: 100, align: 'right' });
    
    y += 15;
    doc.font('Helvetica-Bold').text('Total:', 300, y);
    doc.text(`₹${invoice.totalAmount.toLocaleString('en-IN')}`, 450, y, { width: 100, align: 'right' });
  } else {
    y += 15;
    doc.font('Helvetica-Bold').text('Total:', 300, y);
    doc.text(`₹${invoice.totalAmount.toLocaleString('en-IN')}`, 450, y, { width: 100, align: 'right' });
  }

  // Payment Status
  y += 30;
  doc.font('Helvetica-Bold').text('Payment Status:');
  doc.font('Helvetica').text(invoice.paymentStatus.toUpperCase());
  
  if (invoice.paymentMethod) {
    doc.text(`Payment Method: ${invoice.paymentMethod}`);
  }

  // Footer
  doc.fontSize(8).fillColor('#666666');
  doc.text('Thank you for your business!', 50, doc.page.height - 50, { align: 'center' });

  doc.end();

  return new Promise((resolve) => {
    stream.on('finish', () => resolve(filepath));
  });
}

export async function generateInvoice(
  req: Request<{}, {}, { orderId: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user!.userId;
    const { orderId } = req.body;

    const order = await Order.findById(orderId).populate('items.product');
    if (!order) throw new NotFoundError('Order not found');

    // Check if invoice already exists
    const existingInvoice = await Invoice.findOne({ order: orderId });
    if (existingInvoice) {
      res.json({ success: true, data: existingInvoice, message: 'Invoice already exists' });
      return;
    }

    // Calculate subtotal from items
    const subtotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Calculate GST for wholesale orders
    const gstDetails = order.isWholesale ? calculateGST(subtotal) : undefined;
    const totalAmount = order.isWholesale ? subtotal + (gstDetails?.totalGST || 0) : subtotal;

    // Prepare invoice items with product details
    const invoiceItems = order.items.map((item: any) => ({
      product: item.product?._id || item.product,
      name: item.product?.name || 'Product',
      type: item.product?.productType || 'Unknown',
      quantity: item.quantity,
      price: item.price,
      customization: item.customization,
    }));

    // Build billing details
    let customerDetails: any;
    let companyDetails: any;

    if (order.isWholesale && order.companyDetails) {
      companyDetails = order.companyDetails;
    } else if (order.customerDetails) {
      customerDetails = order.customerDetails;
    }

    // Create invoice
    const invoiceData: any = {
      invoiceId: generateInvoiceId(),
      order: order._id,
      user: userId,
      company: order.company,
      items: invoiceItems,
      subtotal,
      gst: gstDetails?.totalGST || 0,
      totalAmount,
      isWholesale: order.isWholesale,
      customerDetails,
      companyDetails,
      gstDetails,
      paymentStatus: 'pending',
    };

    const invoice = new Invoice(invoiceData);
    await invoice.save();

    // Update order with invoice ID
    await Order.findByIdAndUpdate(orderId, { invoiceId: invoice.invoiceId });

    // Generate PDF (async)
    createPdf(invoice, order).catch(console.error);

    const response: ApiResponse = {
      success: true,
      data: invoice,
      message: 'Invoice generated successfully',
      timestamp: new Date().toISOString(),
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function getUserInvoices(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user!.userId;
    const invoices = await Invoice.find({ user: userId })
      .populate('order')
      .sort({ generatedAt: -1 })
      .lean();
    res.json({ success: true, data: invoices });
  } catch (error) {
    next(error);
  }
}

export async function getAllInvoices(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const invoices = await Invoice.find()
      .populate('user', 'firstName lastName email')
      .populate('company', 'companyName gstNumber')
      .sort({ generatedAt: -1 })
      .lean();
    res.json({ success: true, data: invoices });
  } catch (error) {
    next(error);
  }
}

export async function downloadInvoice(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const invoice = await Invoice.findOne({ invoiceId: req.params.id });
    if (!invoice) throw new NotFoundError('Invoice not found');

    const filename = `invoice_${invoice.invoiceId}.pdf`;
    const filepath = path.join(process.cwd(), 'tmp', filename);
    
    if (!fs.existsSync(filepath)) {
      // Regenerate PDF if not exists
      const order = await Order.findById(invoice.order);
      if (order) {
        await createPdf(invoice, order);
      }
    }
    
    if (!fs.existsSync(filepath)) {
      throw new NotFoundError('PDF not generated');
    }
    
    res.download(filepath);
  } catch (error) {
    next(error);
  }
}

export async function updatePaymentStatus(
  req: Request<{ id: string }, {}, { paymentStatus: string; amountPaid?: number; paymentMethod?: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const { paymentStatus, amountPaid, paymentMethod } = req.body;
    
    const invoice = await Invoice.findOneAndUpdate(
      { invoiceId: req.params.id },
      { 
        paymentStatus,
        amountPaid: amountPaid || 0,
        paymentMethod,
        paymentDate: paymentStatus === 'paid' ? new Date() : undefined,
      },
      { new: true }
    );
    
    if (!invoice) throw new NotFoundError('Invoice not found');
    
    // Also update the order payment status
    await Order.findByIdAndUpdate(invoice.order, {
      paymentStatus,
      amountPaid: amountPaid || 0,
      paymentMethod,
    });

    res.json({ success: true, data: invoice, message: 'Payment status updated' });
  } catch (error) {
    next(error);
  }
}

export async function getApprovedOrdersForInvoice(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Get wholesale orders that are approved but don't have invoices yet
    const orders = await Order.find({ 
      isWholesale: true, 
      status: 'approved',
      invoiceId: { $exists: false }
    })
    .populate('user', 'firstName lastName email')
    .populate('company', 'companyName gstNumber')
    .lean();
    
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
}

