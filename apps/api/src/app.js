import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import nodemailer from 'nodemailer';
import { createHash, timingSafeEqual } from 'node:crypto';
import { token, digest, hashPassword, verifyPassword, publicUser } from './security.js';

const password = z.string().min(12, 'Use at least 12 characters.').max(128);
const name = z.string().trim().min(2).max(100);
const email = z.email().max(190).transform(x => x.toLowerCase());
const courseSchema = z.object({ title: z.string().trim().min(3).max(160), description: z.string().trim().min(20).max(20000), category_id: z.number().int().positive().nullable(), status: z.enum(['draft', 'published', 'archived']) });
const fail = (status, message) => Object.assign(new Error(message), { status });
const id = value => { if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) throw fail(400, 'Invalid record ID.'); return Number(value); };

export function createApp({ repo, config, mailer }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet(), express.json({ limit: '64kb' }), cookieParser());
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use('/api', (req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && (req.get('origin') !== config.origin || req.get('x-edulearn-request') !== '1')) return next(fail(403, 'Request origin could not be verified.'));
    next();
  });
  const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many requests. Please try again in 15 minutes.' } });
  const contactLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Please wait before sending another message.' } });
  const writeLimit = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many requests. Please try again shortly.' } });
  app.use('/api', writeLimit);
  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.production, path: '/' };
  async function session(req, _res, next) {
    const value = req.cookies.edulearn_session;
    req.user = typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) ? await repo.sessionUser(digest(value)) : null;
    if (!req.user || req.user.status !== 'active') throw fail(401, 'Please sign in to continue.');
    next();
  }
  const roles = (...allowed) => (req, _res, next) => {
    if (!allowed.includes(req.user.role)) throw fail(403, 'You do not have permission to perform this action.');
    next();
  };
  async function issueSession(res, user) {
    const value = token();
    await repo.createSession(digest(value), user.id, new Date(Date.now() + 7 * 86400000));
    res.cookie('edulearn_session', value, { ...cookieOptions, maxAge: 7 * 86400000 });
  }
  app.get('/api/health', async (_req, res) => { await repo.health(); res.json({ status: 'ok', database: 'connected' }); });
  app.post('/api/contact', contactLimit, async (req, res) => {
    const data = z.object({
      name,
      email,
      topic: z.enum(['courses', 'account', 'faculty', 'technical', 'other']),
      message: z.string().trim().min(10).max(3000)
    }).parse(req.body);
    const recipient = process.env.CONTACT_EMAIL;
    if ((!mailer && !process.env.SMTP_HOST) || !recipient || !process.env.MAIL_FROM) {
      return res.status(503).json({ message: 'The contact form is not available yet. Please contact your institution administrator.' });
    }
    const transport = mailer || nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_PORT === '465',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined
    });
    await transport.sendMail({
      from: process.env.MAIL_FROM,
      to: recipient,
      replyTo: data.email,
      subject: `EduLearn contact: ${data.topic}`,
      text: `From: ${data.name} <${data.email}>\nTopic: ${data.topic}\n\n${data.message}`
    });
    res.status(201).json({ message: 'Thanks for reaching out. Your message has been sent.' });
  });
  app.post('/api/auth/register', authLimit, async (req, res) => {
    const data = z.object({ name, email, password }).parse(req.body);
    const user = await repo.createUser({ name: data.name, email: data.email, password_hash: await hashPassword(data.password), role: 'student' });
    await issueSession(res, user);
    res.status(201).json({ user: publicUser(user) });
  });
  app.post(['/api/auth/register-faculty', '/api/auth/faculty-register'], authLimit, async (req, res) => {
    const data = z.object({
      name, email, password, inviteCode: z.string().min(1).max(256),
      department: z.string().trim().min(2).max(120),
      designation: z.string().trim().min(2).max(120),
      qualification: z.string().trim().min(2).max(160),
      specialization: z.string().trim().max(160).optional(),
      phone: z.string().trim().max(32).optional(),
      bio: z.string().trim().max(2000).optional()
    }).parse(req.body);
    if (!config.facultyRegistrationCode) throw fail(503, 'Faculty registration is not configured. Contact your administrator.');
    const submittedCode = createHash('sha256').update(data.inviteCode).digest();
    const expectedCode = createHash('sha256').update(config.facultyRegistrationCode).digest();
    if (!timingSafeEqual(submittedCode, expectedCode)) throw fail(403, 'The faculty registration code is incorrect. Contact your administrator.');
    const user = await repo.createUser({
      name: data.name, email: data.email, password_hash: await hashPassword(data.password), role: 'teacher',
      facultyProfile: { department: data.department, designation: data.designation, qualification: data.qualification, specialization: data.specialization, phone: data.phone, bio: data.bio }
    });
    await issueSession(res, user);
    res.status(201).json({ user: publicUser(user) });
  });
  app.post(['/api/auth/register-admin', '/api/auth/admin-register'], authLimit, async (req, res) => {
    const data = z.object({ name, email, password, inviteCode: z.string().min(1).max(256), department: z.string().trim().min(2).max(120), title: z.string().trim().min(2).max(120), phone: z.string().trim().max(32).optional() }).parse(req.body);
    if (!config.adminRegistrationCode) throw fail(503, 'Admin registration is not configured. Contact your system owner.');
    const submittedCode = createHash('sha256').update(data.inviteCode).digest();
    const expectedCode = createHash('sha256').update(config.adminRegistrationCode).digest();
    if (!timingSafeEqual(submittedCode, expectedCode)) throw fail(403, 'The admin registration code is incorrect.');
    const user = await repo.createUser({ name: data.name, email: data.email, password_hash: await hashPassword(data.password), role: 'admin', adminProfile: { department: data.department, title: data.title, phone: data.phone } });
    await issueSession(res, user);
    res.status(201).json({ user: publicUser(user) });
  });
  // Precomputed fallback ensures unknown emails still execute password derivation.
  const fallbackHash = hashPassword(token());
  app.post('/api/auth/login', authLimit, async (req, res) => {
    const data = z.object({ email, password: z.string().min(1).max(128) }).parse(req.body);
    const user = await repo.findUserByEmail(data.email);
    const valid = await verifyPassword(data.password, user?.password_hash || await fallbackHash);
    if (!valid || !user || user.status !== 'active') throw fail(401, 'Email or password is incorrect, or the account is unavailable.');
    if (req.cookies.edulearn_session) await repo.deleteSession(digest(req.cookies.edulearn_session));
    await issueSession(res, user);
    res.json({ user: publicUser(user) });
  });
  app.post('/api/auth/logout', async (req, res) => {
    if (req.cookies.edulearn_session) await repo.deleteSession(digest(req.cookies.edulearn_session));
    res.clearCookie('edulearn_session', cookieOptions).json({ message: 'Signed out.' });
  });
  app.get('/api/auth/me', session, (req, res) => res.json({ user: publicUser(req.user) }));
  app.patch('/api/profile', session, async (req, res) => {
    const data = z.object({ name }).parse(req.body);
    await repo.updateProfile(req.user.id, data.name);
    res.json({ user: publicUser({ ...req.user, name: data.name }) });
  });
  app.get('/api/faculty/profile', session, roles('teacher'), async (req, res) => {
    const profile = await repo.facultyProfile(req.user.id);
    if (!profile) throw fail(404, 'Faculty profile not found.');
    res.json({ profile });
  });
  app.patch('/api/faculty/profile', session, roles('teacher'), async (req, res) => {
    const profile = z.object({
      department: z.string().trim().min(2).max(120),
      designation: z.string().trim().min(2).max(120),
      qualification: z.string().trim().min(2).max(160),
      specialization: z.string().trim().max(160).optional(),
      phone: z.string().trim().max(32).optional(),
      bio: z.string().trim().max(2000).optional()
    }).parse(req.body);
    await repo.updateFacultyProfile(req.user.id, profile);
    res.json({ profile: { ...profile, specialization: profile.specialization || null, phone: profile.phone || null, bio: profile.bio || null } });
  });
  app.put('/api/profile/password', session, authLimit, async (req, res) => {
    const data = z.object({ currentPassword: z.string().max(128), password }).parse(req.body);
    if (!await verifyPassword(data.currentPassword, req.user.password_hash)) throw fail(400, 'Current password is incorrect.');
    await repo.updatePassword(req.user.id, await hashPassword(data.password));
    res.clearCookie('edulearn_session', cookieOptions).json({ message: 'Password changed. Please sign in again.' });
  });
  app.post('/api/auth/forgot-password', authLimit, async (req, res) => {
    const data = z.object({ email }).parse(req.body);
    const hasMail = !!mailer || !!process.env.SMTP_HOST;
    if (!hasMail && !config.devResetLink) throw fail(503, 'Password reset email is not configured. Contact your administrator.');
    const user = await repo.findUserByEmail(data.email);
    let resetUrl;
    if (user && user.status === 'active') {
      const value = token();
      await repo.createReset(digest(value), user.id, new Date(Date.now() + 30 * 60000));
      resetUrl = `${config.origin}/reset-password?token=${value}`;
      if (hasMail) {
        const transport = mailer || nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_PORT === '465', auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined });
        await transport.sendMail({ from: process.env.MAIL_FROM, to: user.email, subject: 'Reset your EduLearn password', text: `Reset your password within 30 minutes: ${resetUrl}` });
      }
    }
    res.json({ message: hasMail ? 'If an active account exists, a password reset link has been sent.' : 'If an active account exists, a local password reset link is ready.', ...(config.devResetLink && !hasMail && resetUrl ? { resetUrl } : {}) });
  });
  app.post('/api/auth/reset-password', authLimit, async (req, res) => {
    const data = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), password }).parse(req.body);
    if (!await repo.resetPassword(digest(data.token), await hashPassword(data.password))) throw fail(400, 'This reset link has expired or has already been used.');
    res.clearCookie('edulearn_session', cookieOptions).json({ message: 'Password reset. You can now sign in.' });
  });
  app.get('/api/dashboard', session, async (req, res) => res.json(await repo.dashboard(req.user)));
  app.get('/api/admin/users', session, roles('admin'), async (_req, res) => res.json({ users: await repo.users() }));
  app.post('/api/admin/users', session, roles('admin'), async (req, res) => {
    const data = z.object({ name, email, password, role: z.enum(['admin', 'teacher', 'student']) }).parse(req.body);
    const user = await repo.createUser({ ...data, password_hash: await hashPassword(data.password) });
    res.status(201).json({ user: publicUser(user) });
  });
  app.patch('/api/admin/users/:id', session, roles('admin'), async (req, res) => {
    const data = z.object({ role: z.enum(['admin', 'teacher', 'student']), status: z.enum(['active', 'suspended']) }).parse(req.body);
    const targetId = id(req.params.id);
    if (targetId === req.user.id) throw fail(400, 'Ask another administrator to change your permissions.');
    const result = await repo.updateUser(req.user.id, targetId, data.role, data.status);
    if (result === 'missing') throw fail(404, 'User not found.');
    if (result === 'last-admin') throw fail(409, 'The platform needs at least one active administrator.');
    if (result === 'owns-courses') throw fail(409, 'This teacher owns courses and cannot become a student.');
    res.json({ message: 'User updated. Their existing sessions have been revoked.' });
  });
  app.get('/api/categories', async (_req, res) => res.json({ categories: await repo.categories() }));
  app.post('/api/categories', session, roles('admin'), async (req, res) => {
    const data = z.object({ name }).parse(req.body);
    await repo.createCategory(data.name);
    res.status(201).json({ message: 'Category created.' });
  });
  app.get('/api/courses', async (req, res) => {
    const search = z.string().max(100).parse(req.query.search || '');
    res.json({ courses: await repo.courses(null, search) });
  });
  app.get('/api/my-courses', session, async (req, res) => res.json({ courses: req.user.role === 'student' ? await repo.enrollments(req.user.id) : (await repo.courses(req.user)).filter(c => req.user.role === 'admin' || c.teacher_id === req.user.id) }));
  app.get('/api/courses/:id', async (req, res) => {
    const course = await repo.findCourse(id(req.params.id));
    if (!course || course.status !== 'published') throw fail(404, 'Published course not found.');
    res.json({ course });
  });
  app.post('/api/courses', session, roles('admin', 'teacher'), async (req, res) => {
    const data = courseSchema.parse(req.body);
    const slug = `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'course'}-${token().slice(0, 10)}`;
    const result = await repo.saveCourse(req.user, { ...data, slug });
    res.status(201).json({ id: result, message: 'Course created.' });
  });
  app.patch('/api/courses/:id', session, roles('admin', 'teacher'), async (req, res) => {
    const result = await repo.saveCourse(req.user, courseSchema.parse(req.body), id(req.params.id));
    if (result === 'missing') throw fail(404, 'Course not found.');
    if (result === 'forbidden') throw fail(403, 'You can only edit your own courses.');
    res.json({ message: 'Course updated.' });
  });
  app.post('/api/courses/:id/enroll', session, roles('student'), async (req, res) => {
    if (!await repo.enroll(req.user.id, id(req.params.id))) throw fail(404, 'Published course not found.');
    res.json({ message: 'You are enrolled. Find this course in My courses.' });
  });
  app.delete('/api/courses/:id/enroll', session, roles('student'), async (req, res) => {
    await repo.unenroll(req.user.id, id(req.params.id)); res.json({ message: 'Enrollment removed.' });
  });
  app.use('/api', (_req, _res, next) => next(fail(404, 'Endpoint not found.')));
  app.use((error, _req, res, _next) => {
    if (error instanceof z.ZodError) return res.status(422).json({ message: error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(' ') });
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A record with these details already exists.' });
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(422).json({ message: 'The selected related record does not exist.' });
    if (['ECONNREFUSED', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR', 'ER_NO_SUCH_TABLE'].includes(error.code)) return res.status(503).json({ message: 'Database is unavailable. Check the API environment settings and run the migrations.' });
    if (!error.status) console.error('Request failed:', error.code || error.name);
    res.status(error.status || 500).json({ message: error.status && error.status < 500 ? error.message : 'An unexpected error occurred. Please try again.' });
  });
  return app;
}
