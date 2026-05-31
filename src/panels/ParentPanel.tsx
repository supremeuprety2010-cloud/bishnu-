import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { checkSessionAndRole, getGreeting, formatDate, timeAgo, type UserProfile } from '../lib/auth';
import Modal from '../components/Modal';
import { showToast } from '../components/Toast';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend } from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

export default function ParentPanel() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChild, setSelectedChild] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('home');
  const [homework, setHomework] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [feeRecords, setFeeRecords] = useState<any[]>([]);
  const [feeStructure, setFeeStructure] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [behaviorLogs, setBehaviorLogs] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showReceipt, setShowReceipt] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const result = await checkSessionAndRole('parent');
      if (!result) { navigate('/login'); return; }
      setProfile(result.profile);
      const { data: kids } = await supabase.from('students').select('*, profiles:profile_id(full_name, photo_url)').eq('parent_profile_id', result.profile.id);
      setChildren(kids || []);
      if (kids && kids.length > 0) setSelectedChild(kids[0]);
      setLoading(false);
    })();
  }, [navigate]);

  const loadChildData = useCallback(async () => {
    if (!selectedChild) return;
    const [hw, reps, fees, fs, beh] = await Promise.all([
      supabase.from('homework').select('*, teachers(profiles:profile_id(full_name))').eq('class', selectedChild.class).order('due_date', { ascending: false }),
      supabase.from('reports').select('*').eq('student_id', selectedChild.id).order('created_at', { ascending: false }),
      supabase.from('fee_records').select('*').eq('student_id', selectedChild.id).order('payment_date', { ascending: false }),
      supabase.from('fee_structure').select('*').eq('class', selectedChild.class).limit(1),
      supabase.from('behavior_logs').select('*').eq('student_id', selectedChild.id).order('log_date', { ascending: false }),
    ]);

    // Enrich homework with submissions
    const hwData = hw.data || [];
    const enriched = await Promise.all(hwData.map(async h => {
      const { data: sub } = await supabase.from('homework_submissions').select('*').eq('homework_id', h.id).eq('student_id', selectedChild.id).single();
      return { ...h, submission: sub };
    }));
    setHomework(enriched);
    setReports(reps.data || []);
    setFeeRecords(fees.data || []);
    setFeeStructure(fs.data?.[0] || null);
    setBehaviorLogs(beh.data || []);
  }, [selectedChild]);

  const loadNotifications = useCallback(async () => {
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
    const filtered = data?.filter(n => n.target_roles?.includes('parent') || n.target_roles?.includes('all')) || [];
    setNotifications(filtered);
    setUnreadCount(filtered.filter(n => !n.is_read_by?.includes(profile?.id)).length);
  }, [profile]);

  useEffect(() => {
    if (!loading && selectedChild) { loadChildData(); loadNotifications(); }
  }, [loading, selectedChild, loadChildData, loadNotifications]);

  // Realtime
  useEffect(() => {
    if (!selectedChild) return;
    const channel = supabase.channel('parent-rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'fee_records', filter: `student_id=eq.${selectedChild.id}` }, () => { loadChildData(); showToast('New fee payment recorded!', 'info'); })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => loadNotifications())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selectedChild, loadChildData, loadNotifications]);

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

  const submittedCount = homework.filter(h => h.submission?.status === 'submitted').length;
  const incompleteCount = homework.filter(h => h.submission?.status === 'incomplete').length;
  const pendingCount = homework.filter(h => !h.submission || h.submission?.status === 'pending').length;

  const reportChartData = {
    labels: reports.slice(0, 10).reverse().map(r => r.subject?.substring(0, 4)),
    datasets: [{ label: 'Marks', data: reports.slice(0, 10).reverse().map(r => r.marks_obtained), borderColor: '#D4AF37', backgroundColor: 'rgba(212,175,55,0.1)', fill: true, tension: 0.3 }]
  };

  const tabs = [
    { key: 'home', icon: 'fas fa-home', label: 'Home' },
    { key: 'fees', icon: 'fas fa-money-bill', label: 'Fees' },
    { key: 'homework', icon: 'fas fa-book', label: 'Homework' },
    { key: 'reports', icon: 'fas fa-chart-line', label: 'Reports' },
    { key: 'notifications', icon: 'fas fa-bell', label: 'Notifs' },
  ];

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="spinner"></div></div>;

  return (
    <div style={{ minHeight: '100vh', background: '#f8f9fc', paddingBottom: 80 }}>
      <div style={{ background: 'var(--color-navy)', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/images/logo.png" alt="" style={{ width: 32, height: 32, borderRadius: '50%' }} />
          <span style={{ color: 'white', fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 14 }}>BBES Parent</span>
        </div>
        <button onClick={async () => { await supabase.auth.signOut(); navigate('/login'); }} style={{ background: 'none', border: 'none', color: '#D4AF37', fontSize: 14, cursor: 'pointer' }}><i className="fas fa-sign-out-alt"></i></button>
      </div>

      {/* Child Selector */}
      {children.length > 1 && (
        <div style={{ padding: '12px 16px', background: 'white', borderBottom: '1px solid #eee' }}>
          <select className="form-select" value={selectedChild?.id} onChange={e => setSelectedChild(children.find(c => c.id === e.target.value))}>
            {children.map(c => <option key={c.id} value={c.id}>{(c.profiles as any)?.full_name} ({c.class})</option>)}
          </select>
        </div>
      )}

      <div style={{ padding: '20px 16px' }}>
        {/* HOME */}
        {activeTab === 'home' && selectedChild && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 4 }}>{getGreeting()}, {profile?.full_name?.split(' ')[0]}!</h1>
            <p style={{ color: '#666', fontSize: 14, marginBottom: 20 }}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>

            <div className="card" style={{ marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--color-navy)', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 20 }}>{(selectedChild.profiles as any)?.full_name?.charAt(0)}</div>
              <div><h3 style={{ color: 'var(--color-navy)', fontSize: 16 }}>{(selectedChild.profiles as any)?.full_name}</h3><span className="badge badge-navy">{selectedChild.class} · Section {selectedChild.section}</span></div>
            </div>

            <div className="card" style={{ marginBottom: 12, borderLeft: `4px solid ${outstanding > 0 ? '#EF4444' : '#22C55E'}` }}>
              <h4 style={{ fontSize: 13, color: '#666' }}>Fee Status</h4>
              <p style={{ fontWeight: 700, fontSize: 18, color: outstanding > 0 ? '#dc2626' : '#16a34a' }}>{outstanding > 0 ? `Rs. ${outstanding.toLocaleString()} Due` : 'All Fees Paid ✓'}</p>
            </div>

            <div className="card" style={{ marginBottom: 12 }}>
              <h4 style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>Homework This Week</h4>
              <div style={{ display: 'flex', gap: 12 }}>
                <span className="badge badge-success">{submittedCount} Submitted</span>
                <span className="badge badge-danger">{incompleteCount} Incomplete</span>
                <span className="badge badge-warning">{pendingCount} Pending</span>
              </div>
            </div>

            {reports[0] && (
              <div className="card" style={{ marginBottom: 12 }}>
                <h4 style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>Latest Report</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{reports[0].subject}: {reports[0].marks_obtained}/{reports[0].total_marks}</span>
                  <span className="badge badge-gold">{reports[0].grade}</span>
                </div>
              </div>
            )}
          </>
        )}

        {/* FEES */}
        {activeTab === 'fees' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 16 }}>Fees</h1>
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', marginBottom: 16 }}>
              <div className="stat-card"><div className="stat-label">Total Due</div><div className="stat-value" style={{ fontSize: 20 }}>Rs. {totalDue.toLocaleString()}</div></div>
              <div className="stat-card"><div className="stat-label">Paid</div><div className="stat-value" style={{ fontSize: 20, color: '#16a34a' }}>Rs. {totalPaid.toLocaleString()}</div></div>
              <div className="stat-card"><div className="stat-label">Outstanding</div><div className="stat-value" style={{ fontSize: 20, color: outstanding > 0 ? '#dc2626' : '#16a34a' }}>Rs. {outstanding.toLocaleString()}</div></div>
            </div>

            {feeStructure && (
              <div className="card" style={{ marginBottom: 16 }}>
                <h4 style={{ color: 'var(--color-navy)', marginBottom: 8 }}>Fee Structure - {selectedChild?.class}</h4>
                {[['Monthly Fee', feeStructure.monthly_fee], ['Admission Fee', feeStructure.admission_fee], ['Exam Fee', feeStructure.exam_fee], ['Other Fee', feeStructure.other_fee], ['Total Yearly', feeStructure.total_yearly]].map(([l, v], i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f0f0f0', fontSize: 14 }}>
                    <span>{l as string}</span><span style={{ fontWeight: i === 4 ? 700 : 400 }}>Rs. {(v as number)?.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="card">
              <h4 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>Payment History</h4>
              {feeRecords.map(f => (
                <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{f.month}</span>
                    <p style={{ fontSize: 12, color: '#999' }}>{formatDate(f.payment_date)} · {f.receipt_number}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontWeight: 700, color: '#16a34a' }}>Rs. {f.amount_paid?.toLocaleString()}</span>
                    <button className="btn btn-sm btn-outline" style={{ marginLeft: 8 }} onClick={() => setShowReceipt(f)}><i className="fas fa-print"></i></button>
                  </div>
                </div>
              ))}
              {feeRecords.length === 0 && <p style={{ color: '#999', textAlign: 'center' }}>No payments recorded</p>}
            </div>

            <Modal isOpen={!!showReceipt} onClose={() => setShowReceipt(null)} title="Receipt">
              {showReceipt && (
                <div className="receipt">
                  <div className="receipt-header">
                    <h3>Bishnu Bhagawati English School</h3>
                    <p style={{ fontSize: 12, opacity: .7 }}>Birtamod-10, Biratpokhari, Jhapa, Nepal</p>
                    <p style={{ fontSize: 14, fontWeight: 700, marginTop: 8 }}>PAYMENT RECEIPT</p>
                  </div>
                  <div className="receipt-row"><span>Receipt:</span><span>{showReceipt.receipt_number}</span></div>
                  <div className="receipt-row"><span>Date:</span><span>{formatDate(showReceipt.payment_date)}</span></div>
                  <div className="receipt-row"><span>Student:</span><span>{(selectedChild?.profiles as any)?.full_name}</span></div>
                  <div className="receipt-row"><span>Class:</span><span>{selectedChild?.class}</span></div>
                  <div className="receipt-row"><span>Month:</span><span>{showReceipt.month}</span></div>
                  <div className="receipt-row" style={{ fontWeight: 700 }}><span>Amount:</span><span>Rs. {showReceipt.amount_paid?.toLocaleString()}</span></div>
                  <button className="btn btn-primary no-print" style={{ width: '100%', marginTop: 16 }} onClick={() => window.print()}>Print</button>
                </div>
              )}
            </Modal>
          </>
        )}

        {/* HOMEWORK */}
        {activeTab === 'homework' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 16 }}>Homework</h1>
            {homework.map(h => (
              <div key={h.id} className="card" style={{ marginBottom: 8, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h4 style={{ fontSize: 14, color: 'var(--color-navy)' }}>{h.title}</h4>
                    <p style={{ fontSize: 12, color: '#666' }}>{h.subject} · Due: {formatDate(h.due_date)}</p>
                    {h.submission?.remarks && <p style={{ fontSize: 12, color: '#888', fontStyle: 'italic', marginTop: 4 }}>Teacher: {h.submission.remarks}</p>}
                  </div>
                  <span className={`badge badge-${h.submission?.status === 'submitted' ? 'success' : h.submission?.status === 'incomplete' ? 'danger' : 'warning'}`}>{h.submission?.status || 'pending'}</span>
                </div>
              </div>
            ))}
          </>
        )}

        {/* REPORTS */}
        {activeTab === 'reports' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 16 }}>Reports & Behavior</h1>
            {reports.length > 3 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <h4 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>Performance Trend</h4>
                <Line data={reportChartData} options={{ responsive: true, plugins: { legend: { display: false } }, animation: { duration: 1000 } }} />
              </div>
            )}
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, color: 'var(--color-navy)', marginBottom: 8 }}>Report Cards</h3>
            {reports.map(r => (
              <div key={r.id} className="card" style={{ marginBottom: 8, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div><h4 style={{ fontSize: 14, color: 'var(--color-navy)' }}>{r.subject}</h4><p style={{ fontSize: 12, color: '#666' }}>{r.period} · {formatDate(r.created_at)}</p></div>
                  <div style={{ textAlign: 'right' }}><div style={{ fontWeight: 700 }}>{r.marks_obtained}/{r.total_marks}</div><span className="badge badge-gold">{r.grade}</span></div>
                </div>
                {r.remarks && <p style={{ fontSize: 12, color: '#888', fontStyle: 'italic', marginTop: 8 }}>{r.remarks}</p>}
              </div>
            ))}

            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, color: 'var(--color-navy)', marginTop: 24, marginBottom: 8 }}>Behavior Logs</h3>
            {behaviorLogs.map(b => (
              <div key={b.id} className="card" style={{ marginBottom: 8, padding: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
                <span className={`badge badge-${b.type === 'positive' ? 'success' : b.type === 'negative' ? 'danger' : 'warning'}`}>{b.type}</span>
                <div style={{ flex: 1 }}><p style={{ fontSize: 14 }}>{b.description}</p><span style={{ fontSize: 12, color: '#999' }}>{formatDate(b.log_date)}</span></div>
              </div>
            ))}
            {behaviorLogs.length === 0 && <p style={{ color: '#999', textAlign: 'center' }}>No behavior logs</p>}
          </>
        )}

        {/* NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'var(--color-navy)', marginBottom: 16 }}>Notifications</h1>
            {notifications.map(n => (
              <div key={n.id} className="card" style={{ marginBottom: 8, borderLeft: `3px solid ${!n.is_read_by?.includes(profile?.id) ? 'var(--color-gold)' : '#eee'}`, cursor: 'pointer' }} onClick={() => markRead(n.id)}>
                <h4 style={{ fontSize: 15, color: 'var(--color-navy)' }}>{n.title}</h4>
                <p style={{ fontSize: 13, color: '#666', marginTop: 4 }}>{n.body}</p>
                <span style={{ fontSize: 11, color: '#999' }}>{timeAgo(n.created_at)}</span>
              </div>
            ))}
            {notifications.length === 0 && <p style={{ color: '#999', textAlign: 'center' }}>No notifications</p>}
          </>
        )}
      </div>

      <div className="mobile-nav" style={{ display: 'block' }}>
        <div className="mobile-nav-items">
          {tabs.map(t => (
            <button key={t.key} className={`mobile-nav-item ${activeTab === t.key ? 'active' : ''}`} onClick={() => setActiveTab(t.key)} style={{ position: 'relative' }}>
              <i className={t.icon}></i><span>{t.label}</span>
              {t.key === 'notifications' && unreadCount > 0 && <span className="notif-badge" style={{ position: 'absolute', top: 2, right: 2 }}>{unreadCount}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
