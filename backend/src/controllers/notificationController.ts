import { Request, Response, NextFunction } from 'express';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { ApiResponse } from '../types/api.js';
import { NotFoundError } from '../errors/AppError.js';
import mongoose from 'mongoose';

/**
 * Create a notification for admin when manager edits a product
 */
export async function createProductEditNotification(
  productId: string,
  managerId: string,
  managerName: string,
  productName: string
): Promise<void> {
  // Find admin users
  const admins = await User.find({ role: 'admin' }).select('_id');
  
  const notifications = admins.map(admin => ({
    title: 'Product Updated by Manager',
    message: `${managerName} updated the product "${productName}"`,
    type: 'product_edited' as const,
    userId: admin._id,
    relatedProductId: productId,
  }));
  
  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
  }
}

/**
 * Create notification for low stock alert
 */
export async function createLowStockNotification(
  productId: string,
  productName: string,
  currentStock: number,
  threshold: number
): Promise<void> {
  // Find admin and manager users
  const users = await User.find({ role: { $in: ['admin', 'manager'] } }).select('_id');
  
  const notifications = users.map(user => ({
    title: 'Low Stock Alert',
    message: `Product "${productName}" is running low! Current stock: ${currentStock}m, Threshold: ${threshold}m`,
    type: 'low_stock' as const,
    userId: user._id,
    relatedProductId: productId,
  }));
  
  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
  }
}

/**
 * Create notification for company verification approval
 */
export async function createCompanyVerifiedNotification(
  companyId: string,
  userId: mongoose.Types.ObjectId,
  companyName: string
): Promise<void> {
  const notification = new Notification({
    title: 'Company Verified',
    message: `Your company "${companyName}" has been verified and approved.`,
    type: 'company_verified',
    userId,
    relatedCompanyId: companyId,
  });
  await notification.save();
}

/**
 * Create notification for company verification rejection
 */
export async function createCompanyRejectedNotification(
  companyId: string,
  userId: mongoose.Types.ObjectId,
  companyName: string,
  reason: string
): Promise<void> {
  const notification = new Notification({
    title: 'Company Verification Rejected',
    message: `Your company "${companyName}" verification was rejected. Reason: ${reason}`,
    type: 'company_rejected',
    userId,
    relatedCompanyId: companyId,
  });
  await notification.save();
}

/**
 * Create notification for wholesale order approval
 */
export async function createOrderApprovedNotification(
  orderId: string,
  userId: mongoose.Types.ObjectId,
  orderTotal: number
): Promise<void> {
  const notification = new Notification({
    title: 'Order Approved',
    message: `Your wholesale order has been approved. Order Total: ₹${orderTotal.toLocaleString()}`,
    type: 'order_approved',
    userId,
    relatedOrderId: orderId,
  });
  await notification.save();
}

/**
 * Create notification for wholesale order rejection
 */
export async function createOrderRejectedNotification(
  orderId: string,
  userId: mongoose.Types.ObjectId,
  reason: string
): Promise<void> {
  const notification = new Notification({
    title: 'Order Rejected',
    message: `Your wholesale order has been rejected. Reason: ${reason}`,
    type: 'order_rejected',
    userId,
    relatedOrderId: orderId,
  });
  await notification.save();
}

/**
 * Create notification for admin when company is verified
 */
export async function notifyAdminCompanyVerified(
  companyId: string,
  companyName: string,
  verifiedBy: string
): Promise<void> {
  const admins = await User.find({ role: 'admin' }).select('_id');
  
  const notifications = admins.map(admin => ({
    title: 'Company Verified',
    message: `Company "${companyName}" has been verified by ${verifiedBy}.`,
    type: 'company_verified' as const,
    userId: admin._id,
    relatedCompanyId: companyId,
  }));
  
  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
  }
}

/**
 * Create notification for admin when wholesale order is approved
 */
export async function notifyAdminOrderApproved(
  orderId: string,
  orderTotal: number,
  companyName: string
): Promise<void> {
  const admins = await User.find({ role: 'admin' }).select('_id');
  
  const notifications = admins.map(admin => ({
    title: 'Wholesale Order Approved',
    message: `Wholesale order from "${companyName}" for ₹${orderTotal.toLocaleString()} has been approved and sent to accountant.`,
    type: 'order_approved' as const,
    userId: admin._id,
    relatedOrderId: orderId,
  }));
  
  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
  }
}

/**
 * Notify accountant when order is sent for invoicing
 */
export async function notifyAccountantOrderReady(
  orderId: string,
  orderTotal: number,
  companyName: string
): Promise<void> {
  const accountants = await User.find({ role: 'accountant' }).select('_id');
  
  const notifications = accountants.map(accountant => ({
    title: 'New Wholesale Order for Invoicing',
    message: `Wholesale order from "${companyName}" for ₹${orderTotal.toLocaleString()} is ready for invoicing.`,
    type: 'order_sent_to_accountant' as const,
    userId: accountant._id,
    relatedOrderId: orderId,
  }));
  
  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
  }
}

/**
 * Get all notifications for admin
 */
export async function getNotifications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    
    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    
    const response: ApiResponse = {
      success: true,
      data: notifications,
      timestamp: new Date().toISOString(),
    };
    
    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Get unread notification count
 */
export async function getUnreadCount(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    
    const count = await Notification.countDocuments({
      userId,
      isRead: false,
    });
    
    const response: ApiResponse = {
      success: true,
      data: { count },
      timestamp: new Date().toISOString(),
    };
    
    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Mark notification as read
 */
export async function markAsRead(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId },
      { $set: { isRead: true } },
      { new: true }
    );
    
    if (!notification) {
      throw new NotFoundError('Notification not found');
    }
    
    const response: ApiResponse = {
      success: true,
      data: notification,
      message: 'Notification marked as read',
      timestamp: new Date().toISOString(),
    };
    
    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Mark all notifications as read
 */
export async function markAllAsRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    
    await Notification.updateMany(
      { userId, isRead: false },
      { $set: { isRead: true } }
    );
    
    const response: ApiResponse = {
      success: true,
      message: 'All notifications marked as read',
      timestamp: new Date().toISOString(),
    };
    
    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a notification
 */
export async function deleteNotification(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      userId,
    });
    
    if (!notification) {
      throw new NotFoundError('Notification not found');
    }
    
    const response: ApiResponse = {
      success: true,
      message: 'Notification deleted',
      timestamp: new Date().toISOString(),
    };
    
    res.json(response);
  } catch (error) {
    next(error);
  }
}

