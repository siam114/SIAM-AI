import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../../app.js';

describe('Validation Test Routes (/api/v1/validation-test)', () => {
  describe('POST /api/v1/validation-test/register', () => {
    it('accepts a valid registration payload and omits password from response', async () => {
      const res = await request(app).post('/api/v1/validation-test/register').send({
        name: '  Siam Islam  ',
        email: 'SIAM@Example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: 'Registration payload is valid',
        data: {
          name: 'Siam Islam',
          email: 'siam@example.com',
        },
      });
      expect(res.body.data.password).toBeUndefined();
    });

    it('rejects missing name with HTTP 400', async () => {
      const res = await request(app).post('/api/v1/validation-test/register').send({
        email: 'siam@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
      expect(res.body.error.details).toEqual([{ field: 'name', message: 'Name is required' }]);
    });

    it('rejects invalid email with HTTP 400', async () => {
      const res = await request(app).post('/api/v1/validation-test/register').send({
        name: 'Siam',
        email: 'not-an-email',
        password: 'Password123!',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual([
        { field: 'email', message: 'Invalid email address' },
      ]);
    });

    it('rejects password shorter than 8 characters with HTTP 400', async () => {
      const res = await request(app).post('/api/v1/validation-test/register').send({
        name: 'Siam',
        email: 'siam@example.com',
        password: 'short',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual([
        { field: 'password', message: 'Password must be at least 8 characters long' },
      ]);
    });

    it('reports multiple invalid fields in one request', async () => {
      const res = await request(app).post('/api/v1/validation-test/register').send({
        name: '',
        email: 'bad',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.details).toHaveLength(3);
    });
  });

  describe('POST /api/v1/validation-test/login', () => {
    it('accepts a valid login payload', async () => {
      const res = await request(app).post('/api/v1/validation-test/login').send({
        email: 'siam@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: 'Login payload is valid',
        data: {
          email: 'siam@example.com',
        },
      });
    });

    it('rejects missing password with HTTP 400', async () => {
      const res = await request(app).post('/api/v1/validation-test/login').send({
        email: 'siam@example.com',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual([
        { field: 'password', message: 'Password is required' },
      ]);
    });

    it('rejects invalid email with HTTP 400', async () => {
      const res = await request(app).post('/api/v1/validation-test/login').send({
        email: 'invalid-email',
        password: 'Password123!',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual([
        { field: 'email', message: 'Invalid email address' },
      ]);
    });
  });
});
