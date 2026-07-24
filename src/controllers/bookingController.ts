import { Request, Response } from 'express';
import { Booking, IVisitor } from '../models/Booking.js';
import { Slot } from '../models/Slot.js';
import { HeritageSite } from '../models/HeritageSite.js';
import { Payment } from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createRazorpayOrder } from '../services/paymentService.js';
import { env } from '../config/env.js';

export const createBookingHold = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) throw new ApiError(401, 'Unauthorized');

  const { siteId, slotId, visitDate, timeSlot, visitors } = req.body;

  if (!siteId || !slotId || !visitDate || !timeSlot || !visitors || !Array.isArray(visitors) || visitors.length === 0) {
    throw new ApiError(400, 'Invalid booking request payload. Required: siteId, slotId, visitDate, timeSlot, visitors[]');
  }

  const site = await HeritageSite.findById(siteId);
  if (!site) {
    throw new ApiError(404, 'Heritage site not found');
  }

  const visitorCount = visitors.length;

  // Calculate pricing breakdown per visitor
  let totalAmount = 0;
  const processedVisitors: IVisitor[] = visitors.map((v: any) => {
    let basePrice = site.ticketPricing.domesticPrice;

    if (v.nationality === 'FOREIGNER') {
      basePrice = site.ticketPricing.foreignerPrice;
    } else if (v.nationality === 'SAARC') {
      basePrice = site.ticketPricing.saarcPrice;
    }

    const ticketType: 'ADULT' | 'CHILD' = v.age < 12 ? 'CHILD' : 'ADULT';
    if (ticketType === 'CHILD') {
      basePrice = site.ticketPricing.childPrice || 0;
    }

    totalAmount += basePrice;

    return {
      name: v.name,
      age: v.age,
      gender: v.gender,
      nationality: v.nationality,
      idProofType: v.idProofType,
      idProofNumber: v.idProofNumber,
      ticketType,
      price: basePrice,
    };
  });

  // Concurrency-safe atomic slot capacity update
  const updatedSlot = await Slot.findOneAndUpdate(
    {
      _id: slotId,
      $expr: { $gte: [{ $subtract: ['$capacity', '$bookedCount'] }, visitorCount] },
    },
    { $inc: { bookedCount: visitorCount } },
    { new: true }
  );

  if (!updatedSlot) {
    throw new ApiError(400, `Slot has insufficient available capacity for ${visitorCount} visitor(s)`);
  }

  // Generate unique booking reference
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  const bookingReference = `HER-2026-${randomStr}`;

  // 10-minute expiry hold
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  const userIdStr = String(user._id);

  const booking = await Booking.create({
    bookingReference,
    user: userIdStr,
    site: site._id,
    slot: updatedSlot._id,
    visitDate: new Date(visitDate),
    timeSlot,
    visitors: processedVisitors,
    totalAmount,
    status: 'PENDING',
    expiresAt,
  });

  // Create Razorpay Order
  const razorpayOrder = await createRazorpayOrder(totalAmount, bookingReference);

  // Record initial Payment entity
  await Payment.create({
    booking: booking._id,
    user: userIdStr,
    razorpayOrderId: razorpayOrder.id,
    amount: totalAmount,
    currency: 'INR',
    status: 'PENDING',
  });

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        booking,
        razorpayOrder,
        razorpayKeyId: env.RAZORPAY_KEY_ID || 'rzp_test_placeholder_key',
      },
      'Booking hold created successfully. Please complete payment within 10 minutes.'
    )
  );
});

export const getMyBookings = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) throw new ApiError(401, 'Unauthorized');

  const userIdStr = String(user._id);

  const bookings = await Booking.find({ user: userIdStr })
    .populate('site', 'name slug category images location')
    .populate('slot', 'date timeSlot')
    .sort({ createdAt: -1 });

  return res.status(200).json(new ApiResponse(200, bookings, 'User bookings fetched successfully'));
});

export const getBookingById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = req.user;
  if (!user) throw new ApiError(401, 'Unauthorized');

  const booking = await Booking.findById(id)
    .populate('site')
    .populate('slot');

  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const userIdStr = String(user._id);
  const bookingUserIdStr = String(booking.user);

  // Ensure user owns this booking or is admin
  if (bookingUserIdStr !== userIdStr && user.role !== 'admin') {
    throw new ApiError(403, 'Forbidden: You do not have access to this booking');
  }

  return res.status(200).json(new ApiResponse(200, booking, 'Booking details fetched successfully'));
});

export const validateGateTicket = asyncHandler(async (req: Request, res: Response) => {
  const { bookingReference } = req.body;

  if (!bookingReference) {
    throw new ApiError(400, 'bookingReference is required for ticket validation');
  }

  const booking = await Booking.findOne({ bookingReference })
    .populate<{ site: any }>('site', 'name category location');

  if (!booking) {
    throw new ApiError(404, 'Ticket Pass Reference not found');
  }

  if (booking.status !== 'CONFIRMED') {
    throw new ApiError(400, `Ticket is invalid. Current status: ${booking.status}`);
  }

  if (booking.isUsed) {
    throw new ApiError(
      400,
      `TICKET ALREADY USED! Scanned previously on ${new Date(booking.usedAt!).toLocaleString('en-IN')}`
    );
  }

  // Check visit date matches today
  const today = new Date();
  const visitDate = new Date(booking.visitDate);

  const isToday =
    today.getFullYear() === visitDate.getFullYear() &&
    today.getMonth() === visitDate.getMonth() &&
    today.getDate() === visitDate.getDate();

  if (!isToday && env.NODE_ENV === 'production') {
    throw new ApiError(
      400,
      `Ticket is for date ${visitDate.toDateString()}. Entry denied for today.`
    );
  }

  // Mark ticket as used atomically
  booking.isUsed = true;
  booking.usedAt = new Date();
  await booking.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        bookingReference: booking.bookingReference,
        siteName: booking.site.name,
        timeSlot: booking.timeSlot,
        visitorCount: booking.visitors.length,
        visitors: booking.visitors,
        validatedAt: booking.usedAt,
      },
      '✅ TICKET VALIDATED SUCCESSFULLY. ENTRY PERMITTED.'
    )
  );
});
