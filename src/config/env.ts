import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  MONGO_URI: z.string().default('mongodb://localhost:27017/heritage_db'),
  JWT_ACCESS_SECRET: z.string().default('heritage_jwt_access_secret_super_key_2026_dev'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().default('heritage_jwt_refresh_secret_super_key_2026_dev'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  GOOGLE_CLIENT_ID: z.string().optional().default('mock_google_client_id'),
  GOOGLE_CLIENT_SECRET: z.string().optional().default('mock_google_client_secret'),
  GOOGLE_CALLBACK_URL: z.string().optional().default('http://localhost:5000/api/v1/auth/google/callback'),
  RAZORPAY_KEY_ID: z.string().optional().default('rzp_test_placeholder_key'),
  RAZORPAY_KEY_SECRET: z.string().optional().default('rzp_test_placeholder_secret'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default('placeholder'),
  CLOUDINARY_API_KEY: z.string().optional().default('placeholder'),
  CLOUDINARY_API_SECRET: z.string().optional().default('placeholder'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid Environment Variables:', parsedEnv.error.format());
  process.exit(1);
}

export const env = parsedEnv.data;
