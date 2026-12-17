import express from 'express';
import {
  fetchAnalyticsOverview,
  fetchMonthlyPerformance,
  fetchSourcePerformance,
  fetchStatusDistribution,
  fetchWeeklyTrends,
} from '../controllers/analyticsController.js';

const router = express.Router();

router.get('/overview', fetchAnalyticsOverview);
router.get('/weekly-trends', fetchWeeklyTrends);
router.get('/monthly-performance', fetchMonthlyPerformance);
router.get('/status-distribution', fetchStatusDistribution);
router.get('/source-performance', fetchSourcePerformance);

export default router;
