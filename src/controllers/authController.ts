import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateTokens, sendRefreshTokenCookie, clearAuthCookies } from '../services/authService.js';
import { env } from '../config/env.js';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { firstName, lastName, email, password, phone } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'User with this email already exists');
  }

  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    phone,
  });

  const userIdStr = String(user._id);
  const { accessToken, refreshToken } = generateTokens(userIdStr);
  user.refreshToken = refreshToken;
  await user.save();

  sendRefreshTokenCookie(res, refreshToken);

  const userObject: any = user.toObject();
  delete userObject.password;
  delete userObject.refreshToken;

  return res.status(201).json(
    new ApiResponse(201, { user: userObject, accessToken }, 'User registered successfully')
  );
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const userIdStr = String(user._id);
  const { accessToken, refreshToken } = generateTokens(userIdStr);
  user.refreshToken = refreshToken;
  await user.save();

  sendRefreshTokenCookie(res, refreshToken);

  const userObject: any = user.toObject();
  delete userObject.password;
  delete userObject.refreshToken;

  return res.status(200).json(
    new ApiResponse(200, { user: userObject, accessToken }, 'Login successful')
  );
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const incomingRefreshToken = req.cookies?.refreshToken || req.body.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, 'Refresh token missing');
  }

  try {
    const decoded = jwt.verify(incomingRefreshToken, env.JWT_REFRESH_SECRET) as { id: string };
    const user = await User.findById(decoded.id).select('+refreshToken');

    if (!user || user.refreshToken !== incomingRefreshToken) {
      throw new ApiError(401, 'Invalid or expired refresh token');
    }

    const userIdStr = String(user._id);
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(userIdStr);
    user.refreshToken = newRefreshToken;
    await user.save();

    sendRefreshTokenCookie(res, newRefreshToken);

    return res.status(200).json(
      new ApiResponse(200, { accessToken }, 'Access token refreshed successfully')
    );
  } catch (error) {
    throw new ApiError(401, 'Invalid refresh token');
  }
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, { $unset: { refreshToken: 1 } });
  }
  clearAuthCookies(res);
  return res.status(200).json(new ApiResponse(200, {}, 'Logged out successfully'));
});

export const getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authenticated');
  }
  return res.status(200).json(new ApiResponse(200, { user: req.user }, 'User fetched successfully'));
});
