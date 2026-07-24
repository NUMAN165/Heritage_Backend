import { Request, Response } from 'express';
import { HeritageSite } from '../models/HeritageSite.js';
import { Slot } from '../models/Slot.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateSlotsForSite } from '../services/slotService.js';

export const getSites = asyncHandler(async (req: Request, res: Response) => {
  const { category, search, state, isFeatured } = req.query;

  const query: any = {};

  if (category) {
    query.category = category;
  }

  if (state) {
    query['location.state'] = new RegExp(state as string, 'i');
  }

  if (isFeatured === 'true') {
    query.isFeatured = true;
  }

  if (search) {
    query.$or = [
      { name: new RegExp(search as string, 'i') },
      { 'location.city': new RegExp(search as string, 'i') },
      { 'location.state': new RegExp(search as string, 'i') },
      { description: new RegExp(search as string, 'i') },
    ];
  }

  const sites = await HeritageSite.find(query).sort({ createdAt: -1 });

  return res.status(200).json(new ApiResponse(200, sites, 'Sites fetched successfully'));
});

export const getSiteBySlug = asyncHandler(async (req: Request, res: Response) => {
  const { slug } = req.params;
  const site = await HeritageSite.findOne({ slug });

  if (!site) {
    throw new ApiError(404, 'Heritage site not found');
  }

  return res.status(200).json(new ApiResponse(200, site, 'Site details fetched successfully'));
});

export const createSite = asyncHandler(async (req: Request, res: Response) => {
  const siteData = req.body;

  const existing = await HeritageSite.findOne({ slug: siteData.slug });
  if (existing) {
    throw new ApiError(409, 'Site with this slug already exists');
  }

  const site = await HeritageSite.create(siteData);
  return res.status(201).json(new ApiResponse(201, site, 'Heritage site created successfully'));
});

export const updateSite = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const siteData = req.body;

  const site = await HeritageSite.findByIdAndUpdate(id, siteData, { new: true, runValidators: true });
  if (!site) {
    throw new ApiError(404, 'Heritage Site not found');
  }

  return res.status(200).json(new ApiResponse(200, site, 'Heritage Site updated successfully'));
});

export const deleteSite = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const site = await HeritageSite.findByIdAndDelete(id);
  if (!site) {
    throw new ApiError(404, 'Heritage Site not found');
  }

  return res.status(200).json(new ApiResponse(200, {}, 'Heritage Site deleted successfully'));
});

// Slot Controllers
export const getAvailableSlots = asyncHandler(async (req: Request, res: Response) => {
  const { siteId } = req.params;
  const { date } = req.query;

  if (!date || typeof date !== 'string') {
    throw new ApiError(400, 'Query parameter "date" (YYYY-MM-DD) is required as a string');
  }

  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);

  const slots = await Slot.find({
    site: siteId,
    date: targetDate,
  });

  const formattedSlots = slots.map((slot) => ({
    _id: slot._id,
    site: slot.site,
    date: slot.date,
    timeSlot: slot.timeSlot,
    capacity: slot.capacity,
    bookedCount: slot.bookedCount,
    availableCount: Math.max(0, slot.capacity - slot.bookedCount),
  }));

  return res.status(200).json(new ApiResponse(200, formattedSlots, 'Available slots fetched successfully'));
});

export const batchGenerateSlots = asyncHandler(async (req: Request, res: Response) => {
  const siteId = String(req.params.siteId);
  const { startDate, endDate, capacity } = req.body;

  if (!startDate || !endDate) {
    throw new ApiError(400, 'startDate and endDate are required');
  }

  const slots = await generateSlotsForSite(
    siteId,
    String(startDate),
    String(endDate),
    capacity ? Number(capacity) : undefined
  );

  return res.status(201).json(
    new ApiResponse(201, { count: slots.length, slots }, 'Slots generated successfully')
  );
});
