import Application, {
  APPLICATION_STATUSES,
  JOB_TYPES,
} from '../models/Application.js';
import { ApiError } from '../utils/apiError.js';

export const ALLOWED_ANALYTICS_RANGES = [
  '7d',
  '30d',
  '90d',
  '6m',
  'all',
  'custom',
];

const MIN_SOURCE_SAMPLE = 3;
const MAX_ZERO_FILL_WEEKS = 156;
const MAX_ZERO_FILL_MONTHS = 60;

// Single-status records count as having reached interview if they currently sit in
// Interview/Selected/Offer Received OR explicitly carry an interviewDate.
// Using one boolean predicate prevents double counting any application.
const REACHED_INTERVIEW_EXPR = {
  $or: [
    { $in: ['$status', ['Interview', 'Selected', 'Offer Received']] },
    { $ne: ['$interviewDate', null] },
  ],
};

const RECEIVED_OFFER_EXPR = {
  $eq: ['$status', 'Offer Received'],
};

const NORMALIZED_SOURCE_EXPR = {
  $cond: [
    {
      $or: [
        { $eq: ['$source', null] },
        { $eq: [{ $ifNull: ['$source', ''] }, ''] },
      ],
    },
    'Unknown',
    '$source',
  ],
};

const parseCalendarDateUtc = (value, fieldName, { endOfDay = false } = {}) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(400, `${fieldName} must be a valid date`);
  }
  const parsed = new Date(value.trim());
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, `${fieldName} must be a valid date`);
  }
  return new Date(
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
      endOfDay ? 23 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 999 : 0
    )
  );
};

export const parseAnalyticsDateRange = (query = {}) => {
  const hasStart =
    typeof query.startDate === 'string' && query.startDate.trim() !== '';
  const hasEnd =
    typeof query.endDate === 'string' && query.endDate.trim() !== '';

  let range =
    typeof query.range === 'string' && query.range.trim()
      ? query.range.trim().toLowerCase()
      : hasStart || hasEnd
        ? 'custom'
        : 'all';

  if (!ALLOWED_ANALYTICS_RANGES.includes(range)) {
    throw new ApiError(
      400,
      `Invalid range filter. Allowed: ${ALLOWED_ANALYTICS_RANGES.join(', ')}`
    );
  }

  if ((hasStart || hasEnd) && range === 'all') {
    range = 'custom';
  }

  const now = new Date();
  const todayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)
  );
  const todayEnd = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      23,
      59,
      59,
      999
    )
  );

  let start = null;
  let end = null;

  if (range === 'custom') {
    if (!hasStart && !hasEnd) {
      throw new ApiError(
        400,
        'Custom date range requires startDate or endDate'
      );
    }
    start = hasStart
      ? parseCalendarDateUtc(query.startDate, 'startDate', { endOfDay: false })
      : null;
    end = hasEnd
      ? parseCalendarDateUtc(query.endDate, 'endDate', { endOfDay: true })
      : null;
    if (start && end && start.getTime() > end.getTime()) {
      throw new ApiError(400, 'startDate cannot be after endDate');
    }
  } else if (range === '7d' || range === '30d' || range === '90d') {
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    start = new Date(todayStart);
    start.setUTCDate(start.getUTCDate() - (days - 1));
    end = todayEnd;
  } else if (range === '6m') {
    start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1, 0, 0, 0, 0)
    );
    end = todayEnd;
  }

  const matchFilter = {};
  if (start || end) {
    matchFilter.appliedDate = {
      ...(start ? { $gte: start } : {}),
      ...(end ? { $lte: end } : {}),
    };
  }

  return {
    range,
    start,
    end,
    matchFilter,
  };
};

const getUtcWeekStart = (dateValue) => {
  const d = new Date(dateValue);
  const utcMidnight = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0)
  );
  const dayOfWeek = utcMidnight.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  utcMidnight.setUTCDate(utcMidnight.getUTCDate() + diffToMonday);
  return utcMidnight;
};

