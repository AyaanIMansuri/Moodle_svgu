'use client';

import { useState, type FormEvent } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';

type Topic = 'courses' | 'account' | 'faculty' | 'technical' | 'other';

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      name: String(form.get('name') || ''),
      email: String(form.get('email') || ''),
      topic: String(form.get('topic') || 'other') as Topic,
      message: String(form.get('message') || '')
    };
    try {
      await api('/contact', 'POST', payload);
      setSent(true);
      formElement.reset();
    } catch (cause) {
      setError((cause as Error).message || 'Your message could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <div className="contact-success" role="status"><span><CheckCircle2 size={22}/></span><div><strong>Message sent</strong><p>Thanks for reaching out. We&apos;ll be in touch.</p></div><button className="text-button" type="button" onClick={() => setSent(false)}>Send another message</button></div>;

  return <form className="form contact-form" onSubmit={submit}>
    {error && <p className="contact-error" role="alert">{error}</p>}
    <div className="contact-field-row">
      <label>Your name<input name="name" type="text" autoComplete="name" placeholder="e.g. Alex Morgan" minLength={2} maxLength={100} required /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={190} required /></label>
    </div>
    <label>What can we help with?
      <select name="topic" defaultValue="courses">
        <option value="courses">Courses and enrollment</option>
        <option value="account">My account</option>
        <option value="faculty">Teaching with EduLearn</option>
        <option value="technical">Technical issue</option>
        <option value="other">Something else</option>
      </select>
    </label>
    <label>Your message<textarea name="message" rows={5} minLength={10} maxLength={3000} placeholder="Tell us a little more so we can point you in the right direction…" required /></label>
    <div className="contact-submit-row"><p>We&apos;ll use your email only to reply to this message.</p><button className="button" type="submit" disabled={busy}>{busy ? 'Sending…' : <>Send message <ArrowUpRight size={17}/></>}</button></div>
  </form>;
}
