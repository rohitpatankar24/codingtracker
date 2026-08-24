require('express-async-errors');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const passport = require('./config/passport');
const authRoutes = require('./routes/auth.routes');
const groupRoutes = require('./routes/group.routes');
const messageRoutes = require('./routes/message.routes');
const platformRoutes = require('./routes/platform.routes');
const contestRoutes = require('./routes/contest.routes');
const { groupScopedRouter: challengeGroupRoutes, challengeScopedRouter: challengeRoutes } = require('./routes/challenge.routes');

function createApp() {
  const app = express();
  app.use(passport.initialize());

  app.use(
    helmet({
      crossOriginResourcePolicy: false,
    })
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (
          !origin ||
          origin === process.env.FRONTEND_URL ||
          origin.startsWith('chrome-extension://') ||
          origin.startsWith('moz-extension://')
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.use('/api/auth', authRoutes);
  app.use('/api/groups', groupRoutes);
  app.use('/api/groups', messageRoutes); // exposes /api/groups/:groupId/messages
  app.use('/api/groups', challengeGroupRoutes); // exposes /api/groups/:groupId/challenges
  app.use('/api/users', platformRoutes); // exposes /api/users/me/platforms/:platform
  app.use('/api/contests', contestRoutes);
  app.use('/api/challenges', challengeRoutes);

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

module.exports = createApp;
