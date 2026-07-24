import Razorpay from 'razorpay';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const getRazorpayInstance = () => {
  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID || 'rzp_test_placeholder_key',
    key_secret: env.RAZORPAY_KEY_SECRET || 'rzp_test_placeholder_secret',
  });
};

export const createRazorpayOrder = async (
  amountInINR: number,
  receiptId: string
) => {
  try {
    const razorpay = getRazorpayInstance();
    const options = {
      amount: Math.round(amountInINR * 100), // amount in paise
      currency: 'INR',
      receipt: receiptId,
    };

    const order = await razorpay.orders.create(options);
    return order;
  } catch (error) {
    // If test placeholder keys fail, provide mock order fallback for dev/testing
    if (env.NODE_ENV === 'development') {
      return {
        id: `order_mock_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        entity: 'order',
        amount: Math.round(amountInINR * 100),
        amount_paid: 0,
        amount_due: Math.round(amountInINR * 100),
        currency: 'INR',
        receipt: receiptId,
        status: 'created',
        created_at: Math.floor(Date.now() / 1000),
      };
    }
    throw new ApiError(500, `Razorpay Order Error: ${(error as Error).message}`);
  }
};

export const verifyRazorpaySignature = (
  orderId: string,
  paymentId: string,
  signature: string
): boolean => {
  // If mock order in development, allow verification
  if (orderId.startsWith('order_mock_') && env.NODE_ENV === 'development') {
    return true;
  }

  const secret = env.RAZORPAY_KEY_SECRET || 'rzp_test_placeholder_secret';
  const generatedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return generatedSignature === signature;
};
