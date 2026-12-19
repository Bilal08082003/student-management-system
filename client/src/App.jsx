import { useEffect, useState } from 'react';
import {
  GraduationCap, LayoutDashboard, Users, BookOpen, ClipboardCheck,
  LogOut, Search, Plus, ArrowUpRight, CalendarDays, Sparkles, BriefcaseBusiness,
  Building2, ListChecks
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
async function api(path, token, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...options.headers
    }
  });
  const body = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(body?.error || 'Request failed');
  return body;
}
function initials(name) {
  return name?.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase() || 'ST';
}
const navigation = [
  ['Overview', LayoutDashboard], ['Students', Users], ['Faculty', BriefcaseBusiness],
  ['Departments', Building2], ['Courses', BookOpen], ['Enrollments', ListChecks],
  ['Attendance', ClipboardCheck]
];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('campus-token') || '');
  const [user, setUser] = useState(null);
  const [view, setView] = useState('Overview');
  const [dashboard, setDashboard] = useState(null);
  const [records, setRecords] = useState({ Students: [], Faculty: [], Departments: [], Courses: [], Enrollments: [], Attendance: [] });
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({});
  const [grades, setGrades] = useState({});
  const admin = user?.role === 'admin';
  const staff = ['admin', 'teacher'].includes(user?.role);
  const tabs = navigation.filter(([label]) => {
    if (label === 'Faculty' || label === 'Departments') return admin;
    if (label === 'Students') return staff;
    if (label === 'Enrollments' || label === 'Attendance') return staff || user?.role === 'student';
    return true;
  });

  async function refresh() {
    if (!token) return;
    try {
      const me = await api('/me', token);
      setUser(me);
      const [summary, students, faculty, departments, courses, enrollments, attendance] = await Promise.all([
        api('/dashboard', token),
        api('/students?limit=100', token).catch(() => ({ items: [] })),
        api('/faculty', token).catch(() => []),
        api('/departments', token),
        api('/courses', token),
        api('/enrollments', token),
        api('/attendance', token)
      ]);
      setDashboard(summary);
      setRecords({ Students: students.items || [], Faculty: faculty || [], Departments: departments || [], Courses: courses || [], Enrollments: enrollments || [], Attendance: attendance || [] });
    } catch (error) {
      setNotice(error.message);
    }
  }
  useEffect(() => { refresh(); }, [token]);
  function signOut() {
    localStorage.removeItem('campus-token');
    setToken('');
    setUser(null);
  }
  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      if (authMode === 'login') {
        const result = await api('/auth/login', null, { method: 'POST', body: JSON.stringify({ email: authForm.email, password: authForm.password }) });
        localStorage.setItem('campus-token', result.token);
        setToken(result.token);
      } else {
        await api('/auth/register', null, { method: 'POST', body: JSON.stringify({ ...authForm, role: 'student' }) });
        setAuthMode('login');
        setNotice('Account created. Sign in to continue.');
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }
  function openCreate() {
    setForm({});
    setModal(true);
    setNotice('');
  }
  async function submitRecord(event) {
    event.preventDefault();
    setBusy(true);
    const endpoint = { Students: '/students', Faculty: '/faculty', Departments: '/departments', Courses: '/courses', Enrollments: '/enrollments', Attendance: '/attendance' }[view];
    const payload = ['Students', 'Faculty'].includes(view) ? { ...form } : { ...form };
    if (view === 'Courses') payload.credits = Number(payload.credits || 3);
    if (view === 'Attendance') payload.date = new Date(payload.date || new Date()).toISOString();
    try {
      await api(endpoint, token, { method: 'POST', body: JSON.stringify(payload) });
      setModal(false);
      setNotice(view.slice(0, -1) + ' saved successfully.');
      await refresh();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }
  async function editRecord(viewName, record) {
    const name = window.prompt('Update name', record.name);
    if (!name || name.trim() === record.name) return;
    try {
      await api('/' + viewName.toLowerCase() + '/' + (record._id || record.id), token, { method: 'PATCH', body: JSON.stringify({ name: name.trim() }) });
      setNotice('Record updated.');
      await refresh();
    } catch (error) {
      setNotice(error.message);
    }
  }  async function deactivate(viewName, record) {
    if (!window.confirm('Deactivate this ' + viewName.toLowerCase().slice(0, -1) + '?')) return;
    try {
      await api('/' + viewName.toLowerCase() + '/' + (record._id || record.id), token, { method: 'DELETE' });
      setNotice('Record deactivated.');
      await refresh();
    } catch (error) {
      setNotice(error.message);
    }
  }
  async function saveGrade(enrollment) {
    const grade = grades[enrollment._id] ?? enrollment.grade ?? '';
    if (!grade) return setNotice('Enter a grade before saving.');
    try {
      await api('/enrollments/' + enrollment._id + '/grade', token, { method: 'PATCH', body: JSON.stringify({ grade }) });
      setNotice('Grade saved.');
      await refresh();
    } catch (error) {
      setNotice(error.message);
    }
  }
  async function changeStatus(path, id, status) {
    try {
      await api(path + '/' + id + (path === '/enrollments' ? '/status' : ''), token, { method: 'PATCH', body: JSON.stringify({ status }) });
      await refresh();
      setNotice('Record updated.');
    } catch (error) {
      setNotice(error.message);
    }
  }
  function filtered(list) {
    return list.filter(item => (item.name || item.student?.name || item.course?.name || item.student?.email || item.email || '').toLowerCase().includes(search.toLowerCase()));
  }
  const createLabel = { Students: 'student', Faculty: 'faculty member', Departments: 'department', Courses: 'course', Enrollments: 'enrollment', Attendance: 'attendance record' }[view];

  if (!token) {
    return <div className="auth">
      <section className="hero">
        <div className="brand"><b><GraduationCap /></b> CampusFlow</div>
        <div className="hero-copy"><small>CAMPUS OPERATIONS, IN SYNC</small><h1>Make every<br />student count.</h1><p>A considered workspace for the people, progress, and moments that move your campus forward.</p><div className="hero-tags"><span>◈ Student-first records</span><span>✳ A clearer view of progress</span></div></div>
        <footer>DESIGNED FOR THE EVERYDAY WORK OF EDUCATION</footer>
      </section>
      <section className="auth-side">
        <div className="auth-top">{authMode === 'login' ? 'Part of a campus?' : 'Already registered?'} <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>{authMode === 'login' ? 'Create account' : 'Sign in'}</button></div>
        <form className="auth-form" onSubmit={submitAuth}>
          <small>{authMode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</small><h2>{authMode === 'login' ? 'Good to see you.' : 'Join your campus.'}</h2>
          <p>{authMode === 'login' ? 'Sign in to pick up where you left off.' : 'Create a student account to view your academic records.'}</p>
          {authMode === 'register' && <label>Full name<input required minLength="2" value={authForm.name} onChange={event => setAuthForm({ ...authForm, name: event.target.value })} /></label>}
          <label>Email address<input type="email" required value={authForm.email} onChange={event => setAuthForm({ ...authForm, email: event.target.value })} /></label>
          <label>Password<input type="password" minLength={authMode === 'login' ? 8 : 10} required value={authForm.password} onChange={event => setAuthForm({ ...authForm, password: event.target.value })} /></label>
          {notice && <div className="notice">{notice}</div>}
          <button className="primary" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create student account'} <ArrowUpRight size={17} /></button>
          <div className="secure">Protected access · Your credentials stay private</div>
        </form>
      </section>
    </div>;
  }

  const metricItems = user?.role === 'student'
    ? [['My courses', dashboard?.enrollments?.length || 0, 'Currently enrolled'], ['Attendance records', dashboard?.attendance?.length || 0, 'Recorded sessions'], ['Current average', '—', 'Grades overview']]
    : [['Active students', dashboard?.students ?? '—', 'Across all departments'], ['Teaching faculty', dashboard?.teachers ?? '—', 'Helping students grow'], ['Courses', dashboard?.courses ?? '—', 'Available this term'], ['Active enrollments', dashboard?.enrollments ?? '—', 'In progress']];

  function renderTable() {
    const list = filtered(records[view] || []);
    if (view === 'Enrollments') return <div className="list">{list.map(item => <div className="row" key={item._id}><span className="mark">{initials(item.student?.name)}</span><div><b>{item.student?.name || 'Student'} · {item.course?.name || 'Course'}</b><small>{item.course?.code} · {item.status}{item.grade ? ' · Grade ' + item.grade : ''}</small></div>{staff && <input aria-label="Grade" className="grade-input" maxLength="5" placeholder={item.grade || 'Grade'} value={grades[item._id] ?? ''} onChange={event => setGrades({ ...grades, [item._id]: event.target.value })} />}{staff && <button className="text" onClick={() => saveGrade(item)}>Save grade</button>}{staff && <select aria-label="Enrollment status" value={item.status} onChange={event => changeStatus('/enrollments', item._id, event.target.value)}><option value="enrolled">Enrolled</option><option value="completed">Completed</option><option value="withdrawn">Withdrawn</option></select>}</div>)}{!list.length && <p className="empty">No enrollments found.</p>}</div>;
    if (view === 'Attendance') return <div className="list">{list.map(item => <div className="row" key={item._id}><span className="mark"><ClipboardCheck size={16} /></span><div><b>{item.student?.name || 'Student'} · {item.course?.name || 'Course'}</b><small>{new Date(item.date).toLocaleDateString()}</small></div>{staff && <select aria-label="Attendance status" value={item.status} onChange={event => changeStatus('/attendance', item._id, event.target.value)}><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option></select>}</div>)}{!list.length && <p className="empty">{user?.role === 'student' ? 'Your attendance records will appear here.' : 'No attendance records found.'}</p>}</div>;
    return <div className="table-scroll"><table><thead><tr><th>NAME / COURSE</th><th>DETAILS</th><th>STATUS</th>{admin && <th>ACTION</th>}</tr></thead><tbody>
      {list.map(item => {
        const name = item.name || item.course?.name || item.student?.name || 'Record';
        const detail = item.email || item.code || item.course?.code || item.student?.email || item.department?.name || '';
        const id = item._id || item.id;
        const active = item.active !== false;
        return <tr key={id}><td><div className="person"><span className="avatar">{initials(name)}</span><div><b>{name}</b><small>{detail}</small></div></div></td><td>{item.credits ? item.credits + ' credits' : item.department?.name || item.role || ''}</td><td><span className="active">● {active ? 'Active' : 'Inactive'}</span></td>{admin && <td><button className="text" onClick={() => editRecord(view, item)}>Edit</button><button className="deactivate" onClick={() => deactivate(view, item)}>Deactivate</button></td>}</tr>;
      })}
    </tbody></table>{!list.length && <p className="empty">No records found. Add one to get started.</p>}</div>;
  }

  return <div className="layout">
    <aside>
      <div className="brand"><b><GraduationCap /></b> CampusFlow</div><div className="campus">🟢 &nbsp;NORTHSTAR UNIVERSITY <span>⌄</span></div><small className="nav-title">WORKSPACE</small>
      <nav>{tabs.map(([label, Icon]) => <button className={view === label ? 'selected' : ''} key={label} onClick={() => { setView(label); setSearch(''); setNotice(''); }}><Icon size={18} />{label}{label === 'Students' && <span className="count">{dashboard?.students ?? '—'}</span>}</button>)}</nav>
      <div className="sidebar-foot"><div className="tip"><Sparkles /><b>Keep the momentum</b><p>Great learning starts with clear information.</p><button onClick={() => setView('Students')}>Explore students ↗</button></div><div className="account"><div className="avatar">{initials(user?.name)}</div><div><b>{user?.name}</b><small>{user?.role}</small></div><button className="exit" onClick={signOut} title="Sign out"><LogOut size={17} /></button></div></div>
    </aside>
    <main>
      <header><div>Workspace <span>/</span> {view}</div><div className="date"><CalendarDays size={15} /> {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</div></header>
      <div className="page">
        <div className="heading"><div><small>{view === 'Overview' ? 'CAMPUS OVERVIEW' : 'CAMPUS RECORDS'}</small><h1>{view === 'Overview' ? 'Good morning, ' + (user?.name?.split(' ')[0] || 'there') + ' ✳' : view}</h1><p>{view === 'Overview' ? 'Here is what is happening across your academic community today.' : 'Find, review, and update ' + view.toLowerCase() + ' records.'}</p></div>
          {view !== 'Overview' && (view !== 'Students' || staff) && ((view === 'Students' || view === 'Faculty' || view === 'Departments' || view === 'Courses') ? admin : (view === 'Enrollments' || view === 'Attendance') ? staff : false) && <button className="primary add-button" onClick={openCreate}><Plus size={16} /> Add {createLabel}</button>}
        </div>
        {notice && <div className="notice">{notice}<button onClick={() => setNotice('')}>Dismiss ×</button></div>}
        {view === 'Overview' ? <>
          <section className="metrics">{metricItems.map(([label, value, caption], index) => <article className="metric" key={label}><div>{label}<span className={'metric-icon i' + index}>{index === 0 ? <Users /> : index === 1 ? <GraduationCap /> : <BookOpen />}</span></div><strong>{value}</strong><small>● &nbsp;{caption}</small></article>)}</section>
          <section className="columns"><article className="panel"><div className="panel-head"><div><b>{user?.role === 'student' ? 'My learning' : 'Student directory'}</b><small>{user?.role === 'student' ? 'Your current course enrollments' : 'A quick look at your campus community'}</small></div><button className="text" onClick={() => setView(user?.role === 'student' ? 'Enrollments' : 'Students')}>View all ↗</button></div>
            {user?.role === 'student' ? <div className="list">{(dashboard?.enrollments || []).slice(0, 5).map(item => <div className="row" key={item._id}><span className="mark">{item.course?.code?.slice(0, 2) || 'C'}</span><div><b>{item.course?.name || 'Course'}</b><small>{item.course?.code} · {item.status}{item.grade ? ' · Grade ' + item.grade : ''}</small></div><i>{item.grade || 'In progress'}</i></div>)}{!dashboard?.enrollments?.length && <p className="empty">Your enrolled courses will appear here.</p>}</div>
            : <div className="list">{records.Students.slice(0, 5).map(item => <div className="row" key={item._id}><span className="avatar">{initials(item.name)}</span><div><b>{item.name}</b><small>{item.email}</small></div><span className="active">● Active</span></div>)}{!records.Students.length && <p className="empty">No student accounts to display yet.</p>}</div>}
          </article><article className="panel glance"><div className="panel-head"><div><b>Today at a glance</b><small>A small snapshot of campus life</small></div><span>✳</span></div><div className="highlight"><small>ATTENDANCE LOGGED TODAY</small><strong>{dashboard?.attendanceToday ?? dashboard?.attendance?.length ?? 0}</strong><span>Let’s keep every learner on track.</span></div><hr /><small className="quick">QUICK ACCESS</small><button onClick={() => setView('Courses')}>▧ &nbsp; Browse courses <span>↗</span></button><button onClick={() => setView('Attendance')}>☷ &nbsp; Review attendance <span>↗</span></button></article></section>
          <div className="banner"><Sparkles /><div><b>Every student has a story worth following.</b><small>Keep their records clear, progress visible, and next steps within reach.</small></div></div>
        </> : <section className="panel table"><div className="panel-head"><div><b>{view}</b><small>{records[view]?.length || 0} records</small></div><label className="search"><Search size={15} /><input placeholder="Search records..." value={search} onChange={event => setSearch(event.target.value)} /></label></div>{renderTable()}</section>}
      </div>
      <footer>CAMPUSFLOW · A CLEARER WAY TO CARE FOR YOUR CAMPUS <span>ACADEMIC YEAR 2025—26</span></footer>
    </main>
    {modal && <div className="shade" onClick={event => event.target === event.currentTarget && setModal(false)}><form className="modal" onSubmit={submitRecord}><button type="button" className="close" onClick={() => setModal(false)}>×</button><small>CAMPUS RECORD</small><h2>Add {createLabel}</h2><p>Enter the details for this {createLabel}.</p>
      {['Students', 'Faculty'].includes(view) && <><label>Full name<input required minLength="2" value={form.name || ''} onChange={event => setForm({ ...form, name: event.target.value })} /></label><label>Email<input type="email" required value={form.email || ''} onChange={event => setForm({ ...form, email: event.target.value })} /></label><label>Temporary password<input type="password" minLength="10" required value={form.password || ''} onChange={event => setForm({ ...form, password: event.target.value })} /></label></>}
      {view === 'Departments' && <><label>Department name<input required minLength="2" value={form.name || ''} onChange={event => setForm({ ...form, name: event.target.value })} /></label><label>Department code<input required minLength="2" maxLength="12" value={form.code || ''} onChange={event => setForm({ ...form, code: event.target.value.toUpperCase() })} /></label></>}
      {view === 'Courses' && <><label>Course name<input required minLength="2" value={form.name || ''} onChange={event => setForm({ ...form, name: event.target.value })} /></label><label>Course code<input required minLength="2" value={form.code || ''} onChange={event => setForm({ ...form, code: event.target.value.toUpperCase() })} /></label><label>Department<select required value={form.department || ''} onChange={event => setForm({ ...form, department: event.target.value })}><option value="">Select department</option>{records.Departments.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label><label>Credits<input type="number" min="1" max="12" value={form.credits || 3} onChange={event => setForm({ ...form, credits: event.target.value })} /></label></>}
      {view === 'Enrollments' && <><label>Student<select required value={form.student || ''} onChange={event => setForm({ ...form, student: event.target.value })}><option value="">Select student</option>{records.Students.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label><label>Course<select required value={form.course || ''} onChange={event => setForm({ ...form, course: event.target.value })}><option value="">Select course</option>{records.Courses.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label></>}
      {view === 'Attendance' && <><label>Student<select required value={form.student || ''} onChange={event => setForm({ ...form, student: event.target.value })}><option value="">Select student</option>{records.Students.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label><label>Course<select required value={form.course || ''} onChange={event => setForm({ ...form, course: event.target.value })}><option value="">Select course</option>{records.Courses.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label><label>Date<input type="date" required value={form.date || new Date().toISOString().slice(0, 10)} onChange={event => setForm({ ...form, date: event.target.value })} /></label><label>Status<select value={form.status || 'present'} onChange={event => setForm({ ...form, status: event.target.value })}><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option></select></label></>}
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save record'} <ArrowUpRight size={17} /></button>
    </form></div>}
  </div>;
}
