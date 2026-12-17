import express from 'express';
import mongoose from 'mongoose';

const router = express.Router();

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

router.get('/', (_req, res) => {
  const dbState = READY_STATES[mongoose.connection.readyState] || 'unknown';

  res.status(200).json({
    success: true,
    message: 'JobTrack API is running',
    environment: process.env.NODE_ENV || 'development',
    database: dbState,
    timestamp: new Date().toISOString(),
  });
});

export default router;
