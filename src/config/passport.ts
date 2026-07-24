import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { env } from './env.js';
import { User } from '../models/User.js';

export const configurePassport = (): void => {
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_CLIENT_ID !== 'mock_google_client_id') {
    passport.use(
      new GoogleStrategy(
        {
          clientID: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          callbackURL: env.GOOGLE_CALLBACK_URL,
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value;
            if (!email) {
              return done(new Error('No email found from Google profile'), false);
            }

            let user = await User.findOne({ $or: [{ googleId: profile.id }, { email }] });

            if (user) {
              if (!user.googleId) {
                user.googleId = profile.id;
                user.isEmailVerified = true;
                await user.save();
              }
              return done(null, user);
            }

            user = await User.create({
              googleId: profile.id,
              firstName: profile.name?.givenName || profile.displayName || 'Google',
              lastName: profile.name?.familyName || 'User',
              email: email,
              isEmailVerified: true,
              avatar: profile.photos?.[0]?.value,
            });

            return done(null, user);
          } catch (err) {
            return done(err as Error, false);
          }
        }
      )
    );
  }
};
