import { Router } from 'express';
import { z } from 'zod';
import passport from 'passport';
import { register, login, refreshToken, logout, getCurrentUser } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { generateTokens, sendRefreshTokenCookie } from '../services/authService.js';
import { env } from '../config/env.js';

const router = Router();

const registerSchema = z.object({
  body: z.object({
    firstName: z.string().min(2, 'First name must be at least 2 characters'),
    lastName: z.string().min(2, 'Last name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    phone: z.string().optional(),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh-token', authLimiter, refreshToken);
router.post('/logout', protect, logout);
router.get('/me', protect, getCurrentUser);

// Google OAuth Routes
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${env.CLIENT_URL}/login?error=oauth_failed` }),
  (req: any, res) => {
    const user = req.user;
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user._id.toString());
    user.refreshToken = newRefreshToken;
    user.save();

    sendRefreshTokenCookie(res, newRefreshToken);
    res.redirect(`${env.CLIENT_URL}/oauth-success?token=${accessToken}`);
  }
);

export default router;