const formatWeekLabel = (utcDate) =>
  utcDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

const formatMonthLabel = (ym) => {
  const [year, month] = ym.split('-');
  const d = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  if (Number.isNaN(d.getTime())) return ym;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const formatMonthShortUpper = (ym) => {
  const [year, month] = ym.split('-');
  const d = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  if (Number.isNaN(d.getTime())) return ym;
  return d
    .toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
    .toUpperCase();
};

const buildWeeklySeries = (rawWeeks, { start, end }) => {
  const byWeekKey = new Map();
  for (const row of rawWeeks) {
    if (!row._id) continue;
    const key = new Date(row._id).toISOString().slice(0, 10);
    byWeekKey.set(key, {
      weekStart: key,
      label: formatWeekLabel(new Date(row._id)),
      submitted: row.submitted || 0,
      interviews: row.interviews || 0,
      offers: row.offers || 0,
    });
  }

  if (byWeekKey.size === 0 && !start && !end) {
    return [];
  }

  const sortedKeys = Array.from(byWeekKey.keys()).sort();
  let cursor = start
    ? getUtcWeekStart(start)
    : sortedKeys.length > 0
      ? new Date(`${sortedKeys[0]}T00:00:00.000Z`)
      : getUtcWeekStart(end);
  const lastWeek = end
    ? getUtcWeekStart(end)
    : sortedKeys.length > 0
      ? getUtcWeekStart(
          Math.max(
            new Date(`${sortedKeys[sortedKeys.length - 1]}T00:00:00.000Z`).getTime(),
            Date.now()
          )
        )
      : getUtcWeekStart(start);

  const totalWeeksSpan = Math.round(
    (lastWeek.getTime() - cursor.getTime()) / (7 * 86400000)
  );

  if (totalWeeksSpan > MAX_ZERO_FILL_WEEKS) {
    cursor = new Date(lastWeek);
    cursor.setUTCDate(cursor.getUTCDate() - MAX_ZERO_FILL_WEEKS * 7);
  }

  const filled = [];
  const includedKeys = new Set();

  // Preserve any older non-zero buckets if dataset spans > 3 years
  for (const key of sortedKeys) {
    const dt = new Date(`${key}T00:00:00.000Z`);
    if (dt.getTime() < cursor.getTime()) {
      filled.push(byWeekKey.get(key));
      includedKeys.add(key);
    }
  }

  while (cursor.getTime() <= lastWeek.getTime()) {
    const key = cursor.toISOString().slice(0, 10);
    if (!includedKeys.has(key)) {
      filled.push(
        byWeekKey.get(key) || {
          weekStart: key,
          label: formatWeekLabel(cursor),
          submitted: 0,
          interviews: 0,
          offers: 0,
        }
      );
    }
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }

  return filled;
};

const computePctChange = (current, previous) => {
  if (!Number.isFinite(previous) || previous <= 0) return null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
};

const buildMonthlySeries = (rawMonths, { start, end }) => {
  const byMonthKey = new Map();
  for (const row of rawMonths) {
    if (!row._id) continue;
    byMonthKey.set(row._id, {
      month: row._id,
      label: formatMonthLabel(row._id),
      shortUpper: formatMonthShortUpper(row._id),
      submitted: row.submitted || 0,
      interviews: row.interviews || 0,
      offers: row.offers || 0,
    });
  }

  if (byMonthKey.size === 0 && !start && !end) {
    return [];
  }

  const sortedKeys = Array.from(byMonthKey.keys()).sort();
  const firstMonthStr = start
    ? start.toISOString().slice(0, 7)
    : sortedKeys[0] || end.toISOString().slice(0, 7);
  const lastMonthStr = end
    ? end.toISOString().slice(0, 7)
    : sortedKeys[sortedKeys.length - 1] || start.toISOString().slice(0, 7);

  const [sy, sm] = firstMonthStr.split('-').map(Number);
  const [ey, em] = lastMonthStr.split('-').map(Number);

  let cursor = new Date(Date.UTC(sy, sm - 1, 1));
  const endMonth = new Date(Date.UTC(ey, em - 1, 1));

  const monthsSpan =
    (endMonth.getUTCFullYear() - cursor.getUTCFullYear()) * 12 +
    (endMonth.getUTCMonth() - cursor.getUTCMonth());

  if (monthsSpan > MAX_ZERO_FILL_MONTHS) {
    cursor = new Date(
      Date.UTC(
        endMonth.getUTCFullYear(),
        endMonth.getUTCMonth() - MAX_ZERO_FILL_MONTHS,
        1
      )
    );
  }

  const series = [];
  const included = new Set();

  for (const key of sortedKeys) {
    const [ky, km] = key.split('-').map(Number);
    const dt = new Date(Date.UTC(ky, km - 1, 1));
    if (dt.getTime() < cursor.getTime()) {
      series.push(byMonthKey.get(key));
      included.add(key);
    }
  }

  while (cursor.getTime() <= endMonth.getTime()) {
    const key = `${cursor.getUTCFullYear()}-${String(
      cursor.getUTCMonth() + 1
    ).padStart(2, '0')}`;
    if (!included.has(key)) {
      series.push(
        byMonthKey.get(key) || {
          month: key,
          label: formatMonthLabel(key),
          shortUpper: formatMonthShortUpper(key),
          submitted: 0,
          interviews: 0,
          offers: 0,
        }
      );
    }
    cursor = new Date(
      Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1)
    );
  }

  return series.map((item, idx) => {
    const prev = idx > 0 ? series[idx - 1] : null;
    return {
      ...item,
      submittedChangePct: prev
        ? computePctChange(item.submitted, prev.submitted)
        : null,
      interviewsChangePct: prev
        ? computePctChange(item.interviews, prev.interviews)
        : null,
      offersChangePct: prev ? computePctChange(item.offers, prev.offers) : null,
    };
  });
};

