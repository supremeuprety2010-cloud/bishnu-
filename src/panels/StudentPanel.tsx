import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { checkSessionAndRole, getGreeting, formatDate, timeAgo, type UserProfile } from '../lib/auth';
import Modal from '../components/Modal';
import { showToast } from '../components/Toast';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend } from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

export default function StudentPanel() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [student, setStudent] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('home');
  const [homework, setHomework] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [feeRecords, setFeeRecords] = useState<any[]>([]);
  const [feeStructure, setFeeStructure] = useState<any>(null);
  const [selectedHW, setSelectedHW] = useState<any>(null);
  const [, setBehaviorLogs] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    (async () => {
      const result = await checkSessionAndRole('student');
      if (!result) { navigate('/login'); return; }
      setProfile(result.profile);
      const { data: studentData } = await supabase.from('students').select('*, parent:parent_profile_id(full_name, phone)').eq('profile_id', result.profile.id).single();
      setStudent(studentData);
      setLoading(false);
    })();
  }, [navigate]);

  const loadHomework = useCallback(async () => {
    if (!student) return;
    const { data: hw } = await supabase.from('homework').select('*, teachers(profiles:profile_id(full_name))').eq('class', student.class).order('due_date', { ascending: false });
    if (hw) {
      const enriched = await Promise.all(hw.map(async h => {
        const { data: sub } = await supabase.from('homework_submissions').select('*').eq('homework_id', h.id).eq('student_id', student.id).single();
        return { ...h, submission: sub };
      }));
      setHomework(enriched);
    }
  }, [student]);

  const loadReports = useCallback(async () => {
    if (!student) return;
    const { data } = await supabase.from('reports').select('*').eq('student_id', student.id).order('created_at', { ascending: false });
    setReports(data || []);
  }, [student]);

  const loadNotifications = useCallback(async () => {
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
    const filtered = data?.filter(n => n.target_roles?.includes('student') || n.target_roles?.includes('all')) || [];
    setNotifications(filtered);
    setUnreadCount(filtered.filter(n => !n.is_read_by?.includes(profile?.id)).length);
  }, [profile]);

  const loadFees = useCallback(async () => {
    if (!student) return;
    const { data: fees } = await supabase.from('fee_records').select('*').eq('student_id', student.id).order('payment_date', { ascending: false });
    setFeeRecords(fees || []);
    const { data: fs } = await supabase.from('fee_structure').select('*').eq('class', student.class).limit(1);
    if (fs && fs.length > 0) setFeeStructure(fs[0]);
  }, [student]);

  const loadBehavior = useCallback(async () => {
    if (!student) return;
    const { data } = await supabase.from('behavior_logs').select('*').eq('student_id', student.id).order('log_date', { ascending: false });
    setBehaviorLogs(data || []);
  }, [student]);

  useEffect(() => {
    if (!loading && student) {
      loadHomework(); loadReports(); loadNotifications(); loadFees(); loadBehavior();
    }
  }, [loading, student, loadHomework, loadReports, loadNotifications, loadFees, loadBehavior]);

  // Realtime
  useEffect(() => {
    if (!student) return;
    const channel = supabase.channel('student-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'homework_submissions', filter: `student_id=eq.${student.id}` }, () => { loadHomework(); showToast('Homework status updated!', 'info'); })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => loadNotifications())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [student, loadHomework, loadNotifications]);

  const markRead = async (notifId: string) => {
    if (!profile) return;
    const notif = notifications.find(n => n.id === notifId);
    if (notif && !notif.is_read_by?.includes(profile.id)) {
      await supabase.from('notifications').update({ is_read_by: [...(notif.is_read_by || []), profile.id] }).eq('id', notifId);
      loadNotifications();
    }
  };

  const totalPaid = feeRecords.reduce((s, f) => s + (f.amount_paid || 0), 0);
  const totalDue = feeStructure?.total_yearly || 0;
  const outstanding = totalDue - totalPaid;
  const upcomingHW = homework.filter(h => new Date(h.due_date) >= new Date()).slice(0, 3);
  const latestReport = reports[0];

  const reportChartData = {
    labels: reports.slice(0, 10).reverse().map(r => r.subject?.substring(0, 4)),
    datasets: [{ label: 'Marks', data: reports.slice(0, 10).reverse().map(r => r.marks_obtained), borderColor: '#D4AF37', backgroundColor: 'rgba(212,175,55,0.1)', fill: true, tension: 0.3 }]
  };

  const tabs = [
    { key: 'home', icon: 'fas fa-home', label: 'Home' },
    { key: 'homework', icon: 'fas fa-book', label: 'Homework' },
    { key: 'reports', icon: 'fas fa-chart-line', label: 'Reports' },
    { key: 'profile', icon: 'fas fa-user', label: 'Profile' },
    { key: 'notifications', icon: 'fas fa-bell', label: 'Notifs' },
  ];

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="spinner"></div></div>;

  return (
    <div style={{ minHeight: '100vh', background: '#f8f9fc', paddingBottom: 80 }}>
      {/* Top Header */}
      <div style={{ background: 'var(--color-navy)', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/images/logo.png" alt="" style={{ width: 32, height: 32, borderRadius: '50%' }} />
          <span style={{ color: 'white', fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 14 }}>BBES Student</span>
        </div>
        <button onClick={async () => { await supabase.auth.signOut(); navigate('/login'); }} style={{ background: 'none', border: 'none', color: '#D4AF37', fontSize: 14, cursor: 'pointer' }}><i className="fas fa-sign-out-alt"></i></button>
      </div>

      <div style={{ padding: '20px 16px' }}>
        {/* HOME */}
        {activeTab === 'home' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 4 }}>{getGreeting()}, {profile?.full_name?.split(' ')[0]}!</h1>
            <p style={{ color: '#666', fontSize: 14, marginBottom: 20 }}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
            <span className="badge badge-navy" style={{ marginBottom: 20, display: 'inline-block' }}>{student?.class} · Section {student?.section}</span>

            {/* Fee Status */}
            <div className="card" style={{ marginBottom: 16, borderLeft: `4px solid ${outstanding > 0 ? '#EF4444' : '#22C55E'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><h4 style={{ fontSize: 14, color: '#666' }}>Fee Status</h4><p style={{ fontWeight: 700, fontSize: 18, color: outstanding > 0 ? '#dc2626' : '#16a34a' }}>{outstanding > 0 ? `Rs. ${outstanding.toLocaleString()} Due` : 'All Fees Paid ✓'}</p></div>
                <i className={`fas fa-${outstanding > 0 ? 'exclamation-circle' : 'check-circle'}`} style={{ fontSize: 28, color: outstanding > 0 ? '#EF4444' : '#22C55E' }}></i>
              </div>
            </div>

            {/* Upcoming Homework */}
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, color: 'var(--color-navy)', marginBottom: 12 }}>Upcoming Homework</h3>
            {upcomingHW.map(h => (
              <div key={h.id} className="card" style={{ marginBottom: 8, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><h4 style={{ fontSize: 14, color: 'var(--color-navy)' }}>{h.title}</h4><p style={{ fontSize: 12, color: '#666' }}>{h.subject} · Due: {formatDate(h.due_date)}</p></div>
                  <span className={`badge badge-${h.submission?.status === 'submitted' ? 'success' : h.submission?.status === 'incomplete' ? 'danger' : 'warning'}`}>{h.submission?.status || 'pending'}</span>
                </div>
              </div>
            ))}
            {upcomingHW.length === 0 && <p style={{ color: '#999', fontSize: 14, marginBottom: 16 }}>No upcoming homework</p>}

            {/* Latest Report */}
            {latestReport && (
              <div className="card" style={{ marginTop: 16 }}>
                <h4 style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>Latest Report</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{latestReport.subject}: {latestReport.marks_obtained}/{latestReport.total_marks}</span>
                  <span className="badge badge-gold">{latestReport.grade}</span>
                </div>
              </div>
            )}
          </>
        )}

        {/* HOMEWORK */}
        {activeTab === 'homework' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 16 }}>My Homework</h1>
            {homework.map(h => (
              <div key={h.id} className="card" style={{ marginBottom: 12, cursor: 'pointer' }} onClick={() => setSelectedHW(h)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h4 style={{ fontSize: 15, color: 'var(--color-navy)' }}>{h.title}</h4>
                    <p style={{ fontSize: 13, color: '#666', marginTop: 4 }}>{h.subject} · By: {(h.teachers as any)?.profiles?.full_name}</p>
                    <p style={{ fontSize: 12, color: '#999', marginTop: 2 }}>Due: {formatDate(h.due_date)}</p>
                  </div>
                  <span className={`badge badge-${h.submission?.status === 'submitted' ? 'success' : h.submission?.status === 'incomplete' ? 'danger' : 'warning'}`}>{h.submission?.status || 'pending'}</span>
                </div>
              </div>
            ))}
            <Modal isOpen={!!selectedHW} onClose={() => setSelectedHW(null)} title={selectedHW?.title}>
              {selectedHW && (
                <div>
                  <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
                    <div><span style={{ fontSize: 12, color: '#999' }}>Subject</span><p style={{ fontWeight: 600 }}>{selectedHW.subject}</p></div>
                    <div><span style={{ fontSize: 12, color: '#999' }}>Teacher</span><p style={{ fontWeight: 600 }}>{(selectedHW.teachers as any)?.profiles?.full_name}</p></div>
                    <div><span style={{ fontSize: 12, color: '#999' }}>Due Date</span><p style={{ fontWeight: 600 }}>{formatDate(selectedHW.due_date)}</p></div>
                    <div><span style={{ fontSize: 12, color: '#999' }}>Status</span><p><span className={`badge badge-${selectedHW.submission?.status === 'submitted' ? 'success' : selectedHW.submission?.status === 'incomplete' ? 'danger' : 'warning'}`}>{selectedHW.submission?.status || 'pending'}</span></p></div>
                    {selectedHW.description && <div><span style={{ fontSize: 12, color: '#999' }}>Description</span><p style={{ color: '#444', lineHeight: 1.6 }}>{selectedHW.description}</p></div>}
                    {selectedHW.submission?.remarks && <div><span style={{ fontSize: 12, color: '#999' }}>Teacher Remarks</span><p style={{ color: '#444', fontStyle: 'italic' }}>{selectedHW.submission.remarks}</p></div>}
                  </div>
                </div>
              )}
            </Modal>
          </>
        )}

        {/* REPORTS */}
        {activeTab === 'reports' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 16 }}>My Reports</h1>
            {reports.length > 3 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <h4 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>Performance Trend</h4>
                <Line data={reportChartData} options={{ responsive: true, plugins: { legend: { display: false } }, animation: { duration: 1000 } }} />
              </div>
            )}
            {reports.map(r => (
              <div key={r.id} className="card" style={{ marginBottom: 8, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ fontSize: 14, color: 'var(--color-navy)' }}>{r.subject}</h4>
                    <p style={{ fontSize: 12, color: '#666' }}>{r.period} · {formatDate(r.created_at)}</p>
                    {r.remarks && <p style={{ fontSize: 12, color: '#888', fontStyle: 'italic', marginTop: 4 }}>{r.remarks}</p>}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: 'var(--color-navy)' }}>{r.marks_obtained}/{r.total_marks}</div>
                    <span className="badge badge-gold">{r.grade}</span>
                  </div>
                </div>
              </div>
            ))}
            {reports.length === 0 && <p style={{ color: '#999', textAlign: 'center' }}>No reports yet</p>}
          </>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 16 }}>My Profile</h1>
            <div className="card">
              <div style={{ textAlign: 'center', marginBottom: 24 }}>
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--color-navy)', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 700, margin: '0 auto 12px' }}>{profile?.full_name?.charAt(0)}</div>
                <h3 style={{ color: 'var(--color-navy)' }}>{profile?.full_name}</h3>
                <span className="badge badge-navy">{student?.student_id}</span>
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
                {[['Class', student?.class], ['Section', student?.section], ['Roll Number', student?.roll_number], ['Date of Birth', student?.date_of_birth], ['Gender', student?.gender], ['Blood Group', student?.blood_group], ['Address', profile?.address], ['Parent', (student?.parent as any)?.full_name], ['Parent Phone', (student?.parent as any)?.phone], ['Admission Date', student?.admission_date], ['Emergency Contact', student?.emergency_contact], ['Email', profile?.email]].map(([l, v], i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                    <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--color-navy)' }}>{l as string}</span>
                    <span style={{ fontSize: 14, color: '#555' }}>{(v as string) || '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 16 }}>Notifications</h1>
            {notifications.map(n => (
              <div key={n.id} className="card" style={{ marginBottom: 8, borderLeft: `3px solid ${!n.is_read_by?.includes(profile?.id) ? 'var(--color-gold)' : '#eee'}` }} onClick={() => markRead(n.id)}>
                <h4 style={{ fontSize: 15, color: 'var(--color-navy)' }}>{n.title}</h4>
                <p style={{ fontSize: 13, color: '#666', marginTop: 4 }}>{n.body}</p>
                <span style={{ fontSize: 11, color: '#999' }}>{timeAgo(n.created_at)}</span>
              </div>
            ))}
            {notifications.length === 0 && <p style={{ color: '#999', textAlign: 'center' }}>No notifications</p>}
          </>
        )}
      </div>

      {/* Bottom Tab Nav */}
      <div className="mobile-nav" style={{ display: 'block' }}>
        <div className="mobile-nav-items">
          {tabs.map(t => (
            <button key={t.key} className={`mobile-nav-item ${activeTab === t.key ? 'active' : ''}`} onClick={() => setActiveTab(t.key)} style={{ position: 'relative' }}>
              <i className={t.icon}></i>
              <span>{t.label}</span>
              {t.key === 'notifications' && unreadCount > 0 && (
                <span className="notif-badge" style={{ position: 'absolute', top: 2, right: 2 }}>{unreadCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
