import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { checkSessionAndRole, getGreeting, calculateGrade, timeAgo, type UserProfile } from '../lib/auth';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { showToast } from '../components/Toast';

const sidebarItems = [
  { icon: 'fas fa-tachometer-alt', label: 'Dashboard', key: 'dashboard' },
  { icon: 'fas fa-book', label: 'My Homework', key: 'homework' },
  { icon: 'fas fa-users', label: 'Student List', key: 'students' },
  { icon: 'fas fa-chart-bar', label: 'Reports', key: 'reports' },
  { icon: 'fas fa-clipboard', label: 'Behavior Log', key: 'behavior' },
  { icon: 'fas fa-bell', label: 'Notifications', key: 'notifications' },
];

export default function TeacherPanel() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [teacher, setTeacher] = useState<any>(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [homework, setHomework] = useState<any[]>([]);
  const [showCreateHW, setShowCreateHW] = useState(false);
  const [hwForm, setHwForm] = useState<any>({ class: '', subject: '', title: '', description: '', due_date: '' });
  const [students, setStudents] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [selectedHW, setSelectedHW] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [reportForm, setReportForm] = useState<any>({ student_id: '', period: 'monthly', subject: '', marks_obtained: '', total_marks: '100', remarks: '' });
  const [studentReports, setStudentReports] = useState<any[]>([]);
  const [behaviorForm, setBehaviorForm] = useState<any>({ student_id: '', log_date: new Date().toISOString().split('T')[0], type: 'positive', description: '' });
  const [behaviorLogs, setBehaviorLogs] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [hwDueToday, setHwDueToday] = useState(0);
  const [ungradedCount, setUngradedCount] = useState(0);

  useEffect(() => {
    (async () => {
      const result = await checkSessionAndRole('teacher');
      if (!result) { navigate('/login'); return; }
      setProfile(result.profile);
      const { data: teacherData } = await supabase.from('teachers').select('*').eq('profile_id', result.profile.id).single();
      setTeacher(teacherData);
      setLoading(false);
    })();
  }, [navigate]);

  const loadHomework = useCallback(async () => {
    if (!teacher) return;
    const { data } = await supabase.from('homework').select('*').eq('teacher_id', teacher.id).order('created_at', { ascending: false });
    setHomework(data || []);
    const today = new Date().toISOString().split('T')[0];
    setHwDueToday(data?.filter(h => h.due_date === today).length || 0);
  }, [teacher]);

  const loadStudents = useCallback(async () => {
    if (!teacher?.classes_assigned) return;
    const { data } = await supabase.from('students').select('*, profiles:profile_id(full_name, email)').in('class', teacher.classes_assigned);
    setStudents(data || []);
  }, [teacher]);

  const loadNotifications = useCallback(async () => {
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
    setNotifications(data?.filter(n => n.target_roles?.includes('teacher') || n.target_roles?.includes('all')) || []);
  }, []);

  const loadUngradedCount = useCallback(async () => {
    if (!teacher) return;
    const { data: hw } = await supabase.from('homework').select('id').eq('teacher_id', teacher.id);
    if (!hw || hw.length === 0) { setUngradedCount(0); return; }
    const hwIds = hw.map(h => h.id);
    const { count } = await supabase.from('homework_submissions').select('id', { count: 'exact', head: true }).in('homework_id', hwIds).eq('status', 'pending');
    setUngradedCount(count || 0);
  }, [teacher]);

  useEffect(() => {
    if (!loading && teacher) {
      if (activeView === 'dashboard') { loadHomework(); loadNotifications(); loadUngradedCount(); }
      if (activeView === 'homework') { loadHomework(); loadStudents(); }
      if (activeView === 'students') loadStudents();
      if (activeView === 'reports') loadStudents();
      if (activeView === 'behavior') { loadStudents(); loadBehaviorLogs(); }
      if (activeView === 'notifications') loadNotifications();
    }
  }, [activeView, loading, teacher, loadHomework, loadStudents, loadNotifications, loadUngradedCount]);

  // Realtime for submissions
  useEffect(() => {
    if (!teacher) return;
    const channel = supabase.channel('teacher-subs').on('postgres_changes', { event: '*', schema: 'public', table: 'homework_submissions' }, () => {
      if (activeView === 'homework' && selectedHW) loadSubmissions(selectedHW.id);
      loadUngradedCount();
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [teacher, activeView, selectedHW, loadUngradedCount]);

  const createHomework = async () => {
    if (!teacher) return;
    setSaving(true);
    try {
      const { data: hw, error } = await supabase.from('homework').insert({
        teacher_id: teacher.id, class: hwForm.class, subject: hwForm.subject, title: hwForm.title, description: hwForm.description, due_date: hwForm.due_date
      }).select().single();
      if (error) throw error;

      const classStudents = students.filter(s => s.class === hwForm.class);
      if (classStudents.length > 0) {
        const subs = classStudents.map(s => ({ homework_id: hw.id, student_id: s.id, status: 'pending' as const }));
        await supabase.from('homework_submissions').insert(subs);
      }

      setShowCreateHW(false);
      setHwForm({ class: '', subject: '', title: '', description: '', due_date: '' });
      loadHomework();
      showToast('Homework created!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed', 'error');
    }
    setSaving(false);
  };

  const loadSubmissions = async (hwId: string) => {
    const { data } = await supabase.from('homework_submissions').select('*, students(student_id, profiles:profile_id(full_name))').eq('homework_id', hwId);
    setSubmissions(data || []);
  };

  const openHWDetail = async (hw: any) => {
    setSelectedHW(hw);
    await loadSubmissions(hw.id);
  };

  const updateSubmission = async (subId: string, status: string, remarks: string) => {
    await supabase.from('homework_submissions').update({ status, remarks, marked_by: teacher?.id, submitted_at: status === 'submitted' ? new Date().toISOString() : null }).eq('id', subId);
    if (selectedHW) await loadSubmissions(selectedHW.id);
    showToast('Updated', 'success');
  };

  const submitReport = async () => {
    if (!teacher || !reportForm.student_id || !reportForm.subject) { showToast('Fill all fields', 'warning'); return; }
    setSaving(true);
    const grade = calculateGrade(parseFloat(reportForm.marks_obtained), parseFloat(reportForm.total_marks));
    await supabase.from('reports').insert({
      student_id: reportForm.student_id, teacher_id: teacher.id, period: reportForm.period,
      subject: reportForm.subject, marks_obtained: parseFloat(reportForm.marks_obtained),
      total_marks: parseFloat(reportForm.total_marks), grade, remarks: reportForm.remarks
    });
    setReportForm({ student_id: '', period: 'monthly', subject: '', marks_obtained: '', total_marks: '100', remarks: '' });
    showToast('Report submitted', 'success');
    if (reportForm.student_id) loadStudentReports(reportForm.student_id);
    setSaving(false);
  };

  const loadStudentReports = async (studentId: string) => {
    const { data } = await supabase.from('reports').select('*').eq('student_id', studentId).eq('teacher_id', teacher?.id).order('created_at', { ascending: false });
    setStudentReports(data || []);
  };

  const submitBehavior = async () => {
    if (!teacher || !behaviorForm.student_id || !behaviorForm.description) { showToast('Fill all fields', 'warning'); return; }
    setSaving(true);
    await supabase.from('behavior_logs').insert({
      student_id: behaviorForm.student_id, teacher_id: teacher.id,
      log_date: behaviorForm.log_date, type: behaviorForm.type, description: behaviorForm.description
    });
    setBehaviorForm({ student_id: '', log_date: new Date().toISOString().split('T')[0], type: 'positive', description: '' });
    showToast('Log added', 'success');
    loadBehaviorLogs();
    setSaving(false);
  };

  const loadBehaviorLogs = async () => {
    if (!teacher) return;
    const { data } = await supabase.from('behavior_logs').select('*, students(profiles:profile_id(full_name))').eq('teacher_id', teacher.id).order('log_date', { ascending: false }).limit(30);
    setBehaviorLogs(data || []);
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="spinner"></div></div>;

  return (
    <div className="panel-layout">
      <Sidebar items={sidebarItems} activeKey={activeView} onSelect={setActiveView} userName={profile?.full_name || ''} userRole="teacher" />
      <main className="panel-main">
        {activeView === 'dashboard' && (
          <>
            <div className="page-header">
              <h1 className="page-title">{getGreeting()}, {profile?.full_name?.split(' ')[0]}!</h1>
              <p className="page-subtitle">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
            <div className="stats-grid">
              <div className="stat-card"><div className="stat-icon" style={{ background: '#dbeafe', color: '#2563eb' }}><i className="fas fa-chalkboard"></i></div><div className="stat-value">{teacher?.classes_assigned?.length || 0}</div><div className="stat-label">My Classes</div></div>
              <div className="stat-card"><div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}><i className="fas fa-clock"></i></div><div className="stat-value">{hwDueToday}</div><div className="stat-label">Due Today</div></div>
              <div className="stat-card"><div className="stat-icon" style={{ background: '#fee2e2', color: '#dc2626' }}><i className="fas fa-exclamation"></i></div><div className="stat-value">{ungradedCount}</div><div className="stat-label">Ungraded</div></div>
            </div>
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 12 }}>My Subjects & Classes</h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {teacher?.subjects?.map((s: string) => <span key={s} className="badge badge-gold">{s}</span>)}
                {teacher?.classes_assigned?.map((c: string) => <span key={c} className="badge badge-navy">{c}</span>)}
              </div>
            </div>
            <div className="card" style={{ marginTop: 16 }}>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 12 }}>Notifications</h3>
              {notifications.slice(0, 5).map(n => (
                <div key={n.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <h4 style={{ fontSize: 14 }}>{n.title}</h4>
                  <p style={{ fontSize: 13, color: '#666' }}>{n.body}</p>
                  <span style={{ fontSize: 11, color: '#999' }}>{timeAgo(n.created_at)}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {activeView === 'homework' && (
          <>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <h1 className="page-title">My Homework</h1>
              <button className="btn btn-primary" onClick={() => setShowCreateHW(true)}><i className="fas fa-plus"></i> Create</button>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {homework.map(h => (
                <div key={h.id} className="card" style={{ cursor: 'pointer' }} onClick={() => openHWDetail(h)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <h4 style={{ color: 'var(--color-navy)' }}>{h.title}</h4>
                      <p style={{ fontSize: 13, color: '#666' }}>{h.class} · {h.subject} · Due: {new Date(h.due_date).toLocaleDateString()}</p>
                    </div>
                    <span className={`badge ${new Date(h.due_date) < new Date() ? 'badge-danger' : 'badge-success'}`}>
                      {new Date(h.due_date) < new Date() ? 'Overdue' : 'Active'}
                    </span>
                  </div>
                </div>
              ))}
              {homework.length === 0 && <div className="card" style={{ textAlign: 'center', color: '#999' }}>No homework created yet</div>}
            </div>
            <Modal isOpen={showCreateHW} onClose={() => setShowCreateHW(false)} title="Create Homework">
              <div className="form-group"><label className="form-label">Class</label><select className="form-select" value={hwForm.class} onChange={e => setHwForm((p: any) => ({ ...p, class: e.target.value }))}><option value="">Select</option>{teacher?.classes_assigned?.map((c: string) => <option key={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Subject</label><select className="form-select" value={hwForm.subject} onChange={e => setHwForm((p: any) => ({ ...p, subject: e.target.value }))}><option value="">Select</option>{teacher?.subjects?.map((s: string) => <option key={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={hwForm.title} onChange={e => setHwForm((p: any) => ({ ...p, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" rows={3} value={hwForm.description} onChange={e => setHwForm((p: any) => ({ ...p, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={hwForm.due_date} onChange={e => setHwForm((p: any) => ({ ...p, due_date: e.target.value }))} /></div>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={createHomework} disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
            </Modal>
            <Modal isOpen={!!selectedHW} onClose={() => setSelectedHW(null)} title={selectedHW?.title || 'Submissions'} wide>
              {selectedHW && (
                <div>
                  <p style={{ fontSize: 14, color: '#666', marginBottom: 16 }}>{selectedHW.class} · {selectedHW.subject} · Due: {new Date(selectedHW.due_date).toLocaleDateString()}</p>
                  <div className="data-table-container" style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                      <thead><tr><th>Student</th><th>Status</th><th>Remarks</th><th>Action</th></tr></thead>
                      <tbody>{submissions.map(s => (
                        <tr key={s.id}>
                          <td style={{ fontWeight: 600 }}>{(s.students as any)?.profiles?.full_name}</td>
                          <td><span className={`badge badge-${s.status === 'submitted' ? 'success' : s.status === 'incomplete' ? 'danger' : 'warning'}`}>{s.status}</span></td>
                          <td style={{ fontSize: 13 }}>{s.remarks || '—'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <select className="form-select" style={{ width: 'auto', padding: '6px 10px', fontSize: 13 }} value={s.status} onChange={e => updateSubmission(s.id, e.target.value, s.remarks || '')}>
                                <option value="pending">Pending</option><option value="submitted">Submitted</option><option value="incomplete">Incomplete</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                </div>
              )}
            </Modal>
          </>
        )}

        {activeView === 'students' && (
          <>
            <div className="page-header"><h1 className="page-title">My Students</h1></div>
            <div className="card"><div className="data-table-container" style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead><tr><th>Name</th><th>Class</th><th>Section</th><th>Roll</th></tr></thead>
                <tbody>{students.map(s => (
                  <tr key={s.id}><td style={{ fontWeight: 600 }}>{(s.profiles as any)?.full_name}</td><td>{s.class}</td><td>{s.section}</td><td>{s.roll_number}</td></tr>
                ))}</tbody>
              </table>
            </div></div>
          </>
        )}

        {activeView === 'reports' && (
          <>
            <div className="page-header"><h1 className="page-title">Performance Reports</h1></div>
            <div className="card" style={{ marginBottom: 24 }}>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 16 }}>Submit Report</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                <div className="form-group"><label className="form-label">Student</label><select className="form-select" value={reportForm.student_id} onChange={e => { setReportForm((p: any) => ({ ...p, student_id: e.target.value })); if (e.target.value) loadStudentReports(e.target.value); }}><option value="">Select</option>{students.map(s => <option key={s.id} value={s.id}>{(s.profiles as any)?.full_name} ({s.class})</option>)}</select></div>
                <div className="form-group"><label className="form-label">Period</label><select className="form-select" value={reportForm.period} onChange={e => setReportForm((p: any) => ({ ...p, period: e.target.value }))}><option>weekly</option><option>monthly</option><option>term</option></select></div>
                <div className="form-group"><label className="form-label">Subject</label><select className="form-select" value={reportForm.subject} onChange={e => setReportForm((p: any) => ({ ...p, subject: e.target.value }))}><option value="">Select</option>{teacher?.subjects?.map((s: string) => <option key={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Marks Obtained</label><input className="form-input" type="number" value={reportForm.marks_obtained} onChange={e => setReportForm((p: any) => ({ ...p, marks_obtained: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Total Marks</label><input className="form-input" type="number" value={reportForm.total_marks} onChange={e => setReportForm((p: any) => ({ ...p, total_marks: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Remarks</label><input className="form-input" value={reportForm.remarks} onChange={e => setReportForm((p: any) => ({ ...p, remarks: e.target.value }))} /></div>
              </div>
              {reportForm.marks_obtained && reportForm.total_marks && (
                <div style={{ background: '#f8f9fc', padding: 12, borderRadius: 8, marginBottom: 12 }}>
                  Auto Grade: <span className="badge badge-gold">{calculateGrade(parseFloat(reportForm.marks_obtained), parseFloat(reportForm.total_marks))}</span>
                </div>
              )}
              <button className="btn btn-primary" onClick={submitReport} disabled={saving}>{saving ? 'Submitting...' : 'Submit Report'}</button>
            </div>
            {studentReports.length > 0 && (
              <div className="card">
                <h4 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>Past Reports for Selected Student</h4>
                <div className="data-table-container" style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead><tr><th>Subject</th><th>Marks</th><th>Grade</th><th>Period</th><th>Date</th></tr></thead>
                    <tbody>{studentReports.map(r => (
                      <tr key={r.id}><td>{r.subject}</td><td>{r.marks_obtained}/{r.total_marks}</td><td><span className="badge badge-gold">{r.grade}</span></td><td>{r.period}</td><td>{new Date(r.created_at).toLocaleDateString()}</td></tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {activeView === 'behavior' && (
          <>
            <div className="page-header"><h1 className="page-title">Behavior Log</h1></div>
            <div className="card" style={{ marginBottom: 24 }}>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 16 }}>Add Entry</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                <div className="form-group"><label className="form-label">Student</label><select className="form-select" value={behaviorForm.student_id} onChange={e => setBehaviorForm((p: any) => ({ ...p, student_id: e.target.value }))}><option value="">Select</option>{students.map(s => <option key={s.id} value={s.id}>{(s.profiles as any)?.full_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Date</label><input className="form-input" type="date" value={behaviorForm.log_date} onChange={e => setBehaviorForm((p: any) => ({ ...p, log_date: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={behaviorForm.type} onChange={e => setBehaviorForm((p: any) => ({ ...p, type: e.target.value }))}><option value="positive">Positive</option><option value="neutral">Neutral</option><option value="negative">Negative</option></select></div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}><label className="form-label">Description</label><textarea className="form-input" rows={2} value={behaviorForm.description} onChange={e => setBehaviorForm((p: any) => ({ ...p, description: e.target.value }))} /></div>
              </div>
              <button className="btn btn-primary" onClick={submitBehavior} disabled={saving}>{saving ? 'Saving...' : 'Add Log'}</button>
            </div>
            <div className="card">
              <h4 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>Recent Logs</h4>
              {behaviorLogs.map(b => (
                <div key={b.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0', display: 'flex', gap: 12, alignItems: 'center' }}>
                  <span className={`badge badge-${b.type === 'positive' ? 'success' : b.type === 'negative' ? 'danger' : 'warning'}`}>{b.type}</span>
                  <div style={{ flex: 1 }}>
                    <strong style={{ fontSize: 14 }}>{(b.students as any)?.profiles?.full_name}</strong>
                    <p style={{ fontSize: 13, color: '#666' }}>{b.description}</p>
                  </div>
                  <span style={{ fontSize: 12, color: '#999' }}>{new Date(b.log_date).toLocaleDateString()}</span>
                </div>
              ))}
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