const formatSourcePerformance = (rawSources) => {
  const mapped = rawSources.map((row) => {
    const applications = row.applications || 0;
    const interviews = row.interviews || 0;
    const offers = row.offers || 0;
    return {
      source: row._id || 'Unknown',
      applications,
      interviews,
      offers,
      interviewRate:
        applications > 0
          ? Number(((interviews / applications) * 100).toFixed(1))
          : 0,
      offerRate:
        applications > 0
          ? Number(((offers / applications) * 100).toFixed(1))
          : 0,
      interviewToOfferRate:
        interviews > 0
          ? Number(((offers / interviews) * 100).toFixed(1))
          : null,
    };
  });

  mapped.sort(
    (a, b) =>
      b.applications - a.applications ||
      b.interviewRate - a.interviewRate ||
      a.source.localeCompare(b.source)
  );

  const knownSources = mapped.filter(
    (item) => item.source !== 'Unknown' && item.applications > 0
  );
  const qualifiedSources = knownSources.filter(
    (item) => item.applications >= MIN_SOURCE_SAMPLE
  );
  const candidates =
    qualifiedSources.length > 0 ? qualifiedSources : knownSources;

  let strongestSource = null;
  if (candidates.length > 0) {
    const sortedBest = [...candidates].sort(
      (a, b) =>
        b.offerRate - a.offerRate ||
        b.interviewRate - a.interviewRate ||
        b.applications - a.applications ||
        a.source.localeCompare(b.source)
    );
    const best = sortedBest[0];
    strongestSource = {
      source: best.source,
      applications: best.applications,
      interviews: best.interviews,
      offers: best.offers,
      interviewRate: best.interviewRate,
      offerRate: best.offerRate,
      meetsMinSample: best.applications >= MIN_SOURCE_SAMPLE,
      minSampleThreshold: MIN_SOURCE_SAMPLE,
    };
  }

  return { sourcePerformance: mapped, strongestSource };
};

