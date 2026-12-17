import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Application from '../models/Application.js';
import app from '../server.js';
import { getAnalyticsOverview } from '../services/analyticsService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serverEnv = dotenv.config({ path: path.resolve(__dirname, '../.env') });
const rootEnv = dotenv.config({ path: path.resolve(__dirname, '../../.env') });
if (!process.env.MONGO_URI?.trim()) {
  const fileMongoUri = serverEnv.parsed?.MONGO_URI || rootEnv.parsed?.MONGO_URI;
  if (fileMongoUri) {
    process.env.MONGO_URI = fileMongoUri;
  }
}

let server;
let baseUrl;
const createdIds = [];

const requestJson = async (pathname, options = {}) => {
  const res = await fetch(`${baseUrl}${pathname}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
};

const createTrackedApp = async (payload) => {
  const res = await requestJson('/api/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (res.status === 201 && res.body?.data?._id) {
    createdIds.push(res.body.data._id);
  }
  return res;
};

describe('Smart Application Insights & Analytics API Suite', () => {
  before(async () => {
    await connectDB();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdIds.length > 0) {
      await Application.deleteMany({ _id: { $in: createdIds } });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  it('handles zero matching applications gracefully without fabricating metrics', async () => {
    // 1. Unit verification against a completely empty aggregation response (range=all)
    const originalAggregate = Application.aggregate;
    Application.aggregate = async () => [
      {
        summary: [],
        responseTime: [],
        statusCounts: [],
        jobTypeCounts: [],
        sourceCounts: [],
        weeklyCounts: [],
        monthlyCounts: [],
      },
    ];

    try {
      const emptyAll = await getAnalyticsOverview({ range: 'all' });
      assert.equal(emptyAll.totalApplications, 0);
      assert.equal(emptyAll.reachedInterviewCount, 0);
      assert.equal(emptyAll.applicationToInterviewRate, 0);
      assert.equal(emptyAll.interviewToOfferRate, null);
      assert.equal(emptyAll.averageResponseTimeDays, null);
      assert.equal(emptyAll.responseTimeSampleSize, 0);
      assert.deepEqual(emptyAll.weeklyTrends, []);
      assert.deepEqual(emptyAll.monthlyPerformance, []);
      assert.deepEqual(emptyAll.sourcePerformance, []);
      assert.equal(emptyAll.strongestSource, null);
      assert.equal(emptyAll.statusDistribution.length, 5);
      assert.ok(emptyAll.statusDistribution.every((item) => item.count === 0));
    } finally {
      Application.aggregate = originalAggregate;
    }

    // 2. Integration verification over an empty custom date window
    const { status, body } = await requestJson(
      '/api/analytics/overview?range=custom&startDate=1990-01-01&endDate=1990-01-02'
    );
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.totalApplications, 0);
    assert.equal(body.data.interviewToOfferRate, null);
    assert.equal(body.data.averageResponseTimeDays, null);
    assert.equal(body.data.strongestSource, null);
  });

  it('validates source, responseDate chronology, and analytics date-range query params', async () => {
    const marker = `__analytics_val_${Date.now()}`;

    // Invalid job source
    const badSource = await createTrackedApp({
      company: `${marker}_BadSource`,
      position: 'Intern',
      source: 'Twitter',
    });
    assert.equal(badSource.status, 400);

    // Invalid responseDate format
    const badRespDate = await createTrackedApp({
      company: `${marker}_BadDate`,
      position: 'Intern',
      appliedDate: '2026-05-10',
      responseDate: 'not-a-date',
    });
    assert.equal(badRespDate.status, 400);

    // responseDate earlier than appliedDate rejected on POST
    const reversedDates = await createTrackedApp({
      company: `${marker}_Reversed`,
      position: 'Intern',
      appliedDate: '2026-05-10',
      responseDate: '2026-05-09',
    });
    assert.equal(reversedDates.status, 400);

    // Same-day responseDate allowed even when appliedDate is later in the UTC day
    const validDoc = await createTrackedApp({
      company: `${marker}_Valid`,
      position: 'Backend Intern',
      source: 'LinkedIn',
      appliedDate: '2026-05-10T18:30:00.000Z',
      responseDate: '2026-05-10',
    });
    assert.equal(validDoc.status, 201);
    const id = validDoc.body.data._id;
    assert.equal(validDoc.body.data.source, 'LinkedIn');

    // Partial PUT rejecting responseDate < existing appliedDate
    const badPutResp = await requestJson(`/api/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ responseDate: '2026-05-08' }),
    });
    assert.equal(badPutResp.status, 400);

    // Partial PUT rejecting appliedDate > existing responseDate
    const badPutApplied = await requestJson(`/api/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ appliedDate: '2026-05-12' }),
    });
    assert.equal(badPutApplied.status, 400);

    // Clearing optional fields succeeds
    const clearFields = await requestJson(`/api/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ responseDate: null, source: '' }),
    });
    assert.equal(clearFields.status, 200);
    assert.equal(clearFields.body.data.responseDate, null);
    assert.equal(clearFields.body.data.source, '');

    // Analytics endpoint query validation
    assert.equal((await requestJson('/api/analytics/overview?range=bogus')).status, 400);
    assert.equal((await requestJson('/api/analytics/overview?range=custom')).status, 400);
    assert.equal(
      (await requestJson('/api/analytics/overview?startDate=2026-03-10&endDate=2026-03-01')).status,
      400
    );
    assert.equal(
      (await requestJson('/api/analytics/weekly-trends?startDate=invalid-date')).status,
      400
    );
  });

  it('handles a single application with missing source and missing responseDate', async () => {
    const marker = `__analytics_single_${Date.now()}`;
    const created = await createTrackedApp({
      company: `${marker}_Solo`,
      position: 'Frontend Intern',
      status: 'Applied',
      appliedDate: '1994-05-15',
    });
    assert.equal(created.status, 201);

    const { status, body } = await requestJson(
      '/api/analytics/overview?range=custom&startDate=1994-05-01&endDate=1994-05-31'
    );
    assert.equal(status, 200);
    const data = body.data;
    assert.equal(data.totalApplications, 1);
    assert.equal(data.reachedInterviewCount, 0);
    assert.equal(data.applicationToInterviewRate, 0);
    assert.equal(data.interviewToOfferRate, null);
    assert.equal(data.averageResponseTimeDays, null);
    assert.equal(data.responseTimeSampleSize, 0);
    assert.equal(data.sourcePerformance.length, 1);
    assert.equal(data.sourcePerformance[0].source, 'Unknown');
    assert.equal(data.sourcePerformance[0].applications, 1);
    assert.equal(data.strongestSource, null);
    assert.equal(data.monthlyPerformance.length, 1);
    assert.equal(data.monthlyPerformance[0].month, '1994-05');
    assert.equal(data.monthlyPerformance[0].submitted, 1);
  });

  it('computes multi-status conversions without double-counting, response latency, source stats, and weekly/monthly zero-filled timelines', async () => {
    const marker = `__analytics_multi_${Date.now()}`;

    const fixtures = [
      // 1998-01-05 (Mon): Applied, no source -> Unknown, no responseDate
      {
        company: `${marker}_1`,
        position: 'SWE Intern',
        status: 'Applied',
        jobType: 'Internship',
        appliedDate: '1998-01-05',
      },
      // 1998-01-08 (Thu, same week): Applied + interviewDate -> counts ONCE toward interviews; response time = 2 days
      {
        company: `${marker}_2`,
        position: 'Backend Intern',
        status: 'Applied',
        jobType: 'Internship',
        source: 'LinkedIn',
        appliedDate: '1998-01-08T15:00:00.000Z',
        responseDate: '1998-01-10',
        interviewDate: '1998-01-20',
      },
      // Week of 1998-01-12 intentionally empty to test weekly zero-filling
      // 1998-01-19 (Mon): Interview, response time = 6 days
      {
        company: `${marker}_3`,
        position: 'Full-Stack Developer',
        status: 'Interview',
        jobType: 'Full-time',
        source: 'LinkedIn',
        appliedDate: '1998-01-19',
        responseDate: '1998-01-25',
        interviewDate: '1998-01-28',
      },
      // 1998-01-21 (Wed, same week): Selected without interviewDate -> counts ONCE toward interviews; response time = 0 days (same day)
      {
        company: `${marker}_4`,
        position: 'Cloud Intern',
        status: 'Selected',
        jobType: 'Internship',
        source: 'LinkedIn',
        appliedDate: '1998-01-21T20:00:00.000Z',
        responseDate: '1998-01-21',
      },
      // Month 1998-02 intentionally empty to test monthly zero-filling and null MoM change after 0-month
      // 1998-03-04: Offer Received + interviewDate -> counts ONCE toward interviews and ONCE toward offers; response time = 4 days
      {
        company: `${marker}_5`,
        position: 'Platform Engineer',
        status: 'Offer Received',
        jobType: 'Full-time',
        source: 'Referral',
        appliedDate: '1998-03-04',
        responseDate: '1998-03-08',
        interviewDate: '1998-03-10',
      },
      // 1998-03-10: Rejected, response time = 5 days
      {
        company: `${marker}_6`,
        position: 'QA Engineer',
        status: 'Rejected',
        jobType: 'Contract',
        source: 'Indeed',
        appliedDate: '1998-03-10',
        responseDate: '1998-03-15',
      },
      // 1998-03-12: Rejected, no responseDate (excluded from average)
      {
        company: `${marker}_7`,
        position: 'Data Intern',
        status: 'Rejected',
        jobType: 'Part-time',
        source: 'Referral',
        appliedDate: '1998-03-12',
      },
    ];

    for (const fixture of fixtures) {
      const res = await createTrackedApp(fixture);
      assert.equal(res.status, 201);
    }

    const query = 'range=custom&startDate=1998-01-01&endDate=1998-03-31';
    const [overviewRes, weeklyRes, monthlyRes, statusRes, sourceRes] =
      await Promise.all([
        requestJson(`/api/analytics/overview?${query}`),
        requestJson(`/api/analytics/weekly-trends?${query}`),
        requestJson(`/api/analytics/monthly-performance?${query}`),
        requestJson(`/api/analytics/status-distribution?${query}`),
        requestJson(`/api/analytics/source-performance?${query}`),
      ]);

    assert.equal(overviewRes.status, 200);
    assert.equal(weeklyRes.status, 200);
    assert.equal(monthlyRes.status, 200);
    assert.equal(statusRes.status, 200);
    assert.equal(sourceRes.status, 200);

    const data = overviewRes.body.data;

    // Core totals & non-double-counted conversion metrics
    assert.equal(data.totalApplications, 7);
    assert.equal(data.reachedInterviewCount, 4); // #2, #3, #4, #5
    assert.equal(data.selectedCount, 1);
    assert.equal(data.offerCount, 1);
    assert.equal(data.rejectedCount, 2);
    assert.equal(data.positiveOutcomes, 2);
    assert.equal(data.applicationToInterviewRate, 57.1); // 4/7
    assert.equal(data.interviewToOfferRate, 25); // 1/4
    assert.equal(data.offerRate, 14.3); // 1/7

    // Average response time: (2 + 6 + 0 + 4 + 5) / 5 = 3.4 days
    assert.equal(data.responseTimeSampleSize, 5);
    assert.equal(data.averageResponseTimeDays, 3.4);

    // Status distribution sums cleanly
    const byStatus = Object.fromEntries(
      data.statusDistribution.map((row) => [row.status, row])
    );
    assert.equal(byStatus.Applied.count, 2);
    assert.equal(byStatus.Interview.count, 1);
    assert.equal(byStatus.Selected.count, 1);
    assert.equal(byStatus.Rejected.count, 2);
    assert.equal(byStatus['Offer Received'].count, 1);

    // Source performance & min-sample threshold (MIN_SOURCE_SAMPLE = 3 favors LinkedIn over Referral's 2)
    const bySource = Object.fromEntries(
      data.sourcePerformance.map((row) => [row.source, row])
    );
    assert.equal(bySource.LinkedIn.applications, 3);
    assert.equal(bySource.LinkedIn.interviews, 3);
    assert.equal(bySource.LinkedIn.interviewRate, 100);
    assert.equal(bySource.Referral.applications, 2);
    assert.equal(bySource.Referral.interviews, 1);
    assert.equal(bySource.Referral.offers, 1);
    assert.equal(bySource.Referral.offerRate, 50);
    assert.equal(bySource.Indeed.applications, 1);
    assert.equal(bySource.Unknown.applications, 1);
    assert.equal(data.strongestSource.source, 'LinkedIn');
    assert.equal(data.strongestSource.meetsMinSample, true);

    // Weekly timeline includes zero-filled gap week (1998-01-12)
    const weekMap = Object.fromEntries(
      data.weeklyTrends.map((row) => [row.weekStart, row])
    );
    assert.equal(weekMap['1998-01-05'].submitted, 2);
    assert.equal(weekMap['1998-01-05'].interviews, 1);
    assert.equal(weekMap['1998-01-12'].submitted, 0);
    assert.equal(weekMap['1998-01-19'].submitted, 2);
    assert.equal(weekMap['1998-01-19'].interviews, 2);
    assert.equal(weekMap['1998-03-02'].submitted, 1);
    assert.equal(weekMap['1998-03-02'].offers, 1);

    // Monthly timeline includes zero-filled 1998-02 and accurate MoM changes
    assert.deepEqual(
      data.monthlyPerformance.map((m) => m.month),
      ['1998-01', '1998-02', '1998-03']
    );
    assert.equal(data.monthlyPerformance[0].submitted, 4);
    assert.equal(data.monthlyPerformance[0].submittedChangePct, null);
    assert.equal(data.monthlyPerformance[1].submitted, 0);
    assert.equal(data.monthlyPerformance[1].submittedChangePct, -100);
    assert.equal(data.monthlyPerformance[2].submitted, 3);
    assert.equal(data.monthlyPerformance[2].submittedChangePct, null); // prior month was 0

    // Standalone analytics endpoints return consistent subsets
    assert.deepEqual(weeklyRes.body.data.weeklyTrends, data.weeklyTrends);
    assert.deepEqual(monthlyRes.body.data.monthlyPerformance, data.monthlyPerformance);
    assert.deepEqual(statusRes.body.data.statusDistribution, data.statusDistribution);
    assert.deepEqual(sourceRes.body.data.sourcePerformance, data.sourcePerformance);
  });

  it('computes positive MoM percentage delta and enforces preset date ranges (7d, 30d, 90d, 6m, all)', async () => {
    const marker = `__analytics_preset_${Date.now()}`;

    // Verify positive MoM calculation on isolated 1999-01 (2 apps) -> 1999-02 (3 apps) = +50%
    for (const date of ['1999-01-05', '1999-01-20', '1999-02-02', '1999-02-14', '1999-02-26']) {
      const res = await createTrackedApp({
        company: `${marker}_${date}`,
        position: 'Engineer',
        source: 'Naukri',
        appliedDate: date,
      });
      assert.equal(res.status, 201);
    }

    const momRes = await requestJson(
      '/api/analytics/monthly-performance?range=custom&startDate=1999-01-01&endDate=1999-02-28'
    );
    assert.equal(momRes.status, 200);
    assert.equal(momRes.body.data.monthlyPerformance[0].submitted, 2);
    assert.equal(momRes.body.data.monthlyPerformance[1].submitted, 3);
    assert.equal(momRes.body.data.monthlyPerformance[1].submittedChangePct, 50);

    // Measure baselines for preset windows before inserting dated apps relative to today
    const base7 = (await requestJson('/api/analytics/overview?range=7d')).body.data.totalApplications;
    const base30 = (await requestJson('/api/analytics/overview?range=30d')).body.data.totalApplications;
    const base90 = (await requestJson('/api/analytics/overview?range=90d')).body.data.totalApplications;
    const base6m = (await requestJson('/api/analytics/overview?range=6m')).body.data.totalApplications;
    const baseAll = (await requestJson('/api/analytics/overview?range=all')).body.data.totalApplications;

    const daysAgoIso = (daysAgo) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - daysAgo);
      return d.toISOString().slice(0, 10);
    };

    // 2 days ago (in 7d, 30d, 90d, 6m, all), 20 days ago (in 30d, 90d, 6m, all), 100 days ago (outside 90d, inside 6m & all)
    assert.equal(
      (await createTrackedApp({ company: `${marker}_2d`, position: 'Dev', appliedDate: daysAgoIso(2) })).status,
      201
    );
    assert.equal(
      (await createTrackedApp({ company: `${marker}_20d`, position: 'Dev', appliedDate: daysAgoIso(20) })).status,
      201
    );
    assert.equal(
      (await createTrackedApp({ company: `${marker}_100d`, position: 'Dev', appliedDate: daysAgoIso(100) })).status,
      201
    );

    const after7 = (await requestJson('/api/analytics/overview?range=7d')).body.data;
    const after30 = (await requestJson('/api/analytics/overview?range=30d')).body.data;
    const after90 = (await requestJson('/api/analytics/overview?range=90d')).body.data;
    const after6m = (await requestJson('/api/analytics/overview?range=6m')).body.data;
    const afterAll = (await requestJson('/api/analytics/overview?range=all')).body.data;

    assert.equal(after7.filters.range, '7d');
    assert.equal(after7.totalApplications, base7 + 1);
    assert.equal(after30.totalApplications, base30 + 2);
    assert.equal(after90.totalApplications, base90 + 2);
    assert.equal(after6m.totalApplications, base6m + 3);
    assert.equal(afterAll.filters.startDate, null);
    assert.equal(afterAll.filters.endDate, null);
    assert.equal(afterAll.totalApplications, baseAll + 3);
  });
});
