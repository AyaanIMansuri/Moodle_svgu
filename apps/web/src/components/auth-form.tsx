'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, ShieldCheck } from 'lucide-react';
import { Logo, Notice } from './ui';
import { useAuth } from './auth';
import { api, type User } from '@/lib/api';

type AuthMode = 'login' | 'register' | 'faculty-login' | 'faculty-register' | 'admin-login' | 'admin-register' | 'forgot-password' | 'reset-password';

const titles: Record<AuthMode, string> = {
  login: 'Welcome back.',
  register: 'Your next chapter starts here.',
  'faculty-login': 'Welcome back, faculty.',
  'faculty-register': 'Start teaching with EduLearn.',
  'admin-login': 'Admin sign in.',
  'admin-register': 'Create an admin account.',
  'forgot-password': 'Let’s get you back in.',
  'reset-password': 'A fresh start.',
};

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const params = useSearchParams();
  const { setUser } = useAuth();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resetUrl, setResetUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register' || mode === 'faculty-register' || mode === 'admin-register';
  const isLogin = mode === 'login' || mode === 'faculty-login' || mode === 'admin-login';
  const isFaculty = mode === 'faculty-login' || mode === 'faculty-register';
  const isAdmin = mode === 'admin-login' || mode === 'admin-register';
  const isRoleAuth = isFaculty || isAdmin;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setResetUrl('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const body: Record<string, FormDataEntryValue | string> = Object.fromEntries(form);
    if (mode === 'reset-password') body.token = params.get('token') || '';

    try {
      const endpoint = mode === 'faculty-register'
        ? 'register-faculty'
        : mode === 'admin-register'
          ? 'register-admin'
        : mode === 'faculty-login' || mode === 'admin-login'
          ? 'login'
          : mode;
      const result = await api<{ user?: User; message?: string; resetUrl?: string }>(`/auth/${endpoint}`, 'POST', body);

      const wrongRole = result.user && ((isFaculty && result.user.role !== 'teacher' && result.user.role !== 'admin') || (isAdmin && result.user.role !== 'admin'));
      if (result.user && wrongRole) {
        await api('/auth/logout', 'POST');
        setUser(null);
        setError(isAdmin ? 'This account does not have administrator access.' : 'This is a student account. Sign in through the student login page instead.');
      } else if (result.user) {
        setUser(result.user);
        router.push('/dashboard');
      } else {
        setSuccess(result.message || 'Done.');
        if (result.resetUrl) setResetUrl(result.resetUrl);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  let accountSwitch = null;
  if (mode === 'login') {
    accountSwitch = <>New to EduLearn? <Link href="/register">Create an account <ArrowUpRight size={14} /></Link></>;
  } else if (mode === 'faculty-login') {
    accountSwitch = <>New faculty member? <Link href="/faculty/register">Register <ArrowUpRight size={14} /></Link></>;
  } else if (mode === 'faculty-register') {
    accountSwitch = <>Already have a faculty account? <Link href="/faculty/login">Sign in <ArrowUpRight size={14} /></Link></>;
  } else if (mode === 'register') {
    accountSwitch = <>Already have an account? <Link href="/login">Sign in <ArrowUpRight size={14} /></Link></>;
  } else if (mode === 'admin-login') {
    accountSwitch = <>Need an admin account? <Link href="/admin/register">Register with an invite code <ArrowUpRight size={14} /></Link></>;
  } else if (mode === 'admin-register') {
    accountSwitch = <>Already an administrator? <Link href="/admin/login">Sign in <ArrowUpRight size={14} /></Link></>;
  }

  const description = mode === 'register'
    ? 'Create a student account and make room for what’s next.'
    : mode === 'faculty-register'
      ? 'Create your faculty account and start building courses.'
      : mode === 'admin-register'
        ? 'Register a platform administrator using a trusted invite code.'
      : isLogin
        ? 'Good to see you. Pick up where you left off.'
        : 'Keep your account secure with a new password.';

  return (
    <main className={`auth-layout${isRoleAuth ? ` faculty-auth-layout${isAdmin ? ' admin-auth-layout' : ''}` : ''}`}>
      <aside className={`auth-aside${isRoleAuth ? ` faculty-auth-aside${isAdmin ? ' admin-auth-aside' : ''}` : ''}`}>
        <Logo light />
        <div>
          <div className="auth-drawing"><BookOpen size={100} strokeWidth={1} /><span>✦</span></div>
          <span className="eyebrow">{isFaculty ? 'TEACH. INSPIRE. GROW.' : isAdmin ? 'LEAD. SUPPORT. IMPROVE.' : 'A LITTLE PROGRESS, EVERY DAY'}</span>
          <h2>{isFaculty ? <>Share what<br />you <em>know.</em></> : isAdmin ? <>Keep your<br />campus <em>moving.</em></> : <>There&apos;s always<br />more to <em>discover.</em></>}</h2>
          <p>{isFaculty ? 'Create courses, share your expertise, and help learners find their next chapter.' : isAdmin ? 'Manage people, courses, and the learning experience from one secure workspace.' : 'One course. One new idea. One step closer to the person you want to become.'}</p>
        </div>
        <small><ShieldCheck size={16} /> A secure space for curious minds.</small>
      </aside>

      <section className={`auth-main${isRoleAuth ? ` faculty-auth-main${isAdmin ? ' admin-auth-main' : ''}` : ''}`}>
        {isRoleAuth
          ? <div className={`faculty-auth-top${isAdmin ? ' admin-auth-top' : ''}`}><Logo /><Link href="/">Back to EduLearn</Link></div>
          : <Link href="/" className="back-link">← Back to EduLearn</Link>}
        <div className="auth-form-wrap">
          {isRoleAuth && <div className={`faculty-auth-mark${isAdmin ? ' admin-auth-mark' : ''}`}><BookOpen size={19} /><span>EDULEARN <i>/</i> {isAdmin ? 'ADMINISTRATION' : 'FACULTY'}</span></div>}
          <span className="eyebrow">{isFaculty ? 'FACULTY WORKSPACE' : isAdmin ? 'PLATFORM ADMINISTRATION' : isRegister ? 'JOIN THE LEARNING COMMUNITY' : 'YOUR LEARNING WORKSPACE'}</span>
          <h1>{titles[mode]}</h1>
          <p>{description}</p>
          <Notice>{error}</Notice>
          <Notice success>{success}</Notice>
          {resetUrl && <div className="local-reset-link"><p>This development reset link expires in 30 minutes.</p><Link href={resetUrl} className="button small">Open password reset <ArrowRight size={16} /></Link></div>}

          {!success && <form onSubmit={submit} className="form">
            {isRegister && <label>Full name<input name="name" autoComplete="name" placeholder="Your full name" minLength={2} maxLength={100} required /></label>}
            {mode !== 'reset-password' && <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>}
            {(mode === 'faculty-register' || mode === 'admin-register') && <>
              <label>{isAdmin ? 'Administrator registration code' : 'Faculty registration code'}<input name="inviteCode" autoComplete="off" placeholder="Provided by your system owner" maxLength={256} required /></label>
            </>}
            {mode === 'faculty-register' && <>
              <label>Department<input name="department" placeholder="e.g. Computer Science" minLength={2} maxLength={120} required /></label>
              <label>Designation<input name="designation" placeholder="e.g. Lecturer" minLength={2} maxLength={120} required /></label>
              <label>Highest qualification<input name="qualification" placeholder="e.g. M.Sc. Computer Science" minLength={2} maxLength={160} required /></label>
              <label>Specialization <small>(optional)</small><input name="specialization" placeholder="e.g. Data science" maxLength={160} /></label>
              <label>Phone number <small>(optional)</small><input name="phone" type="tel" autoComplete="tel" placeholder="Your contact number" maxLength={32} /></label>
              <label>Faculty bio <small>(optional)</small><textarea name="bio" rows={3} maxLength={2000} placeholder="A short introduction for learners" /></label>
            </>}
            {mode === 'admin-register' && <>
              <label>Department or institution<input name="department" placeholder="e.g. SVGU Administration" minLength={2} maxLength={120} required /></label>
              <label>Administrator title<input name="title" placeholder="e.g. Platform administrator" minLength={2} maxLength={120} required /></label>
              <label>Phone number <small>(optional)</small><input name="phone" type="tel" autoComplete="tel" placeholder="Your contact number" maxLength={32} /></label>
            </>}
            {['login', 'register', 'faculty-login', 'faculty-register', 'admin-login', 'admin-register', 'reset-password'].includes(mode) && <label>
              <span className="label-row">Password{isLogin && <Link href="/forgot-password">Forgot password?</Link>}</span>
              <input name="password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} placeholder={isLogin ? 'Enter your password' : 'At least 12 characters'} minLength={isLogin ? 1 : 12} maxLength={128} required />
            </label>}
            <button className="button" disabled={busy}>
              {busy ? 'Please wait…' : isLogin ? 'Sign in to your workspace' : mode === 'register' || mode === 'faculty-register' || mode === 'admin-register' ? (isAdmin ? 'Create admin account' : isFaculty ? 'Create faculty account' : 'Create your account') : mode === 'forgot-password' ? 'Send reset link' : 'Save new password'}
              <ArrowRight size={18} />
            </button>
          </form>}

          {accountSwitch && <p className="auth-switch">{accountSwitch}</p>}
          {mode === 'register' && <div className="form-footnote">Teacher and administrator accounts are created by your institution&apos;s administrator.</div>}
          {mode === 'faculty-register' && <div className="form-footnote">Faculty registration is invite-only. Ask your EduLearn administrator for a registration code.</div>}
          {(mode === 'faculty-register' || mode === 'admin-register') && <div className="form-footnote">{isAdmin ? 'Admin registration is invite-only. Keep the registration code restricted to trusted platform owners.' : 'Faculty registration is invite-only. Ask your EduLearn administrator for a registration code.'}</div>}
        </div>
        <small className="auth-copyright">© {new Date().getFullYear()} EduLearn. Keep growing.</small>
      </section>
    </main>
  );
}
