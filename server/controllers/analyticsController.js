import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getAnalyticsOverview,
  getMonthlyPerformance,
  getSourcePerformance,
  getStatusDistribution,
  getWeeklyTrends,
} from '../services/analyticsService.js';

// @desc    Get unified Smart Application Insights overview
// @route   GET /api/analytics/overview
export const fetchAnalyticsOverview = asyncHandler(async (req, res) => {
  const data = await getAnalyticsOverview(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

// @desc    Get weekly application submission & interview trends
// @route   GET /api/analytics/weekly-trends
export const fetchWeeklyTrends = asyncHandler(async (req, res) => {
  const data = await getWeeklyTrends(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

// @desc    Get monthly application activity & outcome comparison
// @route   GET /api/analytics/monthly-performance
export const fetchMonthlyPerformance = asyncHandler(async (req, res) => {
  const data = await getMonthlyPerformance(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

// @desc    Get application status distribution with percentages
// @route   GET /api/analytics/status-distribution
export const fetchStatusDistribution = asyncHandler(async (req, res) => {
  const data = await getStatusDistribution(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

// @desc    Get job source performance and strongest source ranking
// @route   GET /api/analytics/source-performance
export const fetchSourcePerformance = asyncHandler(async (req, res) => {
  const data = await getSourcePerformance(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});
