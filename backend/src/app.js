const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const { clientOrigins } = require('./config/env');
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

app.set('trust proxy', 1); // Render sits behind a proxy (needed for rate limiting)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: clientOrigins.includes('*')
      ? true
      : (origin, cb) => cb(null, !origin || clientOrigins.includes(origin)),
  })
);
app.use(compression());
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => res.json({ name: 'Social API', status: 'ok' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
