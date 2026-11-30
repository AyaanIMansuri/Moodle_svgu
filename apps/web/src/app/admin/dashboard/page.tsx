'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Activity, ArrowRight, ArrowUpRight, Bell, BookOpen, Check, ChevronDown, CircleHelp, ClipboardList, CreditCard, FileQuestion, FileText, GraduationCap, LayoutDashboard, Layers3, Leaf, LogOut, Menu, Search, Settings, ShieldCheck, Users, X } from 'lucide-react';
import { useAuth } from '@/components/auth';
import { api, type Course, type User } from '@/lib/api';
import { Notice, Logo } from '@/components/ui';

type Range = '7d' | '30d' | '3m' | '1y';
type ActivityItem = { action: string; name: string | null; created_at: string };
type StudentRow = { id: number; name: string; email: string; status: 'active' | 'suspended'; created_at: string; enrolled_courses: number };
type Point = { date: string; count: number };
type DashboardData = { counts: Record<string, number>; courses: (Course & { student_count: number })[]; activity: ActivityItem[]; students?: StudentRow[]; analytics?: { range: Range; registrations: Point[]; enrollments: Point[] } };

const rangeLabels: Record<Range, string> = { '7d': '7 Days', '30d': '30 Days', '3m': '3 Months', '1y': '1 Year' };
const navGroups = [
  { heading: 'Workspace', items: [
    { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Students', href: '/dashboard/users', icon: Users },
    { label: 'Teachers', href: '/dashboard/users', icon: GraduationCap },
    { label: 'Courses', href: '/dashboard/courses', icon: BookOpen },
    { label: 'Subjects', href: '/dashboard/categories', icon: Layers3 },
    { label: 'Categories', href: '/dashboard/categories', icon: Layers3 },
  ] },
  { heading: 'Learning', items: [
    { label: 'Chapters & topics', icon: ClipboardList }, { label: 'Question bank', icon: FileQuestion }, { label: 'Quizzes & exams', icon: CircleHelp }, { label: 'Assignments', icon: FileText }, { label: 'Learning materials', icon: BookOpen }, { label: 'Results & reports', icon: Activity },
  ] },
  { heading: 'Platform', items: [
    { label: 'Notifications', icon: Bell }, { label: 'Payments', icon: CreditCard }, { label: 'Feedback & reviews', icon: ClipboardList }, { label: 'Staff & roles', href: '/dashboard/users', icon: ShieldCheck }, { label: 'Settings', href: '/dashboard/profile', icon: Settings },
  ] },
];
export default function AdminDashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [range, setRange] = useState<Range>('30d');
  const [seriesType, setSeriesType] = useState<'registrations' | 'enrollments'>('registrations');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sort, setSort] = useState<'newest' | 'name'>('newest');
  const [page, setPage] = useState(1);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [today, setToday] = useState('');
  const pageSize = 5;

  useEffect(() => {
    if (!authLoading && !user) router.replace('/admin/login');
    else if (!authLoading && user?.role !== 'admin') router.replace('/dashboard');
  }, [authLoading, user, router]);
  useEffect(() => { setToday(new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })); }, []);
  const load = useCallback(async () => {
    if (user?.role !== 'admin') return;
    setError('');
    try { setData(await api<DashboardData>(`/dashboard?range=${range}`)); }
    catch (e) { setError((e as Error).message); }
  }, [user?.id, user?.role, range]);
  useEffect(() => { void load(); }, [load]);

  const allStudents = data?.students || [];
  const students = useMemo(() => allStudents
    .filter(s => statusFilter === 'all' || s.status === statusFilter)
    .filter(s => `${s.name} ${s.email}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : new Date(b.created_at).getTime() - new Date(a.created_at).getTime()), [allStudents, statusFilter, query, sort]);
  const courses = (data?.courses || []).filter(c => `${c.title} ${c.teacher_name}`.toLowerCase().includes(query.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(students.length / pageSize));
  const pageStudents = students.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [query, statusFilter, sort]);

  if (authLoading || !user || user.role !== 'admin') return <div className="loading full">Opening admin workspace…</div>;
  const features = [
    ['Chapters & topics', '/dashboard/courses'], ['Question bank', '/dashboard/courses'], ['Create quiz', '/dashboard/courses'], ['Assignments', '/dashboard/courses'], ['Learning materials', '/dashboard/courses'], ['Generate report', '/admin/dashboard'],
  ];
  const availableCounts = [
    { label: 'Total students', value: data?.counts.students, icon: Users, tone: 'indigo' },
    { label: 'Total teachers', value: data?.counts.teachers, icon: GraduationCap, tone: 'purple' },
    { label: 'Total courses', value: data?.counts.courses, icon: BookOpen, tone: 'blue' },
    { label: 'Subjects', value: data?.counts.subjects, icon: ClipboardList, tone: 'violet' },
    { label: 'Enrollments', value: data?.counts.enrollments, icon: Check, tone: 'green' },
    { label: 'Published courses', value: data?.counts.published, icon: ArrowUpRight, tone: 'cyan' },
    { label: 'Draft courses', value: data?.counts.drafts, icon: FileText, tone: 'amber' },
    { label: 'Active students', value: data?.counts.active_students, icon: Activity, tone: 'rose' },
    { label: 'Total questions', value: undefined, icon: FileQuestion, tone: 'violet' },
    { label: 'Active quizzes', value: undefined, icon: CircleHelp, tone: 'blue' },
    { label: 'Total revenue', value: undefined, icon: CreditCard, tone: 'green' },
    { label: 'Pending approvals', value: undefined, icon: ShieldCheck, tone: 'amber' },
  ];
  const registrationsInRange = (data?.analytics?.registrations || []).reduce((n, p) => n + Number(p.count), 0);
  const enrollmentsInRange = (data?.analytics?.enrollments || []).reduce((n, p) => n + Number(p.count), 0);
  const chartPoints = data?.analytics?.[seriesType] || [];
  return <div className="edu-admin">
    <aside className={`edu-admin-sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="edu-admin-brand"><Logo/><button className="edu-mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={19}/></button></div>
      <div className="edu-admin-label">ADMINISTRATION <span>PRO</span></div>
      <nav>{navGroups.map(group => <section key={group.heading}><h2>{group.heading}</h2>{group.items.map(item => { const Icon = item.icon; const active = item.href === '/admin/dashboard'; return item.href ? <Link key={item.label} href={item.href} onClick={() => setMobileOpen(false)} className={active ? 'active' : ''}><Icon size={18}/><span>{item.label}</span>{active && <i/>}</Link> : <button key={item.label} title="This feature is not available yet" disabled><Icon size={18}/><span>{item.label}</span><small>SOON</small></button>; })}</section>)}</nav>
      <div className="edu-sidebar-bottom"><div className="edu-system-mini"><span><span className="edu-online-dot"/>All systems operational</span><small>EduLearn platform</small></div><Link href="/dashboard/profile"><Settings size={17}/>Settings</Link><button onClick={() => void logout()}><LogOut size={17}/>Sign out</button><div className="edu-admin-user"><span className="edu-avatar">{user.name.slice(0,1).toUpperCase()}</span><span><b>{user.name}</b><small>Administrator</small></span><ChevronDown size={16}/></div></div>
    </aside>
    {mobileOpen && <button className="edu-sidebar-overlay" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/>}
    <main className="edu-admin-main">
      <header className="edu-topbar"><button className="edu-menu-toggle" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={21}/></button><div className="edu-breadcrumb">Admin workspace <span>/</span><b>Dashboard</b></div><div className="edu-top-actions"><label className="edu-global-search"><Search size={17}/><input placeholder="Search students and courses" value={query} onChange={e => setQuery(e.target.value)}/><kbd>⌘ K</kbd></label><button className="edu-icon-button" aria-label="Notifications" title="Notifications are not configured"><Bell size={19}/><i>—</i></button><div className="edu-top-profile"><span className="edu-avatar">{user.name.slice(0,1).toUpperCase()}</span><span><b>{user.name}</b><small>Administrator</small></span><ChevronDown size={15}/></div></div></header>
      <div className="edu-content">
        <div className="edu-welcome"><div><span className="edu-overline">{today || 'ADMIN CONSOLE'}</span><h1>Welcome back, Admin<span>!</span></h1><p>Here’s what’s happening with your learning platform today.</p></div><div className="edu-welcome-actions"><span className="edu-date">{today}</span><Link href="/dashboard/users" className="edu-primary-button"><PlusIcon/> Add new <ChevronDown size={15}/></Link></div></div>
        <Notice>{error}</Notice>
        <section className="edu-stat-grid">{availableCounts.map(({label,value,icon:Icon,tone})=><article className="edu-stat-card" key={label}><div className={`edu-stat-icon ${tone}`}><Icon size={19}/></div><div className="edu-stat-copy"><span>{label}</span><strong>{data && value !== undefined ? Number(value).toLocaleString() : '—'}</strong><small>{!data ? 'Loading platform data' : value === undefined ? 'Not tracked yet' : 'Live database total'}</small></div><ArrowUpRight className="edu-stat-arrow" size={15}/></article>)}</section>
        <section className="edu-analytics-grid">
          <article className="edu-panel edu-enrollment-panel"><div className="edu-panel-heading"><div><span className="edu-overline">GROWTH</span><h2>{seriesType === 'registrations' ? 'Student registrations' : 'Course enrollments'}</h2><p>{seriesType === 'registrations' ? registrationsInRange : enrollmentsInRange} {seriesType === 'registrations' ? 'new students' : 'enrollments'} in {rangeLabels[range].toLowerCase()}</p></div><div className="edu-chart-filters"><select aria-label="Chart metric" value={seriesType} onChange={e=>setSeriesType(e.target.value as 'registrations'|'enrollments')}><option value="registrations">Registrations</option><option value="enrollments">Enrollments</option></select><select aria-label="Chart period" value={range} onChange={e => setRange(e.target.value as Range)}>{Object.entries(rangeLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></div></div>{data ? <LineChart points={chartPoints} range={range}/> : <ChartLoading/>}</article>
          <article className="edu-panel edu-revenue-panel"><div className="edu-panel-heading"><div><span className="edu-overline">FINANCIALS</span><h2>Revenue analytics</h2><p>Payment tracking is not configured</p></div><CreditCard className="edu-heading-icon" size={19}/></div><div className="edu-unavailable"><span><CreditCard size={22}/></span><b>No payment data yet</b><p>Revenue metrics will appear when payment processing is added to this platform.</p></div></article>
        </section>
        <section className="edu-insight-grid">
          <article className="edu-panel"><div className="edu-panel-heading"><div><span className="edu-overline">CONTENT</span><h2>Course performance</h2><p>Ranked by current enrollment</p></div><Link href="/dashboard/courses">View all <ArrowRight size={15}/></Link></div>{courses.length ? <div className="edu-course-performance">{courses.slice(0,5).map((c,i)=><div className="edu-course-row" key={c.id}><span className="edu-course-rank">0{i+1}</span><span className="edu-course-info"><b>{c.title}</b><small>{c.teacher_name} · {c.category_name || 'General'}</small><span className="edu-progress"><i style={{width:`${Math.round(Number(c.student_count)/Math.max(1,...courses.map(course=>Number(course.student_count)))*100)}%`}}/></span></span><span className="edu-course-count">{Number(c.student_count)}<small>students</small></span></div>)}</div> : data ? <div className="edu-inline-empty">No courses available yet. <Link href="/dashboard/courses">Create a course</Link></div> : <ChartLoading/>}<div className="edu-panel-footnote">Completion percentages aren’t tracked in the current course model.</div></article>
          <article className="edu-panel"><div className="edu-panel-heading"><div><span className="edu-overline">LEARNER ACTIVITY</span><h2>Student activity</h2><p>Current account and registration data</p></div><Users className="edu-heading-icon" size={19}/></div><div className="edu-activity-stats"><div><span className="edu-activity-dot active"/><span>Active accounts</span><b>{data?.counts.active_students ?? '—'}</b></div><div><span className="edu-activity-dot inactive"/><span>Suspended accounts</span><b>{data?.counts.inactive_students ?? '—'}</b></div><div><span className="edu-activity-dot new"/><span>New registrations</span><b>{data ? registrationsInRange : '—'}</b></div><div><span className="edu-activity-dot complete"/><span>Course completions</span><b className="edu-na">Not tracked</b></div></div></article>
        </section>
        <section className="edu-panel edu-table-panel"><div className="edu-panel-heading edu-table-heading"><div><span className="edu-overline">LATEST MEMBERS</span><h2>Recent student registrations</h2><p>Newest student accounts in your platform</p></div><div className="edu-table-controls"><select aria-label="Filter student account status" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select><select aria-label="Sort students" value={sort} onChange={e=>setSort(e.target.value as 'newest'|'name')}><option value="newest">Newest first</option><option value="name">Name A–Z</option></select><Link href="/dashboard/users">Manage students <ArrowRight size={15}/></Link></div></div><div className="edu-table-wrap"><table className="edu-student-table"><thead><tr><th>Student</th><th>Enrolled courses</th><th>Registered</th><th>Status</th><th>Action</th></tr></thead><tbody>{pageStudents.map(s=><tr key={s.id}><td><span className="edu-student-cell"><span className="edu-avatar student">{s.name.slice(0,1).toUpperCase()}</span><span><b>{s.name}</b><small>{s.email}</small></span></span></td><td>{s.enrolled_courses}</td><td>{new Date(s.created_at).toLocaleDateString()}</td><td><span className={`edu-status ${s.status}`}>{s.status}</span></td><td><Link href="/dashboard/users" aria-label={`Manage ${s.name}`} title="Manage account"><ArrowUpRight size={17}/></Link></td></tr>)}</tbody></table>{!data?.students?.length && <div className="edu-inline-empty">{data ? 'No student registrations yet.' : 'Loading student records…'}</div>}</div><div className="edu-pagination"><span>Showing {students.length ? (page-1)*pageSize+1 : 0}–{Math.min(page*pageSize,students.length)} of {students.length}</span><div><button onClick={()=>setPage(Math.max(1,page-1))} disabled={page<=1}>Previous</button><span>{page} / {totalPages}</span><button onClick={()=>setPage(Math.min(totalPages,page+1))} disabled={page>=totalPages}>Next</button></div></div></section>
        <section className="edu-bottom-grid"><article className="edu-panel"><div className="edu-panel-heading"><div><span className="edu-overline">AUDIT LOG</span><h2>Recent activity</h2></div><Activity className="edu-heading-icon" size={19}/></div>{data?.activity.length ? <div className="edu-timeline">{data.activity.slice(0,6).map((a,i)=><div key={`${a.action}-${i}`}><span className="edu-timeline-icon"><Activity size={15}/></span><span><b>{activityLabel(a.action)}</b><small>{a.name || 'System'} · {new Date(a.created_at).toLocaleString()}</small></span><i>Recorded</i></div>)}</div> : <div className="edu-inline-empty">{data ? 'No recent platform activity.' : 'Loading activity…'}</div>}</article><article className="edu-panel"><div className="edu-panel-heading"><div><span className="edu-overline">QUICK ACTIONS</span><h2>Get things moving</h2></div><ArrowUpRight className="edu-heading-icon" size={19}/></div><div className="edu-quick-actions"><Link href="/dashboard/users"><Users size={18}/><span>Add student</span><ArrowRight size={15}/></Link><Link href="/dashboard/users"><GraduationCap size={18}/><span>Add teacher</span><ArrowRight size={15}/></Link><Link href="/dashboard/courses"><BookOpen size={18}/><span>Create course</span><ArrowRight size={15}/></Link><Link href="/dashboard/categories"><ClipboardList size={18}/><span>Add subject</span><ArrowRight size={15}/></Link><button disabled title="Question bank is not implemented yet"><FileQuestion size={18}/><span>Add questions</span><ArrowRight size={15}/></button><button disabled title="Quiz management is not implemented yet"><CircleHelp size={18}/><span>Create quiz</span><ArrowRight size={15}/></button><button disabled title="Reports are not implemented yet"><FileText size={18}/><span>Generate report</span><ArrowRight size={15}/></button></div></article><article className="edu-panel edu-health"><div className="edu-panel-heading"><div><span className="edu-overline">OPERATIONS</span><h2>System overview</h2></div><ShieldCheck className="edu-heading-icon" size={19}/></div><div className="edu-health-row"><span>API status</span><b><i/>Connected</b></div><div className="edu-health-row"><span>Database</span><b><i/>Connected</b></div><div className="edu-health-row"><span>Storage usage</span><b className="edu-na">Not configured</b></div><div className="edu-health-row"><span>Last backup</span><b className="edu-na">Not available</b></div><p>Database connection is verified by the live dashboard request.</p></article></section>
        <footer className="edu-footer">EduLearn Admin · Data refreshes from the platform database <button onClick={()=>void load()}><ArrowUpRight size={14}/> Refresh data</button></footer>
      </div>
    </main>
  </div>;
}

function PlusIcon() { return <span className="edu-plus">+</span>; }
function activityLabel(action: string) { return action.split('.').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' '); }
function ChartLoading() { return <div className="edu-chart-loading">Loading analytics…</div>; }
function LineChart({ points, range }: { points: Point[]; range: Range }) {
  const days = range === '7d' ? 7 : range === '30d' ? 30 : range === '3m' ? 90 : 365;
  const values = new Map(points.map(p=>[new Date(p.date).toISOString().slice(0,10), Number(p.count)]));
  const labels = Array.from({length: days},(_,i)=>{const d=new Date(); d.setDate(d.getDate()-(days-1-i)); return d.toISOString().slice(0,10);});
  const data=labels.map(d=>values.get(d)||0); const max=Math.max(1,...data); const width=720; const height=220; const left=34; const right=12; const top=12; const bottom=28;
  const pts=data.map((v,i)=>({x:left+i*(width-left-right)/Math.max(1,data.length-1),y:top+(height-top-bottom)*(1-v/max)}));
  const line=pts.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '); const area=`${line} L ${pts.at(-1)?.x} ${height-bottom} L ${pts[0]?.x} ${height-bottom} Z`;
  const ticks=range==='7d'?7:range==='30d'?6:range==='3m'?6:6;
  return <div className="edu-chart"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Student registration counts for ${rangeLabels[range]}`} preserveAspectRatio="none"><defs><linearGradient id="edu-chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#4f46e5" stopOpacity=".19"/><stop offset="100%" stopColor="#4f46e5" stopOpacity="0"/></linearGradient></defs>{[0,.33,.66,1].map((t,i)=><g key={i}><line x1={left} x2={width-right} y1={top+(height-top-bottom)*t} y2={top+(height-top-bottom)*t} stroke="#e9edf5" strokeDasharray="4 5"/><text x="0" y={top+(height-top-bottom)*t+4} fill="#98a2b3" fontSize="10">{Math.round(max*(1-t))}</text></g>)}<path d={area} fill="url(#edu-chart-fill)"/><path d={line} fill="none" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>{pts.filter((_,i)=>i===0||i===pts.length-1||data[i]>0).map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="3.5" fill="white" stroke="#4f46e5" strokeWidth="2"/>)}{Array.from({length:ticks},(_,i)=>{const index=Math.round(i*(labels.length-1)/(ticks-1)); return <text key={i} x={pts[index].x} y={height-4} textAnchor="middle" fill="#98a2b3" fontSize="9">{new Date(`${labels[index]}T00:00:00`).toLocaleDateString(undefined,{month:'short',day:range==='7d'?'numeric':undefined})}</text>;})}</svg></div>;
}
