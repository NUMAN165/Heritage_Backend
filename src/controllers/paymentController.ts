import { Request, Response } from 'express';
import { Payment } from '../models/Payment.js';
import { Booking } from '../models/Booking.js';
import { HeritageSite } from '../models/HeritageSite.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyRazorpaySignature } from '../services/paymentService.js';
import { generateQRCodeDataUrl } from '../services/qrService.js';
import { generateTicketPdfBuffer } from '../services/pdfService.js';
import { uploadBufferToCloudinary } from '../services/cloudinaryService.js';
import { sendTicketEmail } from '../services/emailService.js';

export const verifyPayment = asyncHandler(async (req: Request, res: Response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !bookingId) {
    throw new ApiError(400, 'Missing payment verification parameters');
  }

  const isValid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);

  if (!isValid) {
    throw new ApiError(400, 'Invalid payment signature');
  }

  const booking = await Booking.findById(bookingId).populate('site');
  if (!booking) {
    throw new ApiError(404, 'Associated booking not found');
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (payment) {
    payment.status = 'SUCCESS';
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    await payment.save();
  }

  // Update Booking Status
  booking.status = 'CONFIRMED';

  // Generate QR Code & PDF Ticket
  const qrDataUrl = await generateQRCodeDataUrl(booking.bookingReference);
  booking.qrCodeUrl = qrDataUrl;

  const pdfBuffer = await generateTicketPdfBuffer(booking, booking.site as any);
  const pdfUrl = await uploadBufferToCloudinary(
    pdfBuffer,
    'tickets',
    `ticket_${booking.bookingReference}`
  );
  booking.ticketPdfUrl = pdfUrl;

  await booking.save();

  // Trigger Email Dispatch
  const user = await User.findById(booking.user);
  if (user) {
    await sendTicketEmail(
      user.email,
      `${user.firstName} ${user.lastName}`,
      booking.bookingReference,
      (booking.site as any).name,
      pdfBuffer
    );
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        booking,
        ticketPdfUrl: booking.ticketPdfUrl,
        qrCodeUrl: booking.qrCodeUrl,
      },
      'Payment verified successfully. E-ticket issued!'
    )
  );
});

export const handleRazorpayWebhook = asyncHandler(async (req: Request, res: Response) => {
  const event = req.body;

  console.log(`🔔 [Razorpay Webhook] Received event: ${event.event}`);

  if (event.event === 'payment.captured') {
    const payload = event.payload.payment.entity;
    const orderId = payload.order_id;

    const payment = await Payment.findOne({ razorpayOrderId: orderId });
    if (payment && payment.status !== 'SUCCESS') {
      payment.status = 'SUCCESS';
      payment.razorpayPaymentId = payload.id;
      await payment.save();

      const booking = await Booking.findById(payment.booking).populate('site');
      if (booking && booking.status === 'PENDING') {
        booking.status = 'CONFIRMED';
        const pdfBuffer = await generateTicketPdfBuffer(booking, booking.site as any);
        const pdfUrl = await uploadBufferToCloudinary(
          pdfBuffer,
          'tickets',
          `ticket_${booking.bookingReference}`
        );
        booking.ticketPdfUrl = pdfUrl;
        await booking.save();
      }
    }
  }

  return res.status(200).json({ status: 'ok' });
});
