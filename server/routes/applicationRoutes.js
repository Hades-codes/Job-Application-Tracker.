import express from 'express';
import {
  createApplication,
  deleteApplication,
  getApplicationById,
  getApplications,
  getApplicationStats,
  getUpcomingInterviews,
  updateApplication,
} from '../controllers/applicationController.js';

const router = express.Router();

// Aggregate and filtered collection routes must come before '/:id'
router.get('/stats', getApplicationStats);
router.get('/upcoming-interviews', getUpcomingInterviews);

router.route('/').get(getApplications).post(createApplication);

router
  .route('/:id')
  .get(getApplicationById)
  .put(updateApplication)
  .delete(deleteApplication);

export default router;
