import Link from 'next/link';
import { BookOpen, ArrowUpRight, ArrowRight, Layers3, GraduationCap, Menu } from 'lucide-react';
import { Course } from '@/lib/api';
export function Logo({ light = false }: { light?: boolean }) {
  return <Link href="/" className={`brand ${light ? 'light' : ''}`} aria-label="EduLearn home"><span className="brand-icon"><GraduationCap size={24} strokeWidth={1.8}/></span>edu<span>learn<span className="brand-dot">.</span></span></Link>;
}
export function PublicHeader() {
  return <header className="public-header"><Logo/><nav aria-label="Main navigation"><Link href="/courses">Explore courses</Link><Link href="/faculty">Faculty</Link><Link href="/faq">FAQs</Link><Link href="/about">About us</Link><Link href="/contact">Contact</Link></nav><details className="public-mobile-menu"><summary><Menu size={17}/><span>Menu</span></summary><nav aria-label="Mobile navigation"><Link href="/courses">Explore courses</Link><Link href="/faculty">Faculty</Link><Link href="/faq">FAQs</Link><Link href="/about">About us</Link><Link href="/contact">Contact us</Link></nav></details><div className="header-actions"><Link className="text-link" href="/login">Sign in</Link><Link className="button small" href="/register">Get started <ArrowUpRight size={16}/></Link></div></header>;
}
export function Empty({ title, text, href, label }: { title: string; text: string; href?: string; label?: string }) {
  return <div className="empty"><span className="empty-icon"><BookOpen size={28}/></span><h3>{title}</h3><p>{text}</p>{href && <Link className="button small" href={href}>{label} <ArrowRight size={16}/></Link>}</div>;
}
export function CourseCard({ course, action }: { course: Course; action?: React.ReactNode }) {
  const art = <><span className="art-category">{course.category_name || 'Learning'}</span><Layers3 size={72} strokeWidth={1}/><span className="art-number">{String(course.id).padStart(2, '0')}</span></>;
  return <article className="course-card">{course.status === 'published' ? <Link href={`/courses/${course.id}`} className={`course-art art-${course.id % 4}`} aria-label={`View ${course.title}`}>{art}</Link> : <div className={`course-art art-${course.id % 4}`}>{art}</div>}<div className="course-card-body"><div className="eyebrow">{course.category_name || 'General'}<span className={`badge ${course.status}`}>{course.status}</span></div><h3>{course.status === 'published' ? <Link href={`/courses/${course.id}`}>{course.title}</Link> : course.title}</h3><p className="course-description">{course.description}</p><div className="course-teacher"><span className="tiny-avatar">{course.teacher_name?.charAt(0)}</span>{course.teacher_name}</div><div className="course-card-bottom">{action || (course.status === 'published' ? <Link href={`/courses/${course.id}`}>View course <ArrowUpRight size={16}/></Link> : <Link href="/dashboard/courses">Manage course <ArrowUpRight size={16}/></Link>)}</div></div></article>;
}
export function Notice({ children, success = false }: { children: React.ReactNode; success?: boolean }) { return children ? <div role={success ? 'status' : 'alert'} className={`notice ${success ? 'success' : ''}`}>{children}</div> : null; }
