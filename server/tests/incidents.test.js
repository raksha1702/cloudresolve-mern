process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const Incident = require('../src/models/Incident');

let mongod;

const valid = {
  title: 'Database outage',
  description: 'Primary database is not accepting connections.',
  priority: 'Critical',
  assignee: 'Priya Sharma',
  service: 'RDS',
};

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());
});

afterEach(async () => {
  await Incident.deleteMany({});
});

afterAll(async () => {
  await disconnectDB();
  if (mongod) await mongod.stop();
});

describe('connectDB', () => {
  test('throws a clear error when the URI is missing', async () => {
    await expect(connectDB('')).rejects.toThrow(/MONGODB_URI is not set/);
  });
});

describe('GET /api/health', () => {
  test('reports ok and a connected database', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });
});

describe('POST /api/incidents', () => {
  test('creates an incident with defaults and timestamps', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .send({ title: '  Disk full  ', description: 'Disk usage at 100% on node-3.' });
    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Disk full');
    expect(res.body.data.priority).toBe('Medium');
    expect(res.body.data.status).toBe('Open');
    expect(res.body.data.assignee).toBe('Unassigned');
    expect(res.body.data.createdAt).toBeDefined();
    expect(res.body.data.updatedAt).toBeDefined();
    expect(res.body.data.resolvedAt).toBeNull();
  });

  test('rejects missing required fields with per-field errors', async () => {
    const res = await request(app).post('/api/incidents').send({});
    expect(res.status).toBe(400);
    expect(res.body.errors.title).toMatch(/required/i);
    expect(res.body.errors.description).toMatch(/required/i);
  });

  test('rejects an invalid priority and status', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .send({ ...valid, priority: 'Urgent', status: 'Closed' });
    expect(res.status).toBe(400);
    expect(res.body.errors.priority).toMatch(/Priority must be one of/);
    expect(res.body.errors.status).toMatch(/Status must be one of/);
  });

  test('rejects a too-short title', async () => {
    const res = await request(app).post('/api/incidents').send({ ...valid, title: 'ab' });
    expect(res.status).toBe(400);
    expect(res.body.errors.title).toMatch(/at least 3/);
  });

  test('ignores fields that are not editable', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .send({ ...valid, resolvedAt: '2020-01-01', createdAt: '2020-01-01' });
    expect(res.status).toBe(201);
    expect(res.body.data.resolvedAt).toBeNull();
    expect(new Date(res.body.data.createdAt).getFullYear()).not.toBe(2020);
  });

  test('sets resolvedAt when created as Resolved', async () => {
    const res = await request(app).post('/api/incidents').send({ ...valid, status: 'Resolved' });
    expect(res.status).toBe(201);
    expect(res.body.data.resolvedAt).not.toBeNull();
  });

  test('rejects malformed JSON', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set('Content-Type', 'application/json')
      .send('{"title": ');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not valid JSON/);
  });
});

