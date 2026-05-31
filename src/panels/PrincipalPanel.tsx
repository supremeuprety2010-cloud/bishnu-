import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { checkSessionAndRole, timeAgo, type UserProfile } from '../lib/auth';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';

const sidebarItems = [
  { icon: 'fas fa-tachometer-alt', label: 'Dashboard', key: 'dashboard' },
  { icon: 'fas fa-chalkboard-teacher', label: 'Teachers', key: 'teachers' },
  { icon: 'fas fa-user-graduate', label: 'Students', key: 'students' },
  { icon: 'fas fa-chart-line', label: 'Finance', key: 'finance' },
  { icon: 'fas fa-clipboard-list', label: 'Reports', key: 'reports' },
  { icon: 'fas fa-bell', label: 'Notifications', key: 'notifications' },
];

export default function PrincipalPanel() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [stats, setStats] = useState({ students: 0, teachers: 0, feeThisMonth: 0, pendingAdmissions: 0 });
  const [notifications, setNotifications] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [feeStructures, setFeeStructures] = useState<any[]>([]);
  const [feeTotal, setFeeTotal] = useState(0);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<any>(null);
  const [teacherHomework, setTeacherHomework] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [studentReports, setStudentReports] = useState<any[]>([]);
  const [studentBehavior, setStudentBehavior] = useState<any[]>([]);
  const [allReports, setAllReports] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const result = await checkSessionAndRole('principal');
      if (!result) { navigate('/login'); return; }
      setProfile(result.profile);
      setLoading(false);
    })();
  }, [navigate]);

  const loadDashboard = useCallback(async () => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const [s, t, f, a, n] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }),
      supabase.from('teachers').select('id', { count: 'exact', head: true }),
      supabase.from('fee_records').select('amount_paid').gte('payment_date', monthStart),
      supabase.from('admissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(5),
    ]);
    setStats({ students: s.count || 0, teachers: t.count || 0, feeThisMonth: f.data?.reduce((sum, r) => sum + (r.amount_paid || 0), 0) || 0, pendingAdmissions: a.count || 0 });
    setNotifications(n.data?.filter(x => x.target_roles?.includes('principal') || x.target_roles?.includes('all')) || []);
  }, []);

  const loadTeachers = useCallback(async () => {
    const { data } = await supabase.from('teachers').select('*, profiles:profile_id(full_name, email, phone, photo_url)');
    setTeachers(data || []);
  }, []);

  const loadStudents = useCallback(async () => {
    let q = supabase.from('students').select('*, profiles:profile_id(full_name, email, photo_url)').order('class');
    if (classFilter !== 'all') q = q.eq('class', classFilter);
    const { data } = await q;
    setStudents(data || []);
  }, [classFilter]);

  const loadFinance = useCallback(async () => {
    const [fs, fees, exps, expList] = await Promise.all([
      supabase.from('fee_structure').select('*').order('class'),
      supabase.from('fee_records').select('amount_paid'),
      supabase.from('expenses').select('amount'),
      supabase.from('expenses').select('*').order('expense_date', { ascending: false }).limit(20),
    ]);
    setFeeStructures(fs.data || []);
    setFeeTotal(fees.data?.reduce((s, f) => s + (f.amount_paid || 0), 0) || 0);
    setExpenseTotal(exps.data?.reduce((s, e) => s + (e.amount || 0), 0) || 0);
    setExpenses(expList.data || []);
  }, []);

  const loadReports = useCallback(async () => {
    const { data } = await supabase.from('reports').select('*, students(class, profiles:profile_id(full_name))').order('created_at', { ascending: false });
    setAllReports(data || []);
  }, []);

  const loadNotifications = useCallback(async () => {
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
    setNotifications(data?.filter(x => x.target_roles?.includes('principal') || x.target_roles?.includes('all')) || []);
  }, []);

  useEffect(() => {
    if (!loading) {
      if (activeView === 'dashboard') loadDashboard();
      if (activeView === 'teachers') loadTeachers();
      if (activeView === 'students') loadStudents();
      if (activeView === 'finance') loadFinance();
      if (activeView === 'reports') loadReports();
      if (activeView === 'notifications') loadNotifications();
    }
  }, [activeView, loading, classFilter, loadDashboard, loadTeachers, loadStudents, loadFinance, loadReports, loadNotifications]);

  const openTeacherDetail = async (teacher: any) => {
    setSelectedTeacher(teacher);
    const { data } = await supabase.from('homework').select('*').eq('teacher_id', teacher.id).order('created_at', { ascending: false });
    setTeacherHomework(data || []);
  };

  const openStudentDetail = async (student: any) => {
    setSelectedStudent(student);
    const [reps, beh] = await Promise.all([
      supabase.from('reports').select('*').eq('student_id', student.id).order('created_at', { ascending: false }),
      supabase.from('behavior_logs').select('*').eq('student_id', student.id).order('log_date', { ascending: false }),
    ]);
    setStudentReports(reps.data || []);
    setStudentBehavior(beh.data || []);
  };

  const filteredStudents = students.filter(s => (s.profiles as any)?.full_name?.toLowerCase().includes(searchQ.toLowerCase()));
  const CLASSES = ['Pre-KG', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="spinner"></div></div>;

  return (
    <div className="panel-layout">
      <Sidebar items={sidebarItems} activeKey={activeView} onSelect={setActiveView} userName={profile?.full_name || ''} userRole="principal" />
      <main className="panel-main">
        {activeView === 'dashboard' && (
          <>
            <div className="page-header"><h1 className="page-title">Principal Dashboard</h1></div>
            <div className="stats-grid">
              {[
                { icon: 'fas fa-user-graduate', bg: '#dcfce7', color: '#16a34a', label: 'Total Students', value: stats.students },
                { icon: 'fas fa-chalkboard-teacher', bg: '#dbeafe', color: '#2563eb', label: 'Total Teachers', value: stats.teachers },
                { icon: 'fas fa-money-bill', bg: '#fef3c7', color: '#d97706', label: 'Fee This Month', value: `Rs. ${stats.feeThisMonth.toLocaleString()}` },
                { icon: 'fas fa-clock', bg: '#fee2e2', color: '#dc2626', label: 'Pending Admissions', value: stats.pendingAdmissions },
              ].map((s, i) => (
                <div key={i} className="stat-card"><div className="stat-icon" style={{ background: s.bg, color: s.color }}><i className={s.icon}></i></div><div className="stat-value">{s.value}</div><div className="stat-label">{s.label}</div></div>
              ))}
            </div>
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 16 }}>Recent Notifications</h3>
              {notifications.slice(0, 5).map(n => (
                <div key={n.id} style={{ padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <h4 style={{ fontSize: 14, color: 'var(--color-navy)' }}>{n.title}</h4>
                  <p style={{ fontSize: 13, color: '#666' }}>{n.body}</p>
                  <span style={{ fontSize: 11, color: '#999' }}>{timeAgo(n.created_at)}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {activeView === 'teachers' && (
          <>
            <div className="page-header"><h1 className="page-title">Teachers</h1></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {teachers.map(t => (
                <div key={t.id} className="card" style={{ cursor: 'pointer', transition: 'all .2s' }} onClick={() => openTeacherDetail(t)}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--color-navy)', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18 }}>{(t.profiles as any)?.full_name?.charAt(0)}</div>
                    <div>
                      <h4 style={{ color: 'var(--color-navy)' }}>{(t.profiles as any)?.full_name}</h4>
                      <p style={{ fontSize: 13, color: 'var(--color-gold)' }}>{t.subjects?.join(', ')}</p>
                      <p style={{ fontSize: 12, color: '#999' }}>{t.classes_assigned?.join(', ')}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Modal isOpen={!!selectedTeacher} onClose={() => setSelectedTeacher(null)} title="Teacher Details" wide>
              {selectedTeacher && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                    {[['Name', (selectedTeacher.profiles as any)?.full_name], ['Employee ID', selectedTeacher.employee_id], ['Subjects', selectedTeacher.subjects?.join(', ')], ['Classes', selectedTeacher.classes_assigned?.join(', ')], ['Qualification', selectedTeacher.qualification], ['Salary', `Rs. ${selectedTeacher.salary?.toLocaleString()}`]].map(([l, v], i) => (
                      <div key={i}><span style={{ fontSize: 12, color: '#999' }}>{l as string}</span><p style={{ fontWeight: 600 }}>{(v as string) || '—'}</p></div>
                    ))}
                  </div>
                  <h4 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>Homework Posted</h4>
                  {teacherHomework.map(h => (
                    <div key={h.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0', fontSize: 14 }}>
                      <strong>{h.title}</strong> — {h.class} · {h.subject} · Due: {new Date(h.due_date).toLocaleDateString()}
                    </div>
                  ))}
                  {teacherHomework.length === 0 && <p style={{ color: '#999', fontSize: 14 }}>No homework posted</p>}
                </div>
              )}
            </Modal>
          </>
        )}

        {activeView === 'students' && (
          <>
            <div className="page-header"><h1 className="page-title">Students</h1></div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
              <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
                <i className="fas fa-search"></i>
                <input className="form-input" placeholder="Search..." value={searchQ} onChange={e => setSearchQ(e.target.value)} style={{ paddingLeft: 40 }} />
              </div>
              <select className="form-select" style={{ width: 'auto', minWidth: 140 }} value={classFilter} onChange={e => setClassFilter(e.target.value)}>
                <option value="all">All Classes</option>
                {CLASSES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="card"><div className="data-table-container responsive-cards" style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead><tr><th>Name</th><th>Class</th><th>Section</th><th>Roll</th><th>Action</th></tr></thead>
                <tbody>{filteredStudents.slice(0, 20).map(s => (
                  <tr key={s.id}>
                    <td data-label="Name" style={{ fontWeight: 600 }}>{(s.profiles as any)?.full_name}</td>
                    <td data-label="Class">{s.class}</td>
                    <td data-label="Section">{s.section}</td>
                    <td data-label="Roll">{s.roll_number}</td>
                    <td data-label="Action"><button className="btn btn-sm btn-outline" onClick={() => openStudentDetail(s)}>View</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div></div>
            <Modal isOpen={!!selectedStudent} onClose={() => setSelectedStudent(null)} title="Student Details" wide>
              {selectedStudent && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                    {[['Name', (selectedStudent.profiles as any)?.full_name], ['Class', selectedStudent.class], ['Section', selectedStudent.section], ['Roll', selectedStudent.roll_number], ['DOB', selectedStudent.date_of_birth], ['Gender', selectedStudent.gender]].map(([l, v], i) => (
                      <div key={i}><span style={{ fontSize: 12, color: '#999' }}>{l as string}</span><p style={{ fontWeight: 600 }}>{(v as string) || '—'}</p></div>
                    ))}
                  </div>
                  <h4 style={{ color: 'var(--color-navy)', marginBottom: 8 }}>Reports</h4>
                  {studentReports.map(r => (
                    <div key={r.id} style={{ padding: '6px 0', borderBottom: '1px solid #f0f0f0', fontSize: 14 }}>
                      {r.subject}: {r.marks_obtained}/{r.total_marks} ({r.grade}) — {r.period}
                    </div>
                  ))}
                  {studentReports.length === 0 && <p style={{ color: '#999', fontSize: 14 }}>No reports</p>}
                  <h4 style={{ color: 'var(--color-navy)', marginTop: 16, marginBottom: 8 }}>Behavior Logs</h4>
                  {studentBehavior.map(b => (
                    <div key={b.id} style={{ padding: '6px 0', borderBottom: '1px solid #f0f0f0', fontSize: 14, display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className={`badge badge-${b.type === 'positive' ? 'success' : b.type === 'negative' ? 'danger' : 'warning'}`}>{b.type}</span>
                      {b.description} — {new Date(b.log_date).toLocaleDateString()}
                    </div>
                  ))}
                  {studentBehavior.length === 0 && <p style={{ color: '#999', fontSize: 14 }}>No logs</p>}
                </div>
              )}
            </Modal>
          </>
        )}

        {activeView === 'finance' && (
          <>
            <div className="page-header"><h1 className="page-title">Finance Overview</h1></div>
            <div className="stats-grid">
              <div className="stat-card"><div className="stat-value" style={{ color: '#16a34a' }}>Rs. {feeTotal.toLocaleString()}</div><div className="stat-label">Total Collected</div></div>
              <div className="stat-card"><div className="stat-value" style={{ color: '#dc2626' }}>Rs. {expenseTotal.toLocaleString()}</div><div className="stat-label">Total Expenses</div></div>
              <div className="stat-card"><div className="stat-value" style={{ color: feeTotal - expenseTotal >= 0 ? '#16a34a' : '#dc2626' }}>Rs. {(feeTotal - expenseTotal).toLocaleString()}</div><div className="stat-label">Net Balance</div></div>
            </div>
            <div className="card" style={{ marginBottom: 16 }}>
              <h4 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>Fee Structure</h4>
              <div className="data-table-container" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Class</th><th>Monthly</th><th>Total Yearly</th></tr></thead>
                  <tbody>{feeStructures.map(f => <tr key={f.id}><td>{f.class}</td><td>Rs. {f.monthly_fee?.toLocaleString()}</td><td>Rs. {f.total_yearly?.toLocaleString()}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <h4 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>Recent Expenses</h4>
              <div className="data-table-container" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Title</th><th>Category</th><th>Amount</th><th>Date</th></tr></thead>
                  <tbody>{expenses.map(e => <tr key={e.id}><td>{e.title}</td><td><span className="badge badge-navy">{e.category}</span></td><td>Rs. {e.amount?.toLocaleString()}</td><td>{new Date(e.expense_date).toLocaleDateString()}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeView === 'reports' && (
          <>
            <div className="page-header"><h1 className="page-title">Academic Reports</h1></div>
            <div className="card">
              <div className="data-table-container" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Student</th><th>Class</th><th>Subject</th><th>Marks</th><th>Grade</th><th>Period</th></tr></thead>
                  <tbody>{allReports.slice(0, 30).map(r => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 600 }}>{(r.students as any)?.profiles?.full_name || '—'}</td>
                      <td>{(r.students as any)?.class}</td>
                      <td>{r.subject}</td>
                      <td>{r.marks_obtained}/{r.total_marks}</td>
                      <td><span className={`badge ${r.grade === 'A+' || r.grade === 'A' ? 'badge-success' : r.grade === 'D' ? 'badge-danger' : 'badge-warning'}`}>{r.grade}</span></td>
                      <td>{r.period}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeView === 'notifications' && (
          <>
            <div className="page-header"><h1 className="page-title">Notifications</h1></div>
            <div className="card">
              {notifications.map(n => (
                <div key={n.id} style={{ padding: '12px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <h4 style={{ fontSize: 15, color: 'var(--color-navy)' }}>{n.title}</h4>
                  <p style={{ fontSize: 13, color: '#666', marginTop: 4 }}>{n.body}</p>
                  <span style={{ fontSize: 11, color: '#999' }}>{timeAgo(n.created_at)}</span>
                </div>
              ))}
              {notifications.length === 0 && <p style={{ color: '#999', textAlign: 'center', padding: 24 }}>No notifications</p>}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
