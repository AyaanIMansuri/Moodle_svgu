import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { hashPassword, verifyPassword, digest } from '../src/security.js';
let app, repo, users, sessions, resets, sent;
const config = { production: false, origin: 'http://localhost:3000' };
const headers = { Origin: config.origin, 'X-Edulearn-Request': '1' };
beforeEach(async () => {
  users = [{ id: 1, name: 'Admin User', email: 'admin@test.com', role: 'admin', status: 'active', password_hash: await hashPassword('Secure-password-123') }];
  sessions = new Map(); resets = new Map(); sent = [];
  repo = {
    health: async () => {},
    findUserByEmail: async email => users.find(u => u.email === email),
    createUser: async user => { if (users.some(u => u.email === user.email)) throw Object.assign(new Error(), { code: 'ER_DUP_ENTRY' }); const value = { ...user, id: users.length + 1, status: 'active' }; users.push(value); return value; },
    createSession: async (hash, userId, expiry) => sessions.set(hash, { userId, expiry }),
    sessionUser: async hash => { const session = sessions.get(hash); return session && session.expiry > new Date() ? users.find(u => u.id === session.userId) : null; },
    deleteSession: async hash => sessions.delete(hash),
    updateProfile: async (id, name) => { users.find(u => u.id === id).name = name; },
    updatePassword: async (id, password) => { users.find(u => u.id === id).password_hash = password; for (const [hash, s] of sessions) if (s.userId === id) sessions.delete(hash); },
    createReset: async (hash, id, expiry) => resets.set(hash, { id, expiry }),
    resetPassword: async (hash, password) => { const reset = resets.get(hash); if (!reset || reset.expiry < new Date()) return false; await repo.updatePassword(reset.id, password); resets.delete(hash); return true; },
    users: async () => users.map(({password_hash, ...user}) => user),
    dashboard: async user => ({ role: user.role, counts: {} }),
    categories: async () => [],
    createCategory: async () => {},
    courses: async () => [],
    findCourse: async () => null,
    enrollments: async () => [],
    saveCourse: async user => user.id === 1 ? 5 : 'forbidden',
    enroll: async () => false,
    updateUser: async () => 'ok'
  };
  app = createApp({ repo, config, mailer: { sendMail: async message => sent.push(message) } });
});
const register = (agent, body = {}) => agent.post('/api/auth/register').set(headers).send({ name: 'Test Student', email: 'student@test.com', password: 'Secure-password-123', ...body });
const login = (agent, body = {}) => agent.post('/api/auth/login').set(headers).send({ email: 'admin@test.com', password: 'Secure-password-123', ...body });
test('passwords use salted hashes and reject incorrect passwords', async () => {
  const hash = await hashPassword('secret'); assert.notEqual(hash, await hashPassword('secret'));
  assert.equal(await verifyPassword('secret', hash), true); assert.equal(await verifyPassword('wrong', hash), false);
});
test('session check returns a null user for anonymous requests', async () => {
  const res = await request(app).get('/api/auth/me');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { user: null });
});
test('registration forces student role and does not expose credentials', async () => {
  const agent = request.agent(app); const res = await register(agent, { role: 'admin', status: 'active' });
  assert.equal(res.status, 201); assert.equal(res.body.user.role, 'student'); assert.equal(res.body.user.password_hash, undefined);
  assert.match(res.headers['set-cookie'][0], /HttpOnly/); assert.match(res.headers['set-cookie'][0], /SameSite=Lax/);
  assert.equal(sessions.size, 1); assert.equal([...sessions.keys()][0].length, 64);
  assert.equal((await agent.get('/api/auth/me')).status, 200);
  assert.equal((await register(request.agent(app))).status, 409);
});
test('registration rejects invalid email and weak password', async () => {
  assert.equal((await register(request(app), { email: 'invalid', password: 'short' })).status, 422);
  assert.equal(users.length, 1);
});
test('login rejects wrong credentials and suspended users', async () => {
  assert.equal((await login(request(app), { password: 'incorrect' })).status, 401);
  assert.equal((await login(request(app), { email: 'missing@test.com' })).status, 401);
  users[0].status = 'suspended'; assert.equal((await login(request(app))).status, 401);
});
test('login rotates sessions and logout revokes them', async () => {
  const agent = request.agent(app); await login(agent); assert.equal(sessions.size, 1);
  await login(agent); assert.equal(sessions.size, 1);
  assert.equal((await agent.post('/api/auth/logout').set(headers)).status, 200);
  const session = await agent.get('/api/auth/me');
  assert.equal(session.status, 200); assert.deepEqual(session.body, { user: null }); assert.equal(sessions.size, 0);
});
test('admin and student sessions keep their own identity and dashboard role', async () => {
  users.push({ id: 2, name: 'Javed Student', email: 'javed@test.com', role: 'student', status: 'active', password_hash: await hashPassword('Student-password-123') });
  const admin = request.agent(app);
  const student = request.agent(app);

  const adminLogin = await login(admin);
  assert.equal(adminLogin.body.user.id, 1);
  assert.equal(adminLogin.body.user.role, 'admin');
  assert.equal((await admin.get('/api/auth/me')).body.user.name, 'Admin User');
  assert.equal((await admin.get('/api/dashboard')).body.role, 'admin');

  const studentLogin = await login(student, { email: 'javed@test.com', password: 'Student-password-123' });
  assert.equal(studentLogin.body.user.id, 2);
  assert.equal(studentLogin.body.user.role, 'student');
  assert.equal((await student.get('/api/auth/me')).body.user.name, 'Javed Student');
  assert.equal((await student.get('/api/dashboard')).body.role, 'student');

  await student.post('/api/auth/logout').set(headers);
  assert.deepEqual((await student.get('/api/auth/me')).body, { user: null });
  assert.equal((await admin.get('/api/auth/me')).body.user.name, 'Admin User');
  assert.equal(sessions.size, 1);
});
test('dashboard analytics accepts supported ranges and rejects invalid ranges', async () => {
  const admin = request.agent(app);
  await login(admin);
  for (const range of ['7d', '30d', '3m', '1y']) assert.equal((await admin.get(`/api/dashboard?range=${range}`)).status, 200);
  assert.equal((await admin.get('/api/dashboard?range=all-time')).status, 422);
});
test('protected routes reject anonymous, expired and suspended sessions', async () => {
  assert.equal((await request(app).get('/api/dashboard')).status, 401);
  const agent = request.agent(app); await login(agent);
  for (const session of sessions.values()) session.expiry = new Date(0);
  assert.equal((await agent.get('/api/dashboard')).status, 401);
  await login(agent); users[0].status = 'suspended';
  assert.equal((await agent.get('/api/dashboard')).status, 401);
});
test('admin-only routes cannot be accessed by students or teachers', async () => {
  for (const role of ['student', 'teacher']) {
    const agent = request.agent(app); await register(agent, { email: `${role}@test.com` }); users.at(-1).role = role;
    assert.equal((await agent.get('/api/admin/users')).status, 403);
    assert.equal((await agent.post('/api/categories').set(headers).send({ name: 'Design' })).status, 403);
  }
  const admin = request.agent(app); await login(admin); assert.equal((await admin.get('/api/admin/users')).status, 200);
});
test('write endpoints reject missing, cross-site or null origins', async () => {
  for (const origin of [undefined, 'https://evil.example', 'null']) {
    let req = request(app).post('/api/auth/register').set('X-Edulearn-Request', '1');
    if (origin) req = req.set('Origin', origin);
    assert.equal((await req.send({})).status, 403);
  }
  assert.equal((await request(app).post('/api/auth/login').set('Origin', config.origin).send({})).status, 403);
});
test('profile accepts only name and preserves role/email', async () => {
  const agent = request.agent(app); await login(agent);
  assert.equal((await agent.patch('/api/profile').set(headers).send({ name: 'New Name', role: 'student', email: 'changed@test.com' })).status, 200);
  assert.equal(users[0].role, 'admin'); assert.equal(users[0].email, 'admin@test.com'); assert.equal(users[0].name, 'New Name');
});
test('password change validates old password and revokes sessions', async () => {
  const agent = request.agent(app); await login(agent);
  assert.equal((await agent.put('/api/profile/password').set(headers).send({ currentPassword: 'wrong', password: 'Another-password-123' })).status, 400);
  assert.equal((await agent.put('/api/profile/password').set(headers).send({ currentPassword: 'Secure-password-123', password: 'Another-password-123' })).status, 200);
  assert.deepEqual((await agent.get('/api/auth/me')).body, { user: null });
  assert.equal(await verifyPassword('Another-password-123', users[0].password_hash), true);
});
test('password reset is generic, single-use, and revokes sessions', async () => {
  const agent = request.agent(app); await login(agent);
  const known = await agent.post('/api/auth/forgot-password').set(headers).send({ email: 'admin@test.com' });
  const unknown = await agent.post('/api/auth/forgot-password').set(headers).send({ email: 'missing@test.com' });
  assert.deepEqual(known.body, unknown.body); assert.equal(sent.length, 1);
  const value = new URL(sent[0].text.split(' ').at(-1)).searchParams.get('token');
  assert.equal(resets.has(digest(value)), true);
  const body = { token: value, password: 'New-secure-password' };
  assert.equal((await agent.post('/api/auth/reset-password').set(headers).send(body)).status, 200);
  assert.deepEqual((await agent.get('/api/auth/me')).body, { user: null });
  assert.equal((await agent.post('/api/auth/reset-password').set(headers).send(body)).status, 400);
});
test('expired reset links are rejected', async () => {
  const raw = 'a'.repeat(64); resets.set(digest(raw), { id: 1, expiry: new Date(0) });
  assert.equal((await request(app).post('/api/auth/reset-password').set(headers).send({ token: raw, password: 'Secure-password-456' })).status, 400);
});
test('student cannot create courses, and teacher cannot modify other teachers courses', async () => {
  const agent = request.agent(app); await register(agent);
  const course = { title: 'Test course', description: 'A sufficiently long course description.', category_id: null, status: 'published' };
  assert.equal((await agent.post('/api/courses').set(headers).send(course)).status, 403);
  users[1].role = 'teacher';
  assert.equal((await agent.patch('/api/courses/123').set(headers).send(course)).status, 403);
});
test('course input is validated and unpublished courses are hidden', async () => {
  const agent = request.agent(app); await login(agent);
  assert.equal((await agent.post('/api/courses').set(headers).send({ title: '' })).status, 422);
  assert.equal((await agent.get('/api/courses/99')).status, 404);
  assert.equal((await agent.get('/api/courses/not-an-id')).status, 400);
});
test('admin cannot change own permissions and invalid roles are rejected', async () => {
  const agent = request.agent(app); await login(agent);
  assert.equal((await agent.patch('/api/admin/users/1').set(headers).send({ role: 'student', status: 'active' })).status, 400);
  assert.equal((await agent.patch('/api/admin/users/2').set(headers).send({ role: 'superuser', status: 'active' })).status, 422);
});
test('database outages produce a safe actionable response', async () => {
  repo.health = async () => { throw Object.assign(new Error('private connection detail'), { code: 'ER_ACCESS_DENIED_ERROR' }); };
  const res = await request(app).get('/api/health'); assert.equal(res.status, 503); assert.doesNotMatch(JSON.stringify(res.body), /private connection detail/);
});
