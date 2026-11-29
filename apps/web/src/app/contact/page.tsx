import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, ArrowUpRight, BookOpen, CircleHelp, GraduationCap, ShieldCheck } from 'lucide-react';
import { ContactForm } from '@/components/contact-form';
import { PublicHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Contact Us | EduLearn', description: 'Get help with EduLearn courses, account access, or teaching.' };

export default function ContactPage() {
  return <>
    <PublicHeader />
    <main className="contact-page">
      <section className="contact-hero">
        <div><span className="eyebrow">CONTACT EDULEARN</span><h1>Let&apos;s find the<br/><em>right way forward.</em></h1><p>Questions about a course, your account, or teaching with EduLearn? Tell us what you need and we&apos;ll help you find the next step.</p></div>
        <div className="contact-hero-mark" aria-hidden="true"><span className="contact-hero-ring"/><span className="contact-hero-icon"><GraduationCap size={57} strokeWidth={1.3}/></span><span className="contact-hero-note">Here to help<br/><small>one step at a time</small></span></div>
      </section>

      <div className="contact-content">
        <section className="contact-form-card">
          <div className="contact-card-heading"><span className="contact-card-icon"><BookOpen size={20}/></span><div><span className="eyebrow">WE&apos;RE LISTENING</span><h2>Send us a message</h2><p>Share a few details and we&apos;ll get back to you.</p></div></div>
          <ContactForm />
        </section>

        <aside className="contact-sidebar">
          <section className="contact-help-card"><span className="eyebrow">A QUICKER ANSWER</span><h2>Find what you need.</h2><p>These pages may help you get there sooner.</p>
            <Link href="/courses" className="contact-help-link"><span><BookOpen size={18}/></span><span><strong>Courses & enrollment</strong><small>Explore courses and how to join one</small></span><ArrowRight size={16}/></Link>
            <Link href="/faq" className="contact-help-link"><span><CircleHelp size={18}/></span><span><strong>Common questions</strong><small>Account, learning, and teaching help</small></span><ArrowRight size={16}/></Link>
            <Link href="/faculty" className="contact-help-link"><span><GraduationCap size={18}/></span><span><strong>For faculty</strong><small>Learn about teaching on EduLearn</small></span><ArrowRight size={16}/></Link>
          </section>
          <section className="contact-admin-card"><span className="contact-admin-icon"><ShieldCheck size={20}/></span><div><h3>Account access?</h3><p>For registration, suspended accounts, or institution-specific access, your EduLearn administrator can help.</p><Link className="text-link" href="/forgot-password">Reset your password <ArrowUpRight size={15}/></Link></div></section>
          <p className="contact-privacy">Please don&apos;t include passwords or other sensitive information in your message.</p>
        </aside>
      </div>

      <section className="contact-bottom"><div><span className="eyebrow">STILL EXPLORING?</span><h2>Your next chapter is just around the corner.</h2></div><Link className="button" href="/courses">Explore courses <ArrowUpRight size={17}/></Link></section>
    </main>
    <footer className="public-footer"><span>© {new Date().getFullYear()} EduLearn</span><nav aria-label="Footer navigation"><Link href="/about">About</Link><Link href="/faq">FAQs</Link><Link href="/contact">Contact us</Link></nav></footer>
  </>;
}
