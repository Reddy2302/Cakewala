import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('Maison Crème API Health & Pricing', () => {
  it('GET /health returns 200 OK', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /api/products/custom/calculate-price computes dynamic custom cake price', async () => {
    const res = await request(app)
      .post('/api/products/custom/calculate-price')
      .send({
        weightLabel: '1kg',
        flavour: 'Belgian Dark Chocolate',
        shape: 'Round',
        designStyle: 'Satin Fondant Couture',
        creamType: 'Swiss Meringue Buttercream',
        filling: 'Raspberry Compote',
        isEggless: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.calculatedPrice).toBeGreaterThan(1799);
  });

  it('POST /api/auth/login rejects invalid payload with 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: '' });
    expect(res.status).toBe(400);
  });

  it('GET /api/admin/analytics requires authentication (401)', async () => {
    const res = await request(app).get('/api/admin/analytics');
    expect(res.status).toBe(401);
  });
});
