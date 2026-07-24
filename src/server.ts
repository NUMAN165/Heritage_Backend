import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { configurePassport } from './config/passport.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { startBookingCleanupJob } from './jobs/cleanupJob.js';
import { seedDatabaseIfEmpty } from './utils/seedData.js';

import authRoutes from './routes/authRoutes.js';
import siteRoutes from './routes/siteRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';

const app = express();

// Security Middlewares
app.use(helmet());
app.use(
  cors({
    origin: [env.CLIENT_URL, 'http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
  })
);

// Request Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Passport OAuth Setup
configurePassport();
app.use(passport.initialize());

// Rate Limiting
app.use('/api', apiLimiter);

// Health Check
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
});

// API v1 Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/sites', siteRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/reviews', reviewRoutes);

// Global Error Handler
app.use(errorHandler);

// Connect DB & Start Server
const startServer = async () => {
  await connectDB();
  
  // Seed database with initial monuments and slots if empty
  await seedDatabaseIfEmpty();

  // Start background jobs
  startBookingCleanupJob();

  const PORT = parseInt(env.PORT, 10) || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Heritage Backend running on http://localhost:${PORT} [${env.NODE_ENV}]`);
  });
};

startServer();
