const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const User = require('../models/User');

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails && profile.emails[0] && profile.emails[0].value;
        if (!email) {
          return done(new Error('Google profile did not include an email address'));
        }

        let user = await User.findOne({ googleId: profile.id });

        if (!user) {
          user = await User.findOneAndUpdate(
            { email },
            {
              $setOnInsert: { email, name: profile.displayName || email.split('@')[0] },
              $set: {
                googleId: profile.id,
                avatarUrl: (profile.photos && profile.photos[0] && profile.photos[0].value) || null,
              },
            },
            { upsert: true, new: true }
          );
        }

        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

passport.serializeUser((user, done) => done(null, user._id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err);
  }
});

module.exports = passport;
