import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import healthRoutes from './server/routes/healthRoutes.js';
import connectDB from './server/config/db.js';
import { notFound } from './server/middleware/notFoundMiddleware.js';
import { errorHandler } from './server/middleware/errorMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startPreviewServer() {
  if (process.env.MONGO_URI) {
    try {
      await connectDB();
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`Preview MongoDB connection skipped: ${msg}`);
    }
  }

  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Mount JobTrack backend API routes
  app.use('/api/health', healthRoutes);
  app.use('/api', notFound);

  const clientRoot = path.resolve(__dirname, 'client');
  const distDir = path.resolve(__dirname, 'dist');

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      root: clientRoot,
      configFile: false,
      plugins: [react(), tailwindcss()],
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandler);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JobTrack preview server running on http://0.0.0.0:${PORT}`);
  });
}

startPreviewServer();
