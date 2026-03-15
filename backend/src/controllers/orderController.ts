
import { Request, Response, NextFunction } from 'express';
import { Order, IOrderItem } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Invoice } from '../models/Invoice.js';
import { ApiResponse } from '../types/api.js';
import { NotFoundError, ConflictError, BadRequestError } from '../errors/AppError.js';
import { 
  createOrderApprovedNotification,
  createOrderRejectedNotification,
  notifyAdminOrderApproved,
  notifyAccountantOrderReady,
  createLowStockNotification
} from './notificationController.js';
import { addToDyeingList, removeFromDyeingList } from './dyeingController.js';

// GST rate
const GST_RATE = 18;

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

// Generate invoice ID
function generateInvoiceId(): string {
  return `INV_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export async function createOrder(
  req: Request<{}, {}, any>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const {
      items,
      isWholesale = false,
      companyId,
      totalAmount,
      customerDetails,
      companyDetails,
    } = req.body;

    // Perform basic validation and convert items if necessary
    const sanitizedItems: any[] = [];
    for (const item of items) {
      // allow either { quantity, price } or older meter-based shape
      if (item.quantity !== undefined) {
        sanitizedItems.push({
          product: item.product,
          quantity: item.quantity,
          price: item.price,
          customization: item.customization,
        });
      } else if (item.meters !== undefined) {
        // backwards compatibility: treat meters as quantity
        sanitizedItems.push({
          product: item.product,
          quantity: item.meters,
          price: item.pricePerMeter || item.price,
          customization: item.customization,
        });
      } else {
        throw new BadRequestError('Invalid order item format');
      }

      // optional stock/minimum check only for wholesale
      if (isWholesale) {
        const product = await Product.findById(item.product);
        if (!product) {
          throw new NotFoundError(`Product not found: ${item.product}`);
        }
        const minimumRequired = product.minimumMeters || 1;
        if (sanitizedItems[sanitizedItems.length - 1].quantity < minimumRequired) {
          throw new BadRequestError(
            `Minimum ${minimumRequired} required for ${product.name}. You ordered ${sanitizedItems[sanitizedItems.length - 1].quantity}.`
          );
        }
      }
    }

    const order = new Order({
      user: userId,
      company: companyId,
      items: sanitizedItems,
      isWholesale: !!isWholesale,
      totalAmount,
      customerDetails,
      companyDetails,
    });
    await order.save();

    const response: ApiResponse = {
      success: true,
      data: order,
      message: isWholesale
        ? 'Wholesale order placed. Pending manager approval.'
        : 'Order placed successfully.',
      timestamp: new Date().toISOString(),
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}


export async function getUserOrders(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const orders = await Order.find({ user: userId }).lean();
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatus(
  req: Request<{ id: string }, {}, { status: 'pending' | 'approved' | 'processing' | 'shipped' | 'delivered' | 'cancelled'; rejectionReason?: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status, rejectionReason } = req.body;
    
    const order = await Order.findById(req.params.id)
      .populate('user', 'firstName lastName email')
      .populate('company', 'companyName');

    if (!order) throw new NotFoundError('Order not found');

    // Get previous status to track state changes
    const previousStatus = order.status;
    
    // Handle stock updates for inventory management
    if (status === 'approved' && previousStatus !== 'approved') {
      // Deduct stock for each item in the order
      for (const item of order.items) {
        const product = await Product.findById(item.product);
        if (product) {
          const newStock = Math.max(0, product.stock - item.quantity);
          const threshold = product.stockThreshold || 10;

          await Product.findByIdAndUpdate(item.product, { stock: newStock });

          // Check if stock is now below threshold and trigger notification
          if (newStock <= threshold) {
            await createLowStockNotification(
              product._id.toString(),
              product.name,
              newStock,
              threshold
            );
          }
        }
      }

      // Add items to dyeing list
      await addToDyeingList(order._id.toString(), order.items);
    } else if (status === 'cancelled' && (previousStatus === 'approved' || previousStatus === 'processing')) {
      // Restore stock when order is cancelled (only if it was previously approved/processed)
      for (const item of order.items) {
        const product = await Product.findById(item.product);
        if (product) {
          const newStock = product.stock + item.quantity;
          await Product.findByIdAndUpdate(item.product, { stock: newStock });
        }
      }

      // Remove from dyeing list
      await removeFromDyeingList(order._id.toString());
    }

    // Update status
    order.status = status;
    await order.save();

    // Send notifications for wholesale orders
    if (order.isWholesale) {
      const user = order.user as any;
      const company = order.company as any;
      const companyName = company?.companyName || order.companyDetails?.companyName || 'Unknown';

      if (status === 'approved') {
        // Auto-generate invoice for wholesale orders
        try {
          const existingInvoice = await Invoice.findOne({ order: order._id });
          if (!existingInvoice) {
            const subtotal = order.items.reduce((sum, item: any) => sum + (item.price * item.quantity), 0);
            const gstDetails = calculateGST(subtotal);
            const totalAmount = subtotal + gstDetails.totalGST;

            const invoiceItems = order.items.map((item: any) => ({
              product: item.product,
              name: item.product?.name || 'Product',
              type: item.product?.productType || 'Unknown',
              quantity: item.quantity,
              price: item.price,
              customization: item.customization,
            }));

            const invoice = new Invoice({
              invoiceId: generateInvoiceId(),
              order: order._id,
              user: order.user,
              company: order.company,
              items: invoiceItems,
              subtotal,
              gst: gstDetails.totalGST,
              totalAmount,
              isWholesale: true,
              companyDetails: order.companyDetails,
              customerDetails: order.customerDetails,
              gstDetails,
              paymentStatus: 'pending',
            });

            await invoice.save();
            await Order.findByIdAndUpdate(order._id, { invoiceId: invoice.invoiceId });
          }
        } catch (invoiceError) {
          console.error('Auto invoice generation failed:', invoiceError);
        }

        // Notify customer
        if (user?._id) {
          await createOrderApprovedNotification(
            order._id.toString(),
            user._id,
            order.totalAmount
          );
        }
        // Notify admin
        await notifyAdminOrderApproved(
          order._id.toString(),
          order.totalAmount,
          companyName
        );
        // Notify accountant
        await notifyAccountantOrderReady(
          order._id.toString(),
          order.totalAmount,
          companyName
        );
      } else if (status === 'cancelled' && user?._id) {
        // Notify customer about rejection
        await createOrderRejectedNotification(
          order._id.toString(),
          user._id,
          rejectionReason || 'Order was rejected'
        );
      }
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function getAllOrders(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const orders = await Order.find()
      .populate('user', 'firstName lastName email')
      .populate('company', 'companyName gstNumber')
      .lean();
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
}
