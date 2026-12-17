import Application, {
  APPLICATION_STATUSES,
  JOB_TYPES,
} from '../models/Application.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertChronologicalResponseDate,
  escapeRegex,
  pickApplicationPayload,
  validateObjectId,
} from '../utils/applicationValidation.js';

const ALLOWED_SORT_FIELDS = ['appliedDate', 'createdAt'];

// @desc    Get all job applications with search, filters, sorting, and pagination
// @route   GET /api/applications
export const getApplications = asyncHandler(async (req, res) => {
  const {
    search = '',
    status,
    jobType,
    sort = '-appliedDate',
    order,
    page = '1',
    limit = '10',
  } = req.query;

  const filter = {};

  if (typeof search === 'string' && search.trim()) {
    const safeSearch = escapeRegex(search.trim());
    filter.$or = [
      { company: { $regex: safeSearch, $options: 'i' } },
      { position: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  if (typeof status === 'string' && status.trim() && status !== 'All') {
    if (!APPLICATION_STATUSES.includes(status.trim())) {
      throw new ApiError(
        400,
        `Invalid status filter. Allowed: ${APPLICATION_STATUSES.join(', ')}`
      );
    }
    filter.status = status.trim();
  }

  if (typeof jobType === 'string' && jobType.trim() && jobType !== 'All') {
    if (!JOB_TYPES.includes(jobType.trim())) {
      throw new ApiError(
        400,
        `Invalid jobType filter. Allowed: ${JOB_TYPES.join(', ')}`
      );
    }
    filter.jobType = jobType.trim();
  }

  // Parse sort & order safely (e.g., sort=-appliedDate, sort=appliedDate, or sort=appliedDate&order=desc)
  let sortField = String(sort).trim() || '-appliedDate';
  let sortDirection = 1;

  if (sortField.startsWith('-')) {
    sortField = sortField.slice(1);
    sortDirection = -1;
  } else if (sortField.startsWith('+')) {
    sortField = sortField.slice(1);
    sortDirection = 1;
  } else if (typeof order === 'string') {
    const normalizedOrder = order.trim().toLowerCase();
    if (normalizedOrder === 'asc') {
      sortDirection = 1;
    } else if (normalizedOrder === 'desc') {
      sortDirection = -1;
    } else {
      throw new ApiError(400, 'Invalid sort order. Allowed: asc, desc');
    }
  }

  if (!ALLOWED_SORT_FIELDS.includes(sortField)) {
    throw new ApiError(
      400,
      `Invalid sort field. Allowed: ${ALLOWED_SORT_FIELDS.join(', ')}`
    );
  }

  const pageNumber = Math.max(1, Number.parseInt(String(page), 10) || 1);
  const limitNumber = Math.min(
    100,
    Math.max(1, Number.parseInt(String(limit), 10) || 10)
  );
  const skip = (pageNumber - 1) * limitNumber;

  const sortOptions = {
    [sortField]: sortDirection,
    ...(sortField !== 'createdAt' && { createdAt: -1 }),
  };

  const [applications, total] = await Promise.all([
    Application.find(filter).sort(sortOptions).skip(skip).limit(limitNumber),
    Application.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    count: applications.length,
    total,
    page: pageNumber,
    totalPages: Math.ceil(total / limitNumber) || 1,
    limit: limitNumber,
    data: applications,
  });
});

// @desc    Get single job application by ID
// @route   GET /api/applications/:id
export const getApplicationById = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id);

  const application = await Application.findById(req.params.id);

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  res.status(200).json({
    success: true,
    data: application,
  });
});

// @desc    Create a new job application
// @route   POST /api/applications
export const createApplication = asyncHandler(async (req, res) => {
  const payload = pickApplicationPayload(req.body, { isUpdate: false });

  const application = await Application.create(payload);

  res.status(201).json({
    success: true,
    message: 'Application created successfully',
    data: application,
  });
});

// @desc    Update an existing job application
// @route   PUT /api/applications/:id
export const updateApplication = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id);

  const payload = pickApplicationPayload(req.body, { isUpdate: true });

  if ('appliedDate' in payload || 'responseDate' in payload) {
    const existing = await Application.findById(req.params.id).select(
      'appliedDate responseDate'
    );
    if (!existing) {
      throw new ApiError(404, 'Application not found');
    }
    const nextAppliedDate =
      'appliedDate' in payload ? payload.appliedDate : existing.appliedDate;
    const nextResponseDate =
      'responseDate' in payload ? payload.responseDate : existing.responseDate;
    assertChronologicalResponseDate(nextAppliedDate, nextResponseDate);
  }

  const application = await Application.findByIdAndUpdate(
    req.params.id,
    payload,
    {
      returnDocument: 'after',
      runValidators: true,
    }
  );

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  res.status(200).json({
    success: true,
    message: 'Application updated successfully',
    data: application,
  });
});