export const getAnalyticsOverview = async (query = {}) => {
  const { range, start, end, matchFilter } = parseAnalyticsDateRange(query);

  const [aggregated] = await Application.aggregate([
    ...(Object.keys(matchFilter).length > 0 ? [{ $match: matchFilter }] : []),
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalApplications: { $sum: 1 },
              reachedInterviewCount: {
                $sum: { $cond: [REACHED_INTERVIEW_EXPR, 1, 0] },
              },
              offerCount: {
                $sum: { $cond: [RECEIVED_OFFER_EXPR, 1, 0] },
              },
              selectedCount: {
                $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] },
              },
              rejectedCount: {
                $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] },
              },
              appliedCount: {
                $sum: { $cond: [{ $eq: ['$status', 'Applied'] }, 1, 0] },
              },
              interviewStageCount: {
                $sum: { $cond: [{ $eq: ['$status', 'Interview'] }, 1, 0] },
              },
            },
          },
        ],
        responseTime: [
          {
            $match: {
              appliedDate: { $type: 'date' },
              responseDate: { $type: 'date' },
            },
          },
          {
            $project: {
              appliedDay: {
                $dateTrunc: {
                  date: '$appliedDate',
                  unit: 'day',
                  timezone: 'UTC',
                },
              },
              responseDay: {
                $dateTrunc: {
                  date: '$responseDate',
                  unit: 'day',
                  timezone: 'UTC',
                },
              },
            },
          },
          {
            $match: {
              $expr: { $gte: ['$responseDay', '$appliedDay'] },
            },
          },
          {
            $group: {
              _id: null,
              avgDays: {
                $avg: {
                  $divide: [
                    { $subtract: ['$responseDay', '$appliedDay'] },
                    86400000,
                  ],
                },
              },
              sampleSize: { $sum: 1 },
            },
          },
        ],
        statusCounts: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
            },
          },
        ],
        jobTypeCounts: [
          {
            $group: {
              _id: '$jobType',
              count: { $sum: 1 },
            },
          },
        ],
        sourceCounts: [
          {
            $group: {
              _id: NORMALIZED_SOURCE_EXPR,
              applications: { $sum: 1 },
              interviews: {
                $sum: { $cond: [REACHED_INTERVIEW_EXPR, 1, 0] },
              },
              offers: {
                $sum: { $cond: [RECEIVED_OFFER_EXPR, 1, 0] },
              },
            },
          },
        ],
        weeklyCounts: [
          {
            $match: { appliedDate: { $type: 'date' } },
          },
          {
            $group: {
              _id: {
                $dateTrunc: {
                  date: '$appliedDate',
                  unit: 'week',
                  binSize: 1,
                  startOfWeek: 'monday',
                  timezone: 'UTC',
                },
              },
              submitted: { $sum: 1 },
              interviews: {
                $sum: { $cond: [REACHED_INTERVIEW_EXPR, 1, 0] },
              },
              offers: {
                $sum: { $cond: [RECEIVED_OFFER_EXPR, 1, 0] },
              },
            },
          },
          { $sort: { _id: 1 } },
        ],
        monthlyCounts: [
          {
            $match: { appliedDate: { $type: 'date' } },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m',
                  date: '$appliedDate',
                  timezone: 'UTC',
                },
              },
              submitted: { $sum: 1 },
              interviews: {
                $sum: { $cond: [REACHED_INTERVIEW_EXPR, 1, 0] },
              },
              offers: {
                $sum: { $cond: [RECEIVED_OFFER_EXPR, 1, 0] },
              },
            },
          },
          { $sort: { _id: 1 } },
        ],
      },
    },
  ]);

  const summaryRow = aggregated?.summary?.[0] || {};
  const totalApplications = summaryRow.totalApplications || 0;
  const reachedInterviewCount = summaryRow.reachedInterviewCount || 0;
  const offerCount = summaryRow.offerCount || 0;
  const selectedCount = summaryRow.selectedCount || 0;
  const rejectedCount = summaryRow.rejectedCount || 0;

  const applicationToInterviewRate =
    totalApplications > 0
      ? Number(((reachedInterviewCount / totalApplications) * 100).toFixed(1))
      : 0;

  // Return null when zero applications reached the interview stage so UI never confuses 0 interviews with 0% offer success.
  const interviewToOfferRate =
    reachedInterviewCount > 0
      ? Number(((offerCount / reachedInterviewCount) * 100).toFixed(1))
      : null;

  const offerRate =
    totalApplications > 0
      ? Number(((offerCount / totalApplications) * 100).toFixed(1))
      : 0;

  const responseRow = aggregated?.responseTime?.[0] || null;
  const responseTimeSampleSize = responseRow?.sampleSize || 0;
  const averageResponseTimeDays =
    responseTimeSampleSize > 0 && Number.isFinite(responseRow?.avgDays)
      ? Number(responseRow.avgDays.toFixed(1))
      : null;

  const statusMap = Object.fromEntries(
    APPLICATION_STATUSES.map((status) => [status, 0])
  );
  for (const row of aggregated?.statusCounts || []) {
    if (row._id in statusMap) {
      statusMap[row._id] = row.count;
    }
  }
  const statusDistribution = APPLICATION_STATUSES.map((status) => {
    const count = statusMap[status];
    return {
      status,
      count,
      percentage:
        totalApplications > 0
          ? Number(((count / totalApplications) * 100).toFixed(1))
          : 0,
    };
  });

  const jobTypeMap = Object.fromEntries(JOB_TYPES.map((type) => [type, 0]));
  for (const row of aggregated?.jobTypeCounts || []) {
    if (row._id in jobTypeMap) {
      jobTypeMap[row._id] = row.count;
    }
  }
  const jobTypeBreakdown = JOB_TYPES.map((jobType) => ({
    jobType,
    count: jobTypeMap[jobType],
  }));

  const { sourcePerformance, strongestSource } = formatSourcePerformance(
    aggregated?.sourceCounts || []
  );

  const weeklyTrends = buildWeeklySeries(aggregated?.weeklyCounts || [], {
    start,
    end,
  });
  const monthlyPerformance = buildMonthlySeries(
    aggregated?.monthlyCounts || [],
    { start, end }
  );

  return {
    filters: {
      range,
      startDate: start ? start.toISOString().slice(0, 10) : null,
      endDate: end ? end.toISOString().slice(0, 10) : null,
    },
    totalApplications,
    reachedInterviewCount,
    selectedCount,
    offerCount,
    rejectedCount,
    positiveOutcomes: selectedCount + offerCount,
    applicationToInterviewRate,
    interviewToOfferRate,
    offerRate,
    averageResponseTimeDays,
    responseTimeSampleSize,
    statusDistribution,
    jobTypeBreakdown,
    weeklyTrends,
    monthlyPerformance,
    sourcePerformance,
    strongestSource,
  };
};

export const getWeeklyTrends = async (query = {}) => {
  const overview = await getAnalyticsOverview(query);
  return {
    filters: overview.filters,
    totalApplications: overview.totalApplications,
    weeklyTrends: overview.weeklyTrends,
  };
};

export const getMonthlyPerformance = async (query = {}) => {
  const overview = await getAnalyticsOverview(query);
  return {
    filters: overview.filters,
    totalApplications: overview.totalApplications,
    monthlyPerformance: overview.monthlyPerformance,
  };
};

export const getStatusDistribution = async (query = {}) => {
  const overview = await getAnalyticsOverview(query);
  return {
    filters: overview.filters,
    totalApplications: overview.totalApplications,
    statusDistribution: overview.statusDistribution,
  };
};

export const getSourcePerformance = async (query = {}) => {
  const overview = await getAnalyticsOverview(query);
  return {
    filters: overview.filters,
    totalApplications: overview.totalApplications,
    sourcePerformance: overview.sourcePerformance,
    strongestSource: overview.strongestSource,
  };
};
