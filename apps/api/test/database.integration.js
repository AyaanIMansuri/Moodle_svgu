import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { config } from '../src/config.js';
const testName = process.env.DB_TEST_NAME;
test('MySQL repository integration (requires a separate _test database)', { skip: !testName }, async t => {
  assert.match(testName, /^[a-zA-Z0-9_]+_test$/);
  assert.notEqual(testName, config.db.database);
  assert.equal(config.production, false);
  config.db.database = testName;
  const { repository: repo, pool } = await import('../src/repository.js');
  const ids = []; let courseId; let categoryId;
  try {
    const [tables] = await pool.query("SHOW TABLES LIKE 'users'");
    if (!tables.length) {
      const sql = await readFile(new URL('../database/migrations/001_foundation.sql', import.meta.url), 'utf8');
      // The initial schema contains no procedures or semicolons inside quoted strings.
      for (const statement of sql.split(';').map(s => s.trim()).filter(Boolean)) await pool.query(statement);
    }
    const key = randomBytes(8).toString('hex');
    const teacher = await repo.createUser({ name: 'Integration Teacher', email: `teacher-${key}@test.invalid`, password_hash: 'unused', role: 'teacher' }); ids.push(teacher.id);
    const student = await repo.createUser({ name: 'Integration Student', email: `student-${key}@test.invalid`, password_hash: 'unused', role: 'student' }); ids.push(student.id);
    const other = await repo.createUser({ name: 'Other Teacher', email: `other-${key}@test.invalid`, password_hash: 'unused', role: 'teacher' }); ids.push(other.id);
    const result = await repo.createCategory(`Integration ${key}`); categoryId = result.insertId;
    const course = { title: 'Integration course', slug: `integration-${key}`, description: 'A course created only for database integration checks.', category_id: categoryId, status: 'draft' };
    courseId = await repo.saveCourse(teacher, course);
    await t.test('draft courses are not public and reject enrollment', async () => {
      assert.equal((await repo.courses(null, 'Integration')).some(c => c.id === courseId), false);
      assert.equal(await repo.enroll(student.id, courseId), false);
    });
    await t.test('course ownership is enforced in the repository', async () => {
      assert.equal(await repo.saveCourse(other, { ...course, title: 'Unauthorized change' }, courseId), 'forbidden');
      assert.equal((await repo.findCourse(courseId)).title, course.title);
    });
    await t.test('published course accepts enrollment once and is discoverable', async () => {
      await repo.saveCourse(teacher, { ...course, status: 'published' }, courseId);
      assert.equal(await repo.enroll(student.id, courseId), true);
      assert.equal(await repo.enroll(student.id, courseId), true);
      assert.equal((await repo.enrollments(student.id)).filter(c => c.id === courseId).length, 1);
      assert.equal((await repo.courses(null)).some(c => c.id === courseId), true);
      assert.equal((await repo.dashboard(student)).counts.enrolled, 1);
    });
    await t.test('invalid foreign keys roll back the course save', async () => {
      await assert.rejects(repo.saveCourse(teacher, { ...course, slug: `invalid-${key}`, category_id: 999999999 }), { code: 'ER_NO_REFERENCED_ROW_2' });
      assert.equal((await repo.courses(teacher)).filter(c => c.slug === `invalid-${key}`).length, 0);
    });
    await t.test('password reset is consumed once and invalidates sessions', async () => {
      const sessionHash = 'a'.repeat(64); const resetHash = 'b'.repeat(64);
      await repo.createSession(sessionHash, student.id, new Date(Date.now() + 60000));
      await repo.createReset(resetHash, student.id, new Date(Date.now() + 60000));
      assert.equal(await repo.resetPassword(resetHash, 'new-hash'), true);
      assert.equal(await repo.resetPassword(resetHash, 'other-hash'), false);
      assert.equal(await repo.sessionUser(sessionHash), undefined);
      assert.equal((await repo.findUser(student.id)).password_hash, 'new-hash');
    });
    await t.test('unenrollment removes only the current student relationship', async () => {
      await repo.unenroll(student.id, courseId);
      assert.equal((await repo.enrollments(student.id)).length, 0);
      assert.ok(await repo.findCourse(courseId));
    });
  } finally {
    if (courseId) await pool.execute('DELETE FROM courses WHERE id=?', [courseId]);
    if (categoryId) await pool.execute('DELETE FROM course_categories WHERE id=?', [categoryId]);
    for (const id of ids) {
      await pool.execute('DELETE FROM activity_logs WHERE actor_id=?', [id]);
      await pool.execute('DELETE FROM users WHERE id=?', [id]);
    }
    await pool.end();
  }
});
