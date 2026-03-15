import { Request, Response, NextFunction } from 'express';
import { Payment } from '../models/Payment.js';
import { Order } from '../models/Order.js';
import { ApiResponse } from '../types/api.js';
import { NotFoundError } from '../errors/AppError.js';

import { createRazorpayOrder, verifyRazorpaySignature } from '../services/paymentService.js';

// create razorpay order and Payment document
export async function createPaymentOrder(
  req: Request<{}, {}, any>,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user!.userId;
    const { orderId, amount, currency = 'INR', method } = req.body;

    const order = await Order.findById(orderId);
    if (!order) throw new NotFoundError('Order not found');

    const razorpayOrder = await createRazorpayOrder(amount, currency, orderId);

    // save payment record with razorpay order id
    const payment = new Payment({
      user: userId,
      order: orderId,
      paymentId: razorpayOrder.id,
      amount,
      currency,
      method,
      status: 'pending',
    });
    await payment.save();

    // also attach to order for reference
    order.payment = payment._id;
    order.paymentId = razorpayOrder.id;
    order.paymentMethod = method;
    order.paymentStatus = 'pending';
    await order.save();

    const response: ApiResponse = {
      success: true,
      data: { razorpayOrder, payment },
      message: 'Payment order created',
      timestamp: new Date().toISOString(),
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

// verify signature from frontend
export async function verifyPayment(
  req: Request<{}, {}, any>,
  res: Response,
  next: NextFunction
) {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

    const valid = verifyRazorpaySignature({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });

    if (!valid) {
      return res.status(400).json({ success: false, message: 'Invalid signature' });
    }

    // mark payment paid
    const payment = await Payment.findOne({ paymentId: razorpay_order_id });
    if (!payment) throw new NotFoundError('Payment record not found');

    payment.status = 'paid';
    await payment.save();

    // update order
    const order = await Order.findById(payment.order);
    if (!order) throw new NotFoundError('Order not found');

    order.status = 'confirmed';
    order.paymentStatus = 'paid';
    order.amountPaid = payment.amount;
    order.paymentId = razorpay_payment_id;
    await order.save();

    // generate invoice through controller logic
    const { generateInvoice } = await import('./invoiceController.js');
    // simulate request object for invoice generation
    const fakeReq: any = { user: { userId: order.user.toString() }, body: { orderId: order._id.toString() } };
    const fakeRes: any = {
      status: () => ({ json: () => {} }),
      json: () => {},
    };
    try {
      await generateInvoice(fakeReq, fakeRes, () => {});
    } catch (e) {
      console.error('invoice generation error', e);
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

// webhook/callback from payment gateway to update status
export async function updatePaymentStatus(
  req: Request<{}, {}, any>,
  res: Response,
  next: NextFunction
) {
  try {
    const { payment_id, order_id, status } = req.body;
    // find payment record by razorpay order id or payment id
    const payment = await Payment.findOne({
      $or: [{ paymentId: order_id }, { paymentId: payment_id }],
    });
    if (payment) {
      payment.status = status;
      await payment.save();
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
