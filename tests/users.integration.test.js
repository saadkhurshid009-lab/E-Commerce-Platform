const request = require('supertest');
const app = require('../src/app');
const { pool, initDb } = require('../src/db');

describe('POST /users (PostgreSQL Integration Tests)', () => {
  const createdEmails = [];

  beforeAll(async () => {
    await initDb();
  });

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [
        createdEmails,
      ]);
      createdEmails.length = 0;
    }
  });

  afterAll(async () => {
    await pool.end();
  });

  it('registers a new user and stores them in PostgreSQL', async () => {
    const newUser = {
      name: 'Alice Johnson',
      email: 'alice.johnson@example.com',
      password: 'SecurePassword123!',
    };
    createdEmails.push(newUser.email);

    const response = await request(app)
      .post('/users')
      .send(newUser)
      .expect('Content-Type', /json/)
      .expect(201);

    expect(response.body).toHaveProperty('user');
    expect(response.body.user).toMatchObject({
      name: newUser.name,
      email: newUser.email,
    });
    expect(response.body.user.id).toBeDefined();
    expect(response.body.user.created_at).toBeDefined();
    expect(response.body.user.password).toBeUndefined();
    expect(response.body.user.password_hash).toBeUndefined();

    // Verify directly against PostgreSQL that the user was persisted
    const dbResult = await pool.query(
      'SELECT id, name, email, password_hash FROM users WHERE id = $1',
      [response.body.user.id]
    );

    expect(dbResult.rows).toHaveLength(1);
    expect(dbResult.rows[0].name).toBe(newUser.name);
    expect(dbResult.rows[0].email).toBe(newUser.email);
    expect(dbResult.rows[0].password_hash).toBeTruthy();
    expect(dbResult.rows[0].password_hash).not.toBe(newUser.password);
  });

  it('returns 400 when required fields are missing', async () => {
    const response = await request(app)
      .post('/users')
      .send({ name: 'Incomplete User' })
      .expect('Content-Type', /json/)
      .expect(400);

    expect(response.body).toHaveProperty('error');
  });

  it('returns 409 when registering a duplicate email', async () => {
    const duplicateUser = {
      name: 'Bob Smith',
      email: 'bob.smith@example.com',
      password: 'AnotherPassword123!',
    };
    createdEmails.push(duplicateUser.email);

    await request(app).post('/users').send(duplicateUser).expect(201);

    const duplicateResponse = await request(app)
      .post('/users')
      .send(duplicateUser)
      .expect('Content-Type', /json/)
      .expect(409);

    expect(duplicateResponse.body).toHaveProperty('error');
  });
});
