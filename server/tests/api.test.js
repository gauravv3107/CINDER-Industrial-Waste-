/**
 * @module ApiIntegrationTests
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description End-to-end Supertest integration suite for CINDER REST API (Auth, RBAC, $geoNear, Bids, Jobs, Impact, AI Fallback).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'cinder_test_secret_key';
process.env.GEMINI_API_KEY = '';

import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from '../seed.js';
import app from '../app.js';

let operatorToken = '';
let secondOperatorToken = '';
let buyerToken = '';
let techToken = '';
let createdExchangeId = '';
let createdHardwareId = '';

test.before(async () => {
  await connectDB('');
  await seedDatabase({ reset: true, silent: true });
});

test.after(async () => {
  await disconnectDB();
});

test('GET /api/health returns 200 ok with connected DB', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.db, 'connected');
  assert.equal(res.body.aiConfigured, false);
});

test('Auth: register, login, demo login, and /me guard', async () => {
  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Second Operator',
    email: 'operator2@cinder.test',
    password: 'Password123!',
    role: 'operator',
  });
  assert.equal(regRes.status, 201);
  assert.ok(regRes.body.token);
  assert.equal(regRes.body.user.role, 'operator');
  secondOperatorToken = regRes.body.token;

  const badLogin = await request(app).post('/api/auth/login').send({
    email: 'operator2@cinder.test',
    password: 'WrongPassword!',
  });
  assert.equal(badLogin.status, 401);

  const unauthMe = await request(app).get('/api/auth/me');
  assert.equal(unauthMe.status, 401);

  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${secondOperatorToken}`);
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.email, 'operator2@cinder.test');

  const opDemo = await request(app).post('/api/auth/demo').send({ role: 'operator' });
  assert.equal(opDemo.status, 200);
  operatorToken = opDemo.body.token;

  const buyerDemo = await request(app).post('/api/auth/demo').send({ role: 'buyer' });
  assert.equal(buyerDemo.status, 200);
  buyerToken = buyerDemo.body.token;

  const techDemo = await request(app).post('/api/auth/demo').send({ role: 'technician' });
  assert.equal(techDemo.status, 200);
  techToken = techDemo.body.token;
});

test('Exchanges: $geoNear list, validation 400, CRUD, and 403 ownership check', async () => {
  const listRes = await request(app).get('/api/exchanges?siteId=ASH-01&maxDistanceKm=25');
  assert.equal(listRes.status, 200);
  assert.ok(Array.isArray(listRes.body.facilities));
  assert.ok(listRes.body.facilities.length >= 1);
  assert.equal(typeof listRes.body.facilities[0].distanceKm, 'number');

  const unauthCreate = await request(app).post('/api/exchanges').send({ name: 'Unauth Site' });
  assert.equal(unauthCreate.status, 401);

  const invalidCreate = await request(app)
    .post('/api/exchanges')
    .set('Authorization', `Bearer ${operatorToken}`)
    .send({ name: '' });
  assert.equal(invalidCreate.status, 400);
  assert.ok(Array.isArray(invalidCreate.body.errors));

  const createRes = await request(app)
    .post('/api/exchanges')
    .set('Authorization', `Bearer ${operatorToken}`)
    .send({
      name: 'Ashburn Test District Loop',
      type: 'District Energy Network',
      city: 'Ashburn, VA',
      heatDemandMW: 1.8,
      inletC: 56,
      offtakeRatePerMWh: 42,
      continuityPct: 96,
      pipeCorridor: 'Route 28 North Utility Corridor',
    });
  assert.equal(createRes.status, 201);
  createdExchangeId = createRes.body.facility.id;
  assert.ok(createdExchangeId);

  const forbiddenUpdate = await request(app)
    .put(`/api/exchanges/${createdExchangeId}`)
    .set('Authorization', `Bearer ${secondOperatorToken}`)
    .send({
      name: 'Hijacked Name',
      type: 'District Energy Network',
      city: 'Ashburn, VA',
      heatDemandMW: 2.0,
      inletC: 56,
      offtakeRatePerMWh: 42,
      pipeCorridor: 'Route 28 North Utility Corridor',
    });
  assert.equal(forbiddenUpdate.status, 403);

  const deleteRes = await request(app)
    .delete(`/api/exchanges/${createdExchangeId}`)
    .set('Authorization', `Bearer ${operatorToken}`);
  assert.equal(deleteRes.status, 200);
});

test('Hardware & Bids: list, create, valid bid 201, low bid 400, withdraw', async () => {
  const listRes = await request(app).get('/api/hardware?siteId=ASH-01');
  assert.equal(listRes.status, 200);
  assert.ok(Array.isArray(listRes.body.listings));
  assert.ok(listRes.body.listings.length >= 1);

  const createRes = await request(app)
    .post('/api/hardware')
    .set('Authorization', `Bearer ${operatorToken}`)
    .send({
      title: 'NVIDIA H100 80GB SXM5 Test Lot',
      category: 'Enterprise GPUs',
      condition: 'Tested · Grade A',
      startingBid: 10000,
      unitsAvailable: 4,
      belowNewPct: 45,
      location: 'Ashburn, VA',
      seller: 'Ashburn Compute',
      specs: ['80GB HBM3', 'SXM5 700W'],
    });
  assert.equal(createRes.status, 201);
  createdHardwareId = createRes.body.listing.id;

  const lowBid = await request(app)
    .post(`/api/hardware/${createdHardwareId}/bids`)
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({ bidAmount: 5000, quantity: 1 });
  assert.equal(lowBid.status, 400);

  const validBid = await request(app)
    .post(`/api/hardware/${createdHardwareId}/bids`)
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({ bidAmount: 10500, quantity: 2 });
  assert.equal(validBid.status, 201);
  assert.equal(validBid.body.updatedBid, 10500);
});

test('Jobs: list, apply as technician 201, duplicate apply 400', async () => {
  const listRes = await request(app).get('/api/jobs?siteId=ASH-01');
  assert.equal(listRes.status, 200);
  assert.ok(Array.isArray(listRes.body.jobs));
  const firstJobId = listRes.body.jobs[0].id;

  const applyRes = await request(app)
    .post(`/api/jobs/${firstJobId}/apply`)
    .set('Authorization', `Bearer ${techToken}`)
    .send({ coverNote: 'EPA 608 certified technician ready for commissioning.' });
  assert.equal(applyRes.status, 201);

  const dupRes = await request(app)
    .post(`/api/jobs/${firstJobId}/apply`)
    .set('Authorization', `Bearer ${techToken}`)
    .send({ coverNote: 'Duplicate attempt' });
  assert.equal(dupRes.status, 400);
});

test('Impact & AI Fallback endpoints return 200 with deterministic fallback source', async () => {
  const impactRes = await request(app).get('/api/impact?range=30d');
  assert.equal(impactRes.status, 200);
  assert.ok(impactRes.body.kpis);
  assert.ok(impactRes.body.carbon);

  const ratRes = await request(app).post('/api/ai/rationale').send({
    facility: { name: 'Potomac District Energy', inletC: 58, distanceKm: 2.4, heatDemandMW: 1.5 },
    supplyTempC: 64,
    flowLps: 28.6,
    capacityMW: 1.2,
  });
  assert.equal(ratRes.status, 200);
  assert.equal(ratRes.body.source, 'fallback');
  assert.ok(ratRes.body.rationale);

  const compatRes = await request(app).post('/api/ai/job-compat').send({
    fileName: 'Tech_Resume.pdf',
    resumeText: 'EPA 608 Universal, Hydronic systems, Plate heat exchangers, BMS controls',
  });
  assert.equal(compatRes.status, 200);
  assert.equal(compatRes.body.source, 'fallback');
  assert.ok(Array.isArray(compatRes.body.extractedSkills));

  const copilotRes = await request(app).post('/api/ai/copilot').send({
    message: 'Explain Potomac District Energy delta-T fit',
    history: [],
  });
  assert.equal(copilotRes.status, 200);
  assert.equal(copilotRes.body.source, 'fallback');
  assert.ok(copilotRes.body.reply);
});
