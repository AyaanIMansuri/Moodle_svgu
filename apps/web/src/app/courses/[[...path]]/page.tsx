'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, BookOpen, Search, Users, CheckCircle2, LayoutDashboard, Compass, Settings, LogOut, Layers3, PanelLeftClose, ChevronDown, Leaf } from 'lucide-react';
import { api, Course } from '@/lib/api';
import { useAuth } from '@/components/auth';
import { CourseCard, Empty, Notice, PublicHeader, Logo } from '@/components/ui';
export default function Courses() {
  const params = useParams<{ path?: string[] }>(); const courseId = params.path?.[0];
  const { user } = useAuth(); const [courses, setCourses] = useState<Course[]>([]); const [course, setCourse] = useState<Course | null>(null);
  const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState(''); const [category, setCategory] = useState('All subjects');
  async function load(query = '') { setLoading(true); setError(''); try { if (courseId) setCourse((await api<{ course: Course }>(`/courses/${courseId}`)).course); else setCourses((await api<{ courses: Course[] }>(`/courses?search=${encodeURIComponent(query)}`)).courses); } catch (e) { setError((e as Error).message); } finally { setLoading(false); } }
  useEffect(() => { void load(); /* fetch when the route changes */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);
  async function enroll() { setBusy(true); setError(''); try { const data = await api<{message: string}>(`/courses/${courseId}/enroll`, 'POST'); setSuccess(data.message); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
  const filtered = courses.filter(c => category === 'All subjects' || (c.category_name || 'General') === category);
  const page = <main className={user?.role === 'admin' ? 'catalog workspace-catalog' : 'catalog'}><Link className="back-link" href={courseId ? '/courses' : user ? '/dashboard' : '/'}><ArrowLeft size={16}/>{courseId ? 'All courses' : user ? 'Your workspace' : 'Back to home'}</Link><Notice>{error}</Notice><Notice success>{success}</Notice>{!courseId && loading && <div className="catalog-heading"><div><span className="eyebrow">FOLLOW YOUR CURIOSITY</span><h1>Find your next chapter.</h1><p>Fresh perspectives. New skills. A little more possibility.</p></div><span className="catalog-count"><BookOpen size={19}/>Loading courses</span></div>}{loading ? <div className="loading">Loading courses…</div> : courseId && course ? <><div className="course-detail-top"><div><span className="eyebrow">YOUR NEXT LEARNING OPPORTUNITY</span><h1>{course.title}</h1><div className="teacher-line"><span className="avatar">{course.teacher_name.charAt(0)}</span><div><small>YOUR INSTRUCTOR</small><strong>{course.teacher_name}</strong></div></div></div><div className="detail-enroll"><BookOpen size={40}/><h3>Make room for something new.</h3><p>Enroll to add this course to your personal workspace.</p>{user?.role === 'student' ? <button className="button" onClick={enroll} disabled={busy || !!success}>{success ? <><CheckCircle2 size={18}/> Enrolled</> : busy ? 'Enrolling…' : <>Enroll in course <ArrowUpRight size={18}/></>}</button> : !user ? <Link className="button" href="/login">Sign in to enroll <ArrowUpRight size={18}/></Link> : <Link href="/dashboard/courses" className="button">Manage courses <ArrowUpRight size={18}/></Link>}{success && <Link className="secondary-link" href="/dashboard/courses">Go to My courses →</Link>}</div></div><section className="detail-description"><h2>About this course</h2><p>{course.description}</p><div className="release-note">Course enrollment is available in this release. Lesson delivery and assessments will be added in the next development phases.</div></section></> : !courseId ? <><div className="catalog-heading"><div><span className="eyebrow">FOLLOW YOUR CURIOSITY</span><h1>Find your next chapter.</h1><p>Fresh perspectives. New skills. A little more possibility.</p></div><span className="catalog-count"><BookOpen size={19}/>{courses.length} published courses</span></div><div className="catalog-toolbar"><div className="tabs">{['All subjects', ...new Set(courses.map(c => c.category_name || 'General'))].map(c => <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div><form className="search-field" onSubmit={(e: FormEvent) => { e.preventDefault(); void load(search); }}><Search size={18}/><input aria-label="Search courses" placeholder="Search courses…" value={search} onChange={e => setSearch(e.target.value)}/><button aria-label="Submit search"><ArrowUpRight size={18}/></button></form></div>{filtered.length ? <div className="course-grid">{filtered.map(c => <CourseCard key={c.id} course={c}/>)}</div> : !error && <Empty title={search ? 'No matching courses yet.' : 'No published courses yet.'} text={search ? 'Try another search, or browse all subjects.' : 'When a teacher publishes a course, its course card will appear here.'} href={user && user.role !== 'student' ? '/dashboard/courses' : undefined} label="Create a course"/>}</> : null}</main>; return user?.role === 'admin' ? <AdminWorkspaceShell>{page}</AdminWorkspaceShell> : <><PublicHeader/>{page}</>;
}

function AdminWorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobile, setMobile] = useState(false);
  if (!user) return <>{children}</>;
  const nav = [
    { href: '/dashboard', title: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/courses', title: 'All courses', icon: BookOpen },
    { href: '/courses', title: 'Explore courses', icon: Compass },
    { href: '/dashboard/users', title: 'People', icon: Users },
    { href: '/dashboard/categories', title: 'Categories', icon: Layers3 },
  ];
  return <div className="app-shell">
    <button className={`sidebar-scrim ${mobile ? 'open' : ''}`} aria-label="Close navigation" onClick={() => setMobile(false)} />
    <aside className={`sidebar ${mobile ? 'open' : ''}`}>
      <Logo />
      <div className="workspace-label">YOUR WORKSPACE <span>{user.role}</span></div>
      <nav aria-label="Workspace navigation">{nav.map(({ href, title, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobile(false)} className={(href === '/courses' ? pathname === href || pathname.startsWith('/courses/') : pathname === href) ? 'active' : ''}><Icon size={19}/>{title}{(href === '/courses' ? pathname === href || pathname.startsWith('/courses/') : pathname === href) && <span className="nav-dot"/>}</Link>)}</nav>
      <div className="sidebar-note"><span className="sidebar-note-icon"><Leaf size={24}/></span><strong>Keep your campus moving.</strong><p>Support instructors and keep courses on track.</p><Link href="/dashboard/users" onClick={() => setMobile(false)}>Manage your community <ArrowUpRight size={15}/></Link></div>
      <div className="sidebar-bottom"><Link href="/dashboard/profile"><Settings size={18}/>Account settings</Link><button onClick={() => void logout()}><LogOut size={18}/>Sign out</button><div className="sidebar-user"><span className="avatar">{user.name.charAt(0)}</span><div><strong>{user.name}</strong><small>{user.role} account</small></div><CheckCircle2 size={15}/></div></div>
    </aside>
    <div className="workspace">
      <header className="workspace-header"><div className="breadcrumb"><button className="mobile-toggle" aria-label="Open navigation" onClick={() => setMobile(true)}><PanelLeftClose size={21}/></button><span>Workspace</span><span>/</span><strong>Explore courses</strong></div><div className="header-right"><span className="today">{new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span><span className="header-divider"/><Link href="/dashboard/profile" className="profile-link"><span className="tiny-avatar">{user.name.charAt(0)}</span><span>{user.name.split(' ')[0]}</span><ChevronDown size={14}/></Link></div></header>
      <div className="dashboard-main">{children}</div>
      <footer className="workspace-footer"><span>© {new Date().getFullYear()} EduLearn</span><span>A little progress, every day. <Leaf size={13}/></span></footer>
    </div>
  </div>;
}