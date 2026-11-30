import mysql from 'mysql2/promise';
import { config } from './config.js';
const pool = mysql.createPool(config.db);
pool.on('connection', connection => connection.query("SET time_zone = '+00:00'"));
const rows = async (sql, values = [], db = pool) => (await db.execute(sql, values))[0];
async function transaction(fn) {
  const db = await pool.getConnection();
  try { await db.beginTransaction(); const result = await fn(db); await db.commit(); return result; }
  catch (error) { await db.rollback(); throw error; }
  finally { db.release(); }
}
export const repository = {
  health: () => rows('SELECT 1'),
  findUserByEmail: async email => (await rows('SELECT * FROM users WHERE email=?', [email]))[0],
  findUser: async id => (await rows('SELECT * FROM users WHERE id=?', [id]))[0],
  createUser: async user => {
    const id = await transaction(async db => {
      const result = await rows('INSERT INTO users(name,email,password_hash,role) VALUES (?,?,?,?)', [user.name, user.email, user.password_hash, user.role], db);
      if (user.role === 'teacher') {
        const profile = user.facultyProfile || {};
        await rows('INSERT INTO faculty(user_id,department,designation,qualification,specialization,phone,bio) VALUES (?,?,?,?,?,?,?)', [result.insertId, profile.department || null, profile.designation || null, profile.qualification || null, profile.specialization || null, profile.phone || null, profile.bio || null], db);
      } else if (user.role === 'admin') {
        const profile = user.adminProfile || {};
        await rows('INSERT INTO admins(user_id,department,title,phone) VALUES (?,?,?,?)', [result.insertId, profile.department || null, profile.title || null, profile.phone || null], db);
      }
      return result.insertId;
    });
    return { ...user, id, status: 'active' };
  },
  createSession: (hash, userId, expiry) => rows('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES (?,?,?)', [hash, userId, expiry]),
  sessionUser: async hash => (await rows('SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP()', [hash]))[0],
  deleteSession: hash => rows('DELETE FROM sessions WHERE token_hash=?', [hash]),
  updateProfile: (id, name) => rows('UPDATE users SET name=? WHERE id=?', [name, id]),
  facultyProfile: async userId => (await rows('SELECT department,designation,qualification,specialization,phone,bio FROM faculty WHERE user_id=?', [userId]))[0] || null,
  updateFacultyProfile: (userId, profile) => rows('UPDATE faculty SET department=?,designation=?,qualification=?,specialization=?,phone=?,bio=? WHERE user_id=?', [profile.department, profile.designation, profile.qualification, profile.specialization || null, profile.phone || null, profile.bio || null, userId]),
  updatePassword: (id, password) => transaction(async db => {
    await rows('UPDATE users SET password_hash=? WHERE id=?', [password, id], db);
    await rows('DELETE FROM sessions WHERE user_id=?', [id], db);
    await rows('DELETE FROM password_resets WHERE user_id=?', [id], db);
  }),
  createReset: (hash, id, expiry) => rows('INSERT INTO password_resets(token_hash,user_id,expires_at) VALUES (?,?,?) ON DUPLICATE KEY UPDATE token_hash=VALUES(token_hash), expires_at=VALUES(expires_at)', [hash, id, expiry]),
  resetPassword: (hash, password) => transaction(async db => {
    const reset = (await rows('SELECT * FROM password_resets WHERE token_hash=? AND expires_at>UTC_TIMESTAMP() FOR UPDATE', [hash], db))[0];
    if (!reset) return false;
    await rows('UPDATE users SET password_hash=? WHERE id=?', [password, reset.user_id], db);
    await rows('DELETE FROM sessions WHERE user_id=?', [reset.user_id], db);
    await rows('DELETE FROM password_resets WHERE user_id=?', [reset.user_id], db);
    return true;
  }),
  users: () => rows('SELECT id,name,email,role,status,created_at FROM users ORDER BY created_at DESC LIMIT 200'),
  updateUser: (actor, id, role, status) => transaction(async db => {
    // Lock administrators in a stable order so concurrent demotions cannot remove the last active admin.
    const admins = await rows("SELECT id FROM users WHERE role='admin' AND status='active' ORDER BY id FOR UPDATE", [], db);
    const target = (await rows('SELECT id,role,status FROM users WHERE id=? FOR UPDATE', [id], db))[0];
    if (!target) return 'missing';
    if (target.role === 'admin' && target.status === 'active' && (role !== 'admin' || status !== 'active') && admins.length <= 1) return 'last-admin';
    if (role === 'student' && target.role !== 'student') {
      const [count] = await rows('SELECT COUNT(*) AS n FROM courses WHERE teacher_id=?', [id], db);
      if (count.n) return 'owns-courses';
    }
    await rows('UPDATE users SET role=?,status=? WHERE id=?', [role, status, id], db);
    if (role === 'teacher') await rows('INSERT IGNORE INTO faculty(user_id) VALUES (?)', [id], db);
    if (role === 'admin') await rows('INSERT IGNORE INTO admins(user_id) VALUES (?)', [id], db);
    await rows('DELETE FROM sessions WHERE user_id=?', [id], db);
    await rows('INSERT INTO activity_logs(actor_id,action,entity_id) VALUES (?,?,?)', [actor, 'user.permissions.updated', id], db);
    return 'ok';
  }),
  categories: () => rows('SELECT * FROM course_categories ORDER BY name'),
  createCategory: name => rows('INSERT INTO course_categories(name) VALUES (?)', [name]),
  courses: (user, search = '') => {
    let scope = "c.status='published'";
    const values = [];
    if (user?.role === 'admin') scope = '1=1';
    if (user?.role === 'teacher') { scope = '(c.teacher_id=? OR c.status=\'published\')'; values.push(user.id); }
    values.push(`%${search}%`);
    return rows(`SELECT c.*, u.name AS teacher_name, cat.name AS category_name,
      (SELECT COUNT(*) FROM enrollments e WHERE e.course_id=c.id) AS student_count
      FROM courses c JOIN users u ON u.id=c.teacher_id LEFT JOIN course_categories cat ON cat.id=c.category_id
      WHERE ${scope} AND c.title LIKE ? ORDER BY c.created_at DESC LIMIT 200`, values);
  },
  findCourse: async id => (await rows('SELECT c.*,u.name AS teacher_name FROM courses c JOIN users u ON u.id=c.teacher_id WHERE c.id=?', [id]))[0],
  saveCourse: (user, course, id = null) => transaction(async db => {
    if (id) {
      const existing = (await rows('SELECT * FROM courses WHERE id=? FOR UPDATE', [id], db))[0];
      if (!existing) return 'missing';
      if (user.role !== 'admin' && existing.teacher_id !== user.id) return 'forbidden';
      await rows('UPDATE courses SET title=?,description=?,category_id=?,status=? WHERE id=?', [course.title, course.description, course.category_id, course.status, id], db);
    } else {
      const result = await rows('INSERT INTO courses(teacher_id,category_id,title,slug,description,status) VALUES (?,?,?,?,?,?)', [user.id, course.category_id, course.title, course.slug, course.description, course.status], db);
      id = result.insertId;
    }
    await rows('INSERT INTO activity_logs(actor_id,action,entity_id) VALUES (?,?,?)', [user.id, 'course.saved', id], db);
    return id;
  }),
  enroll: (userId, courseId) => transaction(async db => {
    const course = (await rows('SELECT status FROM courses WHERE id=? FOR UPDATE', [courseId], db))[0];
    if (!course || course.status !== 'published') return false;
    await rows('INSERT IGNORE INTO enrollments(student_id,course_id) VALUES (?,?)', [userId, courseId], db);
    return true;
  }),
  unenroll: (userId, courseId) => rows('DELETE FROM enrollments WHERE student_id=? AND course_id=?', [userId, courseId]),
  enrollments: userId => rows('SELECT c.*,u.name AS teacher_name FROM enrollments e JOIN courses c ON c.id=e.course_id JOIN users u ON u.id=c.teacher_id WHERE e.student_id=? ORDER BY e.created_at DESC', [userId]),
  dashboard: async (user, range = '30d') => {
    if (user.role === 'admin') {
      const [counts] = await rows("SELECT (SELECT COUNT(*) FROM users WHERE role='student') AS students, (SELECT COUNT(*) FROM users WHERE role='teacher') AS teachers, (SELECT COUNT(*) FROM courses) AS courses, (SELECT COUNT(*) FROM course_categories) AS subjects, (SELECT COUNT(*) FROM enrollments) AS enrollments, (SELECT COUNT(*) FROM courses WHERE status='published') AS published, (SELECT COUNT(*) FROM courses WHERE status='draft') AS drafts, (SELECT COUNT(*) FROM users WHERE status='active' AND role='student') AS active_students, (SELECT COUNT(*) FROM users WHERE status='suspended' AND role='student') AS inactive_students");
      const activity = await rows('SELECT a.action,a.created_at,u.name FROM activity_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT 8');
      const days = ({ '7d': 7, '30d': 30, '3m': 90, '1y': 365 })[range] || 30;
      const since = new Date(Date.now() - days * 86400000);
      const registrations = await rows("SELECT DATE(created_at) AS date, COUNT(*) AS count FROM users WHERE role='student' AND created_at>=? GROUP BY DATE(created_at) ORDER BY date", [since]);
      const enrollments = await rows('SELECT DATE(created_at) AS date, COUNT(*) AS count FROM enrollments WHERE created_at>=? GROUP BY DATE(created_at) ORDER BY date', [since]);
      const students = await rows("SELECT u.id,u.name,u.email,u.status,u.created_at,COUNT(e.id) AS enrolled_courses FROM users u LEFT JOIN enrollments e ON e.student_id=u.id WHERE u.role='student' GROUP BY u.id ORDER BY u.created_at DESC LIMIT 200");
      return { counts, courses: await repository.courses(user), activity, students, analytics: { range, registrations, enrollments } };
    }
    if (user.role === 'teacher') {
      const courses = (await repository.courses(user)).filter(c => c.teacher_id === user.id);
      return { counts: { courses: courses.length, published: courses.filter(c => c.status === 'published').length, students: courses.reduce((n, c) => n + c.student_count, 0) }, courses, activity: [] };
    }
    const courses = await repository.enrollments(user.id);
    return { counts: { enrolled: courses.length }, courses, activity: [] };
  }
};
export { pool };
