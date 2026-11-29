import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, ArrowUpRight, BookOpen, CircleHelp, KeyRound, GraduationCap, UserRoundPlus } from 'lucide-react';
import { PublicHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'FAQs | EduLearn', description: 'Answers to common questions about EduLearn accounts, courses, enrollment, and teaching.' };

const questions = [
  { icon: UserRoundPlus, question: 'How do I create an account?', answer: <>Choose <Link href="/register">Get started</Link> and register as a student. Faculty and administrator access is managed separately by your institution.</> },
  { icon: BookOpen, question: 'How do I find and enroll in a course?', answer: <>Browse the <Link href="/courses">course catalog</Link>, open a published course, then sign in with a student account to enroll. Your enrolled courses appear in your dashboard.</> },
  { icon: KeyRound, question: 'I forgot my password. What should I do?', answer: <>Use the <Link href="/forgot-password">password reset page</Link>. If your institution hasn&apos;t enabled email resets, contact its EduLearn administrator for help.</> },
  { icon: GraduationCap, question: 'How can I teach on EduLearn?', answer: <>Visit the <Link href="/faculty">faculty page</Link> to learn how faculty accounts and course publishing work. Your institution may require an invitation.</> },
  { icon: CircleHelp, question: 'Where are lessons and assignments?', answer: <>Course discovery and enrollment are available now. Lesson delivery and assessments are planned for a later release. See <Link href="/about">About EduLearn</Link> for more about the current release.</> }
];

export default function FaqPage() {
  return <>
    <PublicHeader />
    <main className="faq-page">
      <Link className="back-link" href="/"><ArrowLeft size={16}/>Back to home</Link>
      <header className="faq-heading"><span className="eyebrow">A FEW HELPFUL ANSWERS</span><h1>Frequently asked<br/><em>questions.</em></h1><p>Start here for the essentials. If you need a hand with something else, we&apos;re happy to help.</p></header>
      <section className="faq-list" aria-label="Frequently asked questions">{questions.map(({ icon: Icon, question, answer }, index) => <article className="faq-item" key={question}><span className="faq-number">{String(index + 1).padStart(2, '0')}</span><span className="faq-icon"><Icon size={19}/></span><div><h2>{question}</h2><p>{answer}</p></div></article>)}</section>
      <section className="faq-contact"><div><span className="eyebrow">NEED A LITTLE MORE HELP?</span><h2>We&apos;re one message away.</h2><p>Tell us what you&apos;re looking for and we&apos;ll point you in the right direction.</p></div><Link className="button" href="/contact">Contact us <ArrowUpRight size={17}/></Link></section>
    </main>
    <footer className="public-footer"><span>© {new Date().getFullYear()} EduLearn</span><nav aria-label="Footer navigation"><Link href="/about">About</Link><Link href="/faq">FAQs</Link><Link href="/contact">Contact us</Link></nav></footer>
  </>;
}
