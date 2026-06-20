// Express app: middleware wiring + route mounting. No server.listen here.
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

import env from './config/env.js';
import routes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { ok } from './utils/apiResponse.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

// Core middleware
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
if (env.nodeEnv !== 'test') app.use(morgan('dev'));

// Serve uploaded files (dev local storage)
app.use('/uploads', express.static(path.join(__dirname, '..', env.storage.uploadDir)));

// Health check
app.get('/api/health', (req, res) => ok(res, { status: 'up', env: env.nodeEnv }, 'API healthy'));

// API routes
app.use('/api', routes);

// 404 + central error handler (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
