import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import apiRouter from './routes/api.js';
import { seedProductsIfEmpty } from './seed/seedProducts.js';
import { setMongoActive } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/neha_doodles';

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : '*';

const corsOptions = {
  origin: corsOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-passcode']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(
  express.json({
    limit: '15mb',
    verify: (req, _res, buf) => {
      if (req.originalUrl.includes('/webhook')) {
        req.rawBody = buf.toString('utf8');
      }
    }
  })
);

app.use('/api', apiRouter);

app.get('/health', (_req, res) => {
  res.redirect(307, '/api/health');
});

// Serve built React app in production if client/dist exists
const clientDistDir = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({ ok: true, service: 'ChhabiKatha API', health: '/api/health' });
  });
}

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  const message = err?.error?.description || err?.message || 'Something went wrong on our end.';
  res.status(err?.statusCode || 500).json({ error: message });
});

async function start() {
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 2500 });
    setMongoActive(true);
    await seedProductsIfEmpty();
    console.log(`Connected to MongoDB at ${MONGO_URI}`);
  } catch (err) {
    setMongoActive(false);
    console.warn(`MongoDB unavailable (${err.message}); using local JSON fallback store.`);
  }

  app.listen(PORT, () => {
    console.log(`ChhabiKatha MERN server listening on http://localhost:${PORT}`);
  });
}

start();
