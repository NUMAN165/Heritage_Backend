import { Request, Response } from 'express';
import { Review } from '../models/Review.js';
import { HeritageSite } from '../models/HeritageSite.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getReviews = asyncHandler(async (req: Request, res: Response) => {
  const { siteId } = req.query;

  const query: any = {};
  if (siteId) {
    query.site = siteId;
  }

  const reviews = await Review.find(query)
    .populate('user', 'firstName lastName avatar')
    .populate('site', 'name slug')
    .sort({ createdAt: -1 });

  return res.status(200).json(new ApiResponse(200, reviews, 'Reviews fetched successfully'));
});

export const createReview = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) throw new ApiError(401, 'Unauthorized');

  const { siteId, rating, comment } = req.body;

  if (!siteId || !rating || !comment) {
    throw new ApiError(400, 'siteId, rating (1-5), and comment are required');
  }

  const site = await HeritageSite.findById(siteId);
  if (!site) {
    throw new ApiError(404, 'Heritage site not found');
  }

  const userIdStr = String(user._id);

  const review = await Review.create({
    site: site._id,
    user: userIdStr,
    rating: Number(rating),
    comment,
  });

  // Update site average rating
  const siteReviews = await Review.find({ site: site._id });
  const avgRating =
    siteReviews.reduce((sum, r) => sum + r.rating, 0) / siteReviews.length;

  site.rating.avgRating = Math.round(avgRating * 10) / 10;
  site.rating.numReviews = siteReviews.length;
  await site.save();

  return res.status(201).json(new ApiResponse(201, review, 'Review created successfully'));
});

export const deleteReview = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const review = await Review.findByIdAndDelete(id);

  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  return res.status(200).json(new ApiResponse(200, {}, 'Review deleted successfully'));
});
