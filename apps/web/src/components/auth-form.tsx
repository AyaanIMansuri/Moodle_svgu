'use client';
import { useState, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, ShieldCheck } from 'lucide-react';
import { Logo, Notice } from './ui';
import { useAuth } from './auth';
import { api, User } from '@/lib/api';
export function AuthForm({ mode }: { mode: 'login' | 'register' | 'forgot-password' | 'reset-password' }) {
  const router = useRouter(); const params = useSearchParams(); const { setUser } = useAuth();
  const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [busy, setBusy] = useState(false);
  const titles = { login: 'Welcome back.', register: 'Your next chapter starts here.', 'forgot-password': 'Let’s get you back in.', 'reset-password': 'A fresh start.' };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSuccess(''); setBusy(true);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form);
    if (mode === 'reset-password') body.token = params.get('token') || '';
    try {
      const result = await api<{ user?: User; message?: string }>(`/auth/${mode}`, 'POST', body);
      if (result.user) { setUser(result.user); router.push('/dashboard'); }
      else setSuccess(result.message || 'Done.');
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <main className="auth-layout"><aside className="auth-aside"><Logo light/><div><div className="auth-drawing"><BookOpen size={100} strokeWidth={1}/><span>✦</span></div><span className="eyebrow">A LITTLE PROGRESS, EVERY DAY</span><h2>There&apos;s always<br/>more to <em>discover.</em></h2><p>One course. One new idea. One step closer to the person you want to become.</p></div><small><ShieldCheck size={16}/> A secure space for curious minds.</small></aside><section className="auth-main"><Link href="/" className="back-link">← Back to EduLearn</Link><div className="auth-form-wrap"><span className="eyebrow">{mode === 'register' ? 'JOIN THE LEARNING COMMUNITY' : 'YOUR LEARNING WORKSPACE'}</span><h1>{titles[mode]}</h1><p>{mode === 'register' ? 'Create a student account and make room for what’s next.' : mode === 'login' ? 'Good to see you. Pick up where you left off.' : 'Keep your account secure with a new password.'}</p><Notice>{error}</Notice><Notice success>{success}</Notice>{!success && <form onSubmit={submit} className="form">{mode === 'register' && <label>Full name<input name="name" autoComplete="name" placeholder="Your full name" minLength={2} maxLength={100} required/></label>}{mode !== 'reset-password' && <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>}{['login', 'register', 'reset-password'].includes(mode) && <label><span className="label-row">Password{mode === 'login' && <Link href="/forgot-password">Forgot password?</Link>}</span><input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'login' ? 'Enter your password' : 'At least 12 characters'} minLength={mode === 'login' ? 1 : 12} maxLength={128} required/></label>}<button className="button" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in to your workspace' : mode === 'register' ? 'Create your account' : mode === 'forgot-password' ? 'Send reset link' : 'Save new password'}<ArrowRight size={18}/></button></form>}<p className="auth-switch">{mode === 'login' ? <>New to EduLearn? <Link href="/register">Create an account <ArrowUpRight size={14}/></Link></> : <>Already have an account? <Link href="/login">Sign in <ArrowUpRight size={14}/></Link></>}</p>{mode === 'register' && <div className="form-footnote">Teacher and administrator accounts are created by your institution&apos;s administrator.</div>}</div><small className="auth-copyright">© {new Date().getFullYear()} EduLearn. Keep growing.</small></section></main>;
}
