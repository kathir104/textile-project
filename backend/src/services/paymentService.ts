import Razorpay from 'razorpay';
import crypto from 'crypto';
import { config } from '../config/index.js';

const razorpayInstance = new Razorpay({
  key_id: config.razorpay.key_id,
  key_secret: config.razorpay.key_secret,
});

export async function createRazorpayOrder(amount: number, currency = 'INR', receipt?: string) {
  // amount in paise
  const options = {
    amount: Math.round(amount * 100),
    currency,
    receipt: receipt || `rcpt_${Date.now()}`,
    payment_capture: 1,
  };
  return razorpayInstance.orders.create(options);
}

export function verifyRazorpaySignature(body: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): boolean {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  const generated_signature = crypto
    .createHmac('sha256', config.razorpay.key_secret)
    .update(razorpay_order_id + '|' + razorpay_payment_id)
    .digest('hex');

  return generated_signature === razorpay_signature;
}
