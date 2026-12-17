import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Application from '../models/Application.js';
import app from '../server.js';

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

describe('JobTrack REST API Integration Suite', () => {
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

  it('GET /api/health confirms connected database', async () => {
    const { status, body } = await requestJson('/api/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.database, 'connected');
  });

  it('GET /api/unknown returns 404 JSON error', async () => {
    const { status, body } = await requestJson('/api/non-existent-endpoint');
    assert.equal(status, 404);
    assert.equal(body.success, false);
  });

  it('POST /api/applications validates required, enum, URL, email, date, and JSON payloads', async () => {
    // Malformed JSON
    const badJsonRes = await fetch(`${baseUrl}/api/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"company": "Broken"',
    });
    const badJsonBody = await badJsonRes.json();
    assert.equal(badJsonRes.status, 400);
    assert.equal(badJsonBody.success, false);

    // Array body rejected
    const arrayBody = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify([]),
    });
    assert.equal(arrayBody.status, 400);

    // Missing required fields
    const missingFields = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({ company: '   ' }),
    });
    assert.equal(missingFields.status, 400);

    // Invalid status
    const badStatus = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'Acme',
        position: 'Engineer',
        status: 'Hired',
      }),
    });
    assert.equal(badStatus.status, 400);

    // Empty / invalid jobType
    const emptyJobType = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'Acme',
        position: 'Engineer',
        jobType: '',
      }),
    });
    assert.equal(emptyJobType.status, 400);

    const badJobType = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'Acme',
        position: 'Engineer',
        jobType: 'Freelance',
      }),
    });
    assert.equal(badJobType.status, 400);

    // Invalid URL (including javascript: XSS scheme)
    const badUrl = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'Acme',
        position: 'Engineer',
        jobUrl: 'javascript:alert(1)',
      }),
    });
    assert.equal(badUrl.status, 400);

    // Invalid recruiter email
    const badEmail = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'Acme',
        position: 'Engineer',
        recruiterEmail: 'not-an-email',
      }),
    });
    assert.equal(badEmail.status, 400);

    // Invalid applied date
    const badDate = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'Acme',
        position: 'Engineer',
        appliedDate: 'not-a-date',
      }),
    });
    assert.equal(badDate.status, 400);

    // Max length enforced
    const tooLongCompany = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'A'.repeat(121),
        position: 'Engineer',
      }),
    });
    assert.equal(tooLongCompany.status, 400);
  });

  it('CRUD lifecycle, search, filters, sorting, pagination, stats, and upcoming interviews', async () => {
    const baselineStats = await requestJson('/api/applications/stats');
    assert.equal(baselineStats.status, 200);
    const baseTotal = baselineStats.body.data.totalApplications;

    const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString();
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString();
    const yesterday = new Date(Date.now() - 2 * 86400000).toISOString();

    const marker = `__p7test_${Date.now()}`;

    // Create 3 test applications covering Applied, Interview (future + past), Offer Received, Rejected
    const create1 = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: `${marker}_Alpha (C++)`,
        position: 'Backend Intern',
        location: 'Remote',
        jobType: 'Internship',
        status: 'Interview',
        appliedDate: '2026-12-01',
        interviewDate: nextWeek,
        jobUrl: 'https://example.com/jobs/1',
        recruiterName: 'Alex Kim',
        recruiterEmail: 'alex@example.com',
        notes: 'Round 1 technical screen',
      }),
    });
    assert.equal(create1.status, 201);
    const id1 = create1.body.data._id;
    createdIds.push(id1);

    const create2 = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: `${marker}_Beta`,
        position: 'Full-Stack Developer',
        location: 'New York',
        jobType: 'Full-time',
        status: 'Offer Received',
        appliedDate: '2026-12-05',
        interviewDate: tomorrow,
      }),
    });
    assert.equal(create2.status, 201);
    const id2 = create2.body.data._id;
    createdIds.push(id2);

    const create3 = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: `${marker}_Gamma`,
        position: 'Platform Engineer',
        jobType: 'Contract',
        status: 'Rejected',
        appliedDate: '2026-12-03',
        interviewDate: tomorrow, // Rejected should be excluded from upcoming interviews
      }),
    });
    assert.equal(create3.status, 201);
    const id3 = create3.body.data._id;
    createdIds.push(id3);

    // Search with regex metacharacters + sorting + pagination
    const searchRes = await requestJson(
      `/api/applications?search=${encodeURIComponent(`${marker}_Alpha (C++)`)}`
    );
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.total, 1);
    assert.equal(searchRes.body.data[0]._id, id1);

    const filteredRes = await requestJson(
      `/api/applications?search=${encodeURIComponent(marker)}&sort=appliedDate&limit=2&page=1`
    );
    assert.equal(filteredRes.status, 200);
    assert.equal(filteredRes.body.total, 3);
    assert.equal(filteredRes.body.totalPages, 2);
    assert.equal(filteredRes.body.count, 2);
    assert.equal(filteredRes.body.data[0]._id, id1); // 2026-12-01 earliest
    assert.equal(filteredRes.body.data[1]._id, id3); // 2026-12-03 second

    // Descending sort + status & jobType filters
    const descRes = await requestJson(
      `/api/applications?search=${encodeURIComponent(marker)}&sort=-appliedDate`
    );
    assert.equal(descRes.status, 200);
    assert.equal(descRes.body.data[0]._id, id2); // 2026-12-05 newest

    const typeFilterRes = await requestJson(
      `/api/applications?search=${encodeURIComponent(marker)}&status=${encodeURIComponent('Offer Received')}&jobType=Full-time`
    );
    assert.equal(typeFilterRes.status, 200);
    assert.equal(typeFilterRes.body.total, 1);
    assert.equal(typeFilterRes.body.data[0]._id, id2);

    // Invalid filter/sort query params rejected with 400
    assert.equal(
      (await requestJson('/api/applications?status=Bogus')).status,
      400
    );
    assert.equal(
      (await requestJson('/api/applications?jobType=Bogus')).status,
      400
    );
    assert.equal(
      (await requestJson('/api/applications?sort=company')).status,
      400
    );

    // GET /:id valid, invalid ID, and missing ID
    const singleRes = await requestJson(`/api/applications/${id1}`);
    assert.equal(singleRes.status, 200);
    assert.equal(singleRes.body.data.recruiterEmail, 'alex@example.com');

    assert.equal((await requestJson('/api/applications/not-valid-id')).status, 400);
    assert.equal(
      (await requestJson('/api/applications/000000000000000000000000')).status,
      404
    );

    // PUT /:id validation & update persistence
    assert.equal(
      (
        await requestJson(`/api/applications/${id1}`, {
          method: 'PUT',
          body: JSON.stringify({}),
        })
      ).status,
      400
    );
    assert.equal(
      (
        await requestJson(`/api/applications/${id1}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'InvalidStatus' }),
        })
      ).status,
      400
    );
    assert.equal(
      (
        await requestJson(`/api/applications/${id1}`, {
          method: 'PUT',
          body: JSON.stringify({ jobType: '' }),
        })
      ).status,
      400
    );
    assert.equal(
      (
        await requestJson(`/api/applications/${id1}`, {
          method: 'PUT',
          body: JSON.stringify({ recruiterEmail: 'bad-email' }),
        })
      ).status,
      400
    );

    const updateRes = await requestJson(`/api/applications/${id1}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Selected', notes: 'Passed final round' }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.status, 'Selected');
    assert.equal(updateRes.body.data.notes, 'Passed final round');

    // Stats endpoint reflects deltas
    const statsRes = await requestJson('/api/applications/stats');
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.totalApplications, baseTotal + 3);
    assert.ok(statsRes.body.data.byStatus.Selected >= 1);
    assert.ok(statsRes.body.data.byStatus['Offer Received'] >= 1);
    assert.ok(statsRes.body.data.byStatus.Rejected >= 1);

    // Upcoming interviews excludes past and Rejected records and sorts ascending
    const createPast = await requestJson('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: `${marker}_Past`,
        position: 'QA Intern',
        status: 'Interview',
        interviewDate: yesterday,
      }),
    });
    assert.equal(createPast.status, 201);
    const idPast = createPast.body.data._id;
    createdIds.push(idPast);

    const upcomingRes = await requestJson('/api/applications/upcoming-interviews');
    assert.equal(upcomingRes.status, 200);
    const upcomingIds = upcomingRes.body.data.map((item) => item._id);
    assert.ok(upcomingIds.includes(id2));
    assert.ok(upcomingIds.includes(id1));
    assert.ok(!upcomingIds.includes(id3), 'Rejected apps must be excluded');
    assert.ok(!upcomingIds.includes(idPast), 'Past interviews must be excluded');
    assert.ok(
      upcomingIds.indexOf(id2) < upcomingIds.indexOf(id1),
      'Earlier interview (tomorrow) must sort before later interview (next week)'
    );

    // DELETE /:id and verify 404 afterward
    for (const id of [id1, id2, id3, idPast]) {
      const delRes = await requestJson(`/api/applications/${id}`, {
        method: 'DELETE',
      });
      assert.equal(delRes.status, 200);
      assert.equal(delRes.body.success, true);

      const afterDel = await requestJson(`/api/applications/${id}`);
      assert.equal(afterDel.status, 404);
    }
    assert.equal((await requestJson('/api/applications/invalid', { method: 'DELETE' })).status, 400);
  });
});