// @desc    Delete a job application
// @route   DELETE /api/applications/:id
export const deleteApplication = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id);

  const application = await Application.findByIdAndDelete(req.params.id);

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  res.status(200).json({
    success: true,
    message: 'Application deleted successfully',
    data: { id: application._id },
  });
});

// @desc    Get aggregated application statistics (supports optional ?range=30d|90d|all)
// @route   GET /api/applications/stats
export const getApplicationStats = asyncHandler(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const rawRange =
    typeof req.query.range === 'string'
      ? req.query.range.trim().toLowerCase()
      : 'all';

  if (!['30d', '90d', 'all'].includes(rawRange)) {
    throw new ApiError(400, 'Invalid range filter. Allowed: 30d, 90d, all');
  }

  const baseMatch = {};
  if (rawRange === '30d' || rawRange === '90d') {
    const days = rawRange === '30d' ? 30 : 90;
    const cutoff = new Date(startOfToday);
    cutoff.setUTCDate(cutoff.getUTCDate() - (days - 1));
    baseMatch.appliedDate = { $gte: cutoff };
  }

  const [
    totalApplications,
    statusCountsRaw,
    jobTypeCountsRaw,
    monthlyActivityRaw,
    scheduledInterviewsCount,
    upcomingInterviewsCount,
  ] = await Promise.all([
    Application.countDocuments(baseMatch),
    Application.aggregate([
      ...(Object.keys(baseMatch).length > 0 ? [{ $match: baseMatch }] : []),
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      ...(Object.keys(baseMatch).length > 0 ? [{ $match: baseMatch }] : []),
      { $group: { _id: '$jobType', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      {
        $match: {
          ...baseMatch,
          appliedDate: baseMatch.appliedDate
            ? { $ne: null, ...baseMatch.appliedDate }
            : { $ne: null },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$appliedDate' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Application.countDocuments({
      ...baseMatch,
      $or: [
        { status: { $in: ['Interview', 'Selected', 'Offer Received'] } },
        { interviewDate: { $ne: null } },
      ],
    }),
    Application.countDocuments({
      ...baseMatch,
      interviewDate: { $ne: null, $gte: startOfToday },
      status: { $ne: 'Rejected' },
    }),
  ]);

  const byStatus = Object.fromEntries(
    APPLICATION_STATUSES.map((status) => [status, 0])
  );
  for (const row of statusCountsRaw) {
    if (row._id in byStatus) {
      byStatus[row._id] = row.count;
    }
  }

  const byJobType = Object.fromEntries(JOB_TYPES.map((type) => [type, 0]));
  for (const row of jobTypeCountsRaw) {
    if (row._id in byJobType) {
      byJobType[row._id] = row.count;
    }
  }

  const statusBreakdown = APPLICATION_STATUSES.map((status) => ({
    status,
    count: byStatus[status],
  }));

  const jobTypeBreakdown = JOB_TYPES.map((jobType) => ({
    jobType,
    count: byJobType[jobType],
  }));

  const monthlyActivity = monthlyActivityRaw.map((row) => ({
    month: row._id,
    count: row.count,
  }));

  const selectedCount = byStatus.Selected;
  const offerCount = byStatus['Offer Received'];
  const positiveOutcomes = selectedCount + offerCount;

  const interviewRate =
    totalApplications > 0
      ? Number(((scheduledInterviewsCount / totalApplications) * 100).toFixed(1))
      : 0;

  const offerRate =
    totalApplications > 0
      ? Number(((offerCount / totalApplications) * 100).toFixed(1))
      : 0;

  res.status(200).json({
    success: true,
    data: {
      totalApplications,
      byStatus,
      byJobType,
      statusBreakdown,
      jobTypeBreakdown,
      monthlyActivity,
      interviewAndOfferStats: {
        interviewStageCount: byStatus.Interview,
        scheduledInterviewsCount,
        upcomingInterviewsCount,
        selectedCount,
        offerCount,
        positiveOutcomes,
        interviewRate,
        offerRate,
      },
    },
  });
});

// @desc    Get upcoming scheduled interviews sorted by interviewDate
// @route   GET /api/applications/upcoming-interviews
export const getUpcomingInterviews = asyncHandler(async (_req, res) => {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const interviews = await Application.find({
    interviewDate: { $ne: null, $gte: startOfToday },
    status: { $ne: 'Rejected' },
  }).sort({ interviewDate: 1 });

  res.status(200).json({
    success: true,
    count: interviews.length,
    data: interviews,
  });
});
