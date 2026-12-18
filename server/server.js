import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import connectDB from './config/db.js';
import healthRoutes from './routes/healthRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import { notFound } from './middleware/notFoundMiddleware.js';
import { errorHandler } from './middleware/errorMiddleware.js';
import { ApiError } from './utils/apiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serverEnv = dotenv.config({ path: path.resolve(__dirname, '.env') });
const rootEnv = dotenv.config({ path: path.resolve(__dirname, '../.env') });
if (!process.env.MONGO_URI?.trim()) {
  const fileMongoUri = serverEnv.parsed?.MONGO_URI || rootEnv.parsed?.MONGO_URI;
  if (fileMongoUri) {
    process.env.MONGO_URI = fileMongoUri;
  }
}

const app = express();

const normalizeOrigin = (url) => url.trim().replace(/\/+$/, '');

const envOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) =>
    normalizeOrigin(host.startsWith('http') ? host : `https://${host}`)
  );

const allowedOrigins = [
  ...envOrigins,
  ...vercelOrigins,
  ...(process.env.APP_URL ? [normalizeOrigin(process.env.APP_URL)] : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., curl, Postman, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, 'Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure MongoDB connection is ready when running as an imported Vercel Express service
app.use('/api', async (req, _res, next) => {
  try {
    await connectDB();
    return next();
  } catch (error) {
    if (req.path === '/health') {
      return next();
    }
    const message =
      error instanceof Error ? error.message : 'Database connection unavailable';
    return next(new ApiError(503, message));
  }
});

// API routes
app.use('/api/health', healthRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/analytics', analyticsRoutes);

// Centralized 404 and error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(
        `JobTrack server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
      );
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule && process.env.SKIP_SERVER_LISTEN !== 'true') {
  startServer();
}

export { startServer };
export default app;