describe('GET /api/incidents', () => {
  beforeEach(async () => {
    await Incident.create([
      { ...valid, title: 'API gateway 502', priority: 'Critical', status: 'Open', assignee: 'Priya' },
      { ...valid, title: 'Slow Lambda', priority: 'Low', status: 'In Progress', assignee: 'Rahul' },
      { ...valid, title: 'Cert expiry', priority: 'Medium', status: 'Resolved', assignee: 'Priya' },
    ]);
  });

  test('lists all incidents', async () => {
    const res = await request(app).get('/api/incidents');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(3);
  });

  test('filters by status and priority', async () => {
    const byStatus = await request(app).get('/api/incidents').query({ status: 'In Progress' });
    expect(byStatus.body.data.map((i) => i.title)).toEqual(['Slow Lambda']);
    const byPriority = await request(app).get('/api/incidents').query({ priority: 'Critical' });
    expect(byPriority.body.data.map((i) => i.title)).toEqual(['API gateway 502']);
  });

  test('filters by assignee (case-insensitive)', async () => {
    const res = await request(app).get('/api/incidents').query({ assignee: 'priya' });
    expect(res.body.count).toBe(2);
  });

  test('searches title text and escapes regex characters', async () => {
    const res = await request(app).get('/api/incidents').query({ search: 'gateway' });
    expect(res.body.count).toBe(1);
    const special = await request(app).get('/api/incidents').query({ search: '.*(' });
    expect(special.status).toBe(200);
    expect(special.body.count).toBe(0);
  });

  test('sorts by priority', async () => {
    const res = await request(app).get('/api/incidents').query({ sort: 'priority' });
    expect(res.body.data.map((i) => i.priority)).toEqual(['Critical', 'Medium', 'Low']);
  });

  test('rejects an invalid status filter', async () => {
    const res = await request(app).get('/api/incidents').query({ status: 'Closed' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/incidents/:id', () => {
  test('returns an incident', async () => {
    const doc = await Incident.create(valid);
    const res = await request(app).get(`/api/incidents/${doc._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe(valid.title);
  });

  test('returns 400 for an invalid id', async () => {
    const res = await request(app).get('/api/incidents/not-an-id');
    expect(res.status).toBe(400);
  });

  test('returns 404 for a missing incident', async () => {
    const res = await request(app).get(`/api/incidents/${new mongoose.Types.ObjectId()}`);
    expect(res.status).toBe(404);
  });
});

describe('PUT /api/incidents/:id', () => {
  test('updates fields and sets / clears resolvedAt with status', async () => {
    const doc = await Incident.create(valid);
    const resolved = await request(app)
      .put(`/api/incidents/${doc._id}`)
      .send({ status: 'Resolved', assignee: 'Neha' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.status).toBe('Resolved');
    expect(resolved.body.data.assignee).toBe('Neha');
    expect(resolved.body.data.resolvedAt).not.toBeNull();

    const reopened = await request(app).put(`/api/incidents/${doc._id}`).send({ status: 'Open' });
    expect(reopened.body.data.resolvedAt).toBeNull();
  });

  test('validates enum values on update', async () => {
    const doc = await Incident.create(valid);
    const res = await request(app).put(`/api/incidents/${doc._id}`).send({ priority: 'Urgent' });
    expect(res.status).toBe(400);
    expect(res.body.errors.priority).toMatch(/Priority must be one of/);
  });

  test('rejects an empty update', async () => {
    const doc = await Incident.create(valid);
    const res = await request(app).put(`/api/incidents/${doc._id}`).send({ foo: 'bar' });
    expect(res.status).toBe(400);
  });

  test('returns 404 for a missing incident', async () => {
    const res = await request(app)
      .put(`/api/incidents/${new mongoose.Types.ObjectId()}`)
      .send({ status: 'Open' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/incidents/:id', () => {
  test('deletes an incident', async () => {
    const doc = await Incident.create(valid);
    const res = await request(app).delete(`/api/incidents/${doc._id}`);
    expect(res.status).toBe(200);
    expect(await Incident.countDocuments()).toBe(0);
  });

  test('returns 404 when already deleted', async () => {
    const res = await request(app).delete(`/api/incidents/${new mongoose.Types.ObjectId()}`);
    expect(res.status).toBe(404);
  });
});

describe('GET /api/incidents/stats', () => {
  test('returns totals by status and priority', async () => {
    await Incident.create([
      { ...valid, priority: 'Critical', status: 'Open' },
      { ...valid, priority: 'Critical', status: 'Resolved' },
      { ...valid, priority: 'Low', status: 'In Progress' },
    ]);
    const res = await request(app).get('/api/incidents/stats');
    expect(res.status).toBe(200);
    const s = res.body.data;
    expect(s.total).toBe(3);
    expect(s.byStatus).toEqual({ Open: 1, 'In Progress': 1, Resolved: 1 });
    expect(s.byPriority).toEqual({ Low: 1, Medium: 0, High: 0, Critical: 2 });
    expect(s.criticalOpen).toBe(1);
    expect(s.recent).toHaveLength(3);
  });
});

describe('unknown routes', () => {
  test('return 404 JSON', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/Route not found/);
  });
});
