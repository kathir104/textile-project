import { expect, describe, it } from 'vitest';
import { verifyRazorpaySignature } from '../services/paymentService.js';

// using known test values (from razorpay docs) to check signature verify
// example: payload = { razorpay_order_id: 'order_9A33XWu170gUtm', razorpay_payment_id: 'payment_9A33XWu170gUtm', razorpay_signature: 'valid_signature' }
// since we don't have real secret here, just test that function returns false for random values

describe('paymentService', () => {
  it('should return false for invalid signature', () => {
    const valid = verifyRazorpaySignature({
      razorpay_order_id: 'order_test',
      razorpay_payment_id: 'payment_test',
      razorpay_signature: 'wrong',
    });
    expect(valid).toBe(false);
  });
});
