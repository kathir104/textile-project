import { describe, it, beforeAll, afterAll, expect } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { User } from '../models/User.js';

let mongoServer: MongoMemoryServer;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  // start in-memory mongodb
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Auth endpoints', () => {
  it('should register a new user and store it in the database', async () => {
    const payload = {
      email: 'test@example.com',
      password: 'password123',
      firstName: 'Test',
      lastName: 'User',
      phone: '+1234567890',
    };

    const res = await request(app)
      .post('/api/auth/register')
      .send(payload)
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('test@example.com');
    expect(res.body.data.user.firstName).toBe('Test');
    expect(res.body.data.user.lastName).toBe('User');
    // ensure password isn't returned
    expect(res.body.data.user.password).toBeUndefined();

    // make sure user exists in database and password is hashed
    const dbUser = await User.findOne({ email: 'test@example.com' }).select('+password');
    expect(dbUser).toBeTruthy();
    expect(dbUser!.password).not.toBe('password123');
  });

  let accessToken: string;

  it('should login with the previously created user', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('test@example.com');
    expect(res.body.data.access_token).toBeDefined();
    expect(res.body.data.refresh_token).toBeDefined();
    accessToken = res.body.data.access_token;
  });

  it('should reject login with invalid credentials', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrong' })
      .expect(401);
  });

  it('should allow updating profile fields including names', async () => {
    const res = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ firstName: 'Updated', lastName: 'Name' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.firstName).toBe('Updated');
    expect(res.body.data.lastName).toBe('Name');
  });
});
