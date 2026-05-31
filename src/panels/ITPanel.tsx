import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { checkSessionAndRole, timeAgo, generatePassword, generateStudentId, generateEmployeeId, type UserProfile } from '../lib/auth';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { showToast } from '../components/Toast';

const sidebarItems = [
  { icon: 'fas fa-tachometer-alt', label: 'Dashboard', key: 'dashboard' },
  { icon: 'fas fa-users-cog', label: 'Manage Users', key: 'users' },
  { icon: 'fas fa-user-graduate', label: 'Admissions', key: 'admissions' },
  { icon: 'fas fa-bullhorn', label: 'Website Popups', key: 'popups' },
  { icon: 'fas fa-bell', label: 'Notifications', key: 'notifications' },
  { icon: 'fas fa-chart-bar', label: 'Finance Overview', key: 'finance' },
];

const CLASSES = ['Pre-KG', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
const SUBJECTS = ['English', 'Nepali', 'Mathematics', 'Science', 'Social Studies', 'Computer', 'Health', 'Opt. Math', 'Accounts'];

export default function ITPanel() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [stats, setStats] = useState({ users: 0, students: 0, teachers: 0, parents: 0, pendingAdmissions: 0, activePopups: 0 });
  const [recentUsers, setRecentUsers] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [userFilter, setUserFilter] = useState('all');
  const [searchQ, setSearchQ] = useState('');
  const [page, setPage] = useState(1);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [createStep, setCreateStep] = useState(1);
  const [newUser, setNewUser] = useState<any>({ full_name: '', role: 'student', email: '', phone: '', address: '', password: '', class: '', section: '', roll_number: '', dob: '', gender: '', blood_group: '', emergency_contact: '', parent_id: '', employee_id: '', subjects: [] as string[], classes_assigned: [] as string[], qualification: '', joined_date: '', salary: '' });
  const [editingFullUser, setEditingFullUser] = useState<any>(null);
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [admFilter, setAdmFilter] = useState('all');
  const [popups, setPopups] = useState<any[]>([]);
  const [showPopupModal, setShowPopupModal] = useState(false);
  const [popupForm, setPopupForm] = useState({ title: '', body: '', image_url: '', is_active: true });
  const [editPopupId, setEditPopupId] = useState<string | null>(null);
  const [notifForm, setNotifForm] = useState({ title: '', body: '', target_roles: [] as string[] });
  const [notifications, setNotifications] = useState<any[]>([]);
  const [feeTotal, setFeeTotal] = useState(0);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [showAdmDetail, setShowAdmDetail] = useState<any>(null);
  const [editUser, setEditUser] = useState<any>(null);
  const [showCredentials, setShowCredentials] = useState<any>(null);
  const [parents, setParents] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const result = await checkSessionAndRole('it');
      if (!result) { navigate('/login'); return; }
      setProfile(result.profile);
      setLoading(false);
    })();
  }, [navigate]);

  const loadDashboard = useCallback(async () => {
    const [u, s, t, p, adm, pop, ru] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('students').select('id', { count: 'exact', head: true }),
      supabase.from('teachers').select('id', { count: 'exact', head: true }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'parent'),
      supabase.from('admissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('website_popups').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(10),
    ]);
    setStats({ users: u.count || 0, students: s.count || 0, teachers: t.count || 0, parents: p.count || 0, pendingAdmissions: adm.count || 0, activePopups: pop.count || 0 });
    setRecentUsers(ru.data || []);
  }, []);

  const loadUsers = useCallback(async () => {
    let q = supabase.from('profiles').select('*, students(*), teachers(*)').order('created_at', { ascending: false });
    if (userFilter !== 'all') q = q.eq('role', userFilter);
    const { data } = await q;
    setUsers(data || []);
  }, [userFilter]);

  const loadAdmissions = useCallback(async () => {
    let q = supabase.from('admissions').select('*').order('submitted_at', { ascending: false });
    if (admFilter !== 'all') q = q.eq('status', admFilter);
    const { data } = await q;
    setAdmissions(data || []);
  }, [admFilter]);

  const loadPopups = useCallback(async () => {
    const { data } = await supabase.from('website_popups').select('*').order('created_at', { ascending: false });
    setPopups(data || []);
  }, []);

  const loadNotifications = useCallback(async () => {
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
    setNotifications(data || []);
  }, []);

  const loadFinance = useCallback(async () => {
    const { data: fees } = await supabase.from('fee_records').select('amount_paid');
    const { data: expenses } = await supabase.from('expenses').select('amount');
    const { data: recent } = await supabase.from('fee_records').select('*').order('payment_date', { ascending: false }).limit(10);
    setFeeTotal(fees?.reduce((s: number, f: any) => s + (f.amount_paid || 0), 0) || 0);
    setExpenseTotal(expenses?.reduce((s: number, e: any) => s + (e.amount || 0), 0) || 0);
    setRecentPayments(recent || []);
  }, []);

  const loadParents = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role', 'parent');
    setParents(data || []);
  }, []);

  useEffect(() => {
    if (!loading) {
      if (activeView === 'dashboard') loadDashboard();
      if (activeView === 'users') { loadUsers(); loadParents(); }
      if (activeView === 'admissions') loadAdmissions();
      if (activeView === 'popups') loadPopups();
      if (activeView === 'notifications') loadNotifications();
      if (activeView === 'finance') loadFinance();
    }
  }, [activeView, loading, userFilter, admFilter, loadDashboard, loadUsers, loadAdmissions, loadPopups, loadNotifications, loadFinance, loadParents]);

  // Realtime subscription for admissions
  useEffect(() => {
    const channel = supabase.channel('it-admissions').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admissions' }, () => {
      showToast('New admission application received!', 'info');
      if (activeView === 'dashboard') loadDashboard();
      if (activeView === 'admissions') loadAdmissions();
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [activeView, loadDashboard, loadAdmissions]);

  const handleCreateUser = async () => {
    setSaving(true);
    try {
      const tempPassword = newUser.password || generatePassword();
      // Create auth user via Supabase (we'll use the admin approach - sign up)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: newUser.email,
        password: tempPassword,
      });
      if (authError) throw authError;
      if (!authData.user) throw new Error('Failed to create user');

      // Insert profile
      const { error: profileError } = await supabase.from('profiles').insert({
        id: authData.user.id,
        full_name: newUser.full_name,
        role: newUser.role,
        email: newUser.email,
        phone: newUser.phone,
        address: newUser.address,
        is_active: true,
      });
      if (profileError) throw profileError;

      // Role-specific inserts
      if (newUser.role === 'student') {
        const { data: lastStudent } = await supabase.from('students').select('student_id').order('student_id', { ascending: false }).limit(1);
        const sid = generateStudentId(lastStudent?.[0]?.student_id);
        await supabase.from('students').insert({
          profile_id: authData.user.id,
          student_id: sid,
          class: newUser.class,
          section: newUser.section || 'A',
          roll_number: parseInt(newUser.roll_number) || null,
          date_of_birth: newUser.dob || null,
          gender: newUser.gender || null,
          parent_profile_id: newUser.parent_id || null,
          admission_date: new Date().toISOString().split('T')[0],
          blood_group: newUser.blood_group || null,
          emergency_contact: newUser.emergency_contact || null,
        });
      } else if (newUser.role === 'teacher') {
        const { data: lastTeacher } = await supabase.from('teachers').select('employee_id').order('employee_id', { ascending: false }).limit(1);
        const eid = generateEmployeeId(lastTeacher?.[0]?.employee_id);
        await supabase.from('teachers').insert({
          profile_id: authData.user.id,
          employee_id: newUser.employee_id || eid,
          subjects: newUser.subjects,
          classes_assigned: newUser.classes_assigned,
          qualification: newUser.qualification || null,
          joined_date: newUser.joined_date || new Date().toISOString().split('T')[0],
          salary: parseFloat(newUser.salary) || null,
        });
      }

      setShowCredentials({ email: newUser.email, password: tempPassword, name: newUser.full_name, role: newUser.role });
      setShowCreateUser(false);
      setCreateStep(1);
      setNewUser({ full_name: '', role: 'student', email: '', phone: '', address: '', password: '', class: '', section: '', roll_number: '', dob: '', gender: '', blood_group: '', emergency_contact: '', parent_id: '', employee_id: '', subjects: [], classes_assigned: [], qualification: '', joined_date: '', salary: '' });
      loadUsers();
      showToast('User created successfully!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to create user', 'error');
    }
    setSaving(false);
  };

  const toggleUserActive = async (userId: string, currentActive: boolean) => {
    await supabase.from('profiles').update({ is_active: !currentActive }).eq('id', userId);
    showToast(`User ${currentActive ? 'deactivated' : 'activated'}`, 'success');
    loadUsers();
  };

  const deleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    await supabase.from('students').delete().eq('profile_id', userId);
    await supabase.from('teachers').delete().eq('profile_id', userId);
    await supabase.from('profiles').delete().eq('id', userId);
    showToast('User deleted', 'success');
    loadUsers();
  };

  const handleAdmissionUpdate = async (id: string, status: string, remarks: string) => {
    await supabase.from('admissions').update({ status, remarks }).eq('id', id);
    showToast('Admission updated', 'success');
    setShowAdmDetail(null);
    loadAdmissions();
  };

  const handlePopupSave = async () => {
    setSaving(true);
    if (popupForm.is_active) {
      await supabase.from('website_popups').update({ is_active: false }).eq('is_active', true);
    }
    if (editPopupId) {
      await supabase.from('website_popups').update(popupForm).eq('id', editPopupId);
    } else {
      await supabase.from('website_popups').insert({ ...popupForm, created_by: profile?.id });
    }
    setShowPopupModal(false);
    setEditPopupId(null);
    setPopupForm({ title: '', body: '', image_url: '', is_active: true });
    loadPopups();
    showToast('Popup saved', 'success');
    setSaving(false);
  };

  const togglePopup = async (id: string, active: boolean) => {
    if (!active) {
      await supabase.from('website_popups').update({ is_active: false }).eq('is_active', true);
    }
    await supabase.from('website_popups').update({ is_active: !active }).eq('id', id);
    loadPopups();
  };

  const deletePopup = async (id: string) => {
    if (!confirm('Delete this popup?')) return;
    await supabase.from('website_popups').delete().eq('id', id);
    loadPopups();
    showToast('Popup deleted', 'success');
  };

  const sendNotification = async () => {
    if (!notifForm.title || !notifForm.body || notifForm.target_roles.length === 0) { showToast('Fill all fields', 'warning'); return; }
    await supabase.from('notifications').insert({ ...notifForm, sent_by: profile?.id });
    setNotifForm({ title: '', body: '', target_roles: [] });
    loadNotifications();
    showToast('Notification sent!', 'success');
  };

  const filteredUsers = users.filter(u => u.full_name?.toLowerCase().includes(searchQ.toLowerCase()) || u.email?.toLowerCase().includes(searchQ.toLowerCase()));
  const paginatedUsers = filteredUsers.slice((page - 1) * 20, page * 20);
  const totalPages = Math.ceil(filteredUsers.length / 20);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="spinner"></div></div>;

  return (
    <div className="panel-layout">
      <Sidebar items={sidebarItems} activeKey={activeView} onSelect={setActiveView} userName={profile?.full_name || ''} userRole="it" />
      <main className="panel-main" style={{ paddingTop: 16 }}>
        {/* DASHBOARD */}
        {activeView === 'dashboard' && (
          <>
            <div className="page-header">
              <h1 className="page-title">IT Dashboard</h1>
              <p className="page-subtitle">System overview and control center</p>
            </div>
            <div className="stats-grid">
              {[
                { icon: 'fas fa-users', bg: '#dbeafe', color: '#2563eb', label: 'Total Users', value: stats.users },
                { icon: 'fas fa-user-graduate', bg: '#dcfce7', color: '#16a34a', label: 'Students', value: stats.students },
                { icon: 'fas fa-chalkboard-teacher', bg: '#fef3c7', color: '#d97706', label: 'Teachers', value: stats.teachers },
                { icon: 'fas fa-user-friends', bg: '#fce7f3', color: '#db2777', label: 'Parents', value: stats.parents },
                { icon: 'fas fa-clock', bg: '#fee2e2', color: '#dc2626', label: 'Pending Admissions', value: stats.pendingAdmissions },
                { icon: 'fas fa-bullhorn', bg: '#e0e7ff', color: '#4f46e5', label: 'Active Popups', value: stats.activePopups },
              ].map((s, i) => (
                <div key={i} className="stat-card">
                  <div className="stat-icon" style={{ background: s.bg, color: s.color }}><i className={s.icon}></i></div>
                  <div className="stat-value">{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 16 }}>Recent Activity</h3>
              {recentUsers.map((u, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--color-navy)', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 }}>{u.full_name?.charAt(0)}</div>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{u.full_name}</span>
                    <span className="badge badge-navy" style={{ marginLeft: 8 }}>{u.role}</span>
                  </div>
                  <span style={{ fontSize: 12, color: '#999' }}>{timeAgo(u.created_at)}</span>
                </div>
              ))}
              {recentUsers.length === 0 && <p style={{ color: '#999', textAlign: 'center', padding: 24 }}>No recent activity</p>}
            </div>
          </>
        )}

        {/* MANAGE USERS */}
        {activeView === 'users' && (
          <>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div><h1 className="page-title">Manage Users</h1><p className="page-subtitle">Create, edit, and manage all user accounts</p></div>
              <button className="btn btn-primary" onClick={() => { setShowCreateUser(true); setCreateStep(1); }}><i className="fas fa-plus"></i> Create New User</button>
            </div>
            <div className="tabs">
              {['all', 'principal', 'teacher', 'accountant', 'student', 'parent'].map(t => (
                <button key={t} className={`tab-btn ${userFilter === t ? 'active' : ''}`} onClick={() => { setUserFilter(t); setPage(1); }}>{t === 'all' ? 'All' : t.charAt(0).toUpperCase() + t.slice(1)}</button>
              ))}
            </div>
            <div className="search-bar" style={{ marginBottom: 16 }}>
              <i className="fas fa-search"></i>
              <input className="form-input" placeholder="Search by name or email..." value={searchQ} onChange={e => setSearchQ(e.target.value)} style={{ paddingLeft: 40 }} />
            </div>
            <div className="card" style={{ overflow: 'hidden' }}>
              <div className="data-table-container responsive-cards" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {paginatedUsers.map(u => (
                      <tr key={u.id}>
                        <td data-label="Name" style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--color-navy)', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>{u.full_name?.charAt(0)}</div>
                          {u.full_name}
                        </td>
                        <td data-label="Role"><span className="badge badge-navy">{u.role}</span></td>
                        <td data-label="Email" style={{ fontSize: 13 }}>{u.email}</td>
                        <td data-label="Phone" style={{ fontSize: 13 }}>{u.phone || '—'}</td>
                        <td data-label="Status"><span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                        <td data-label="Actions">
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn btn-sm btn-outline" onClick={() => setEditingFullUser(u)} title="Deep Edit"><i className="fas fa-user-edit"></i></button>
                            <button className="btn btn-sm" style={{ background: u.is_active ? '#fee2e2' : '#dcfce7', color: u.is_active ? '#dc2626' : '#16a34a' }} onClick={() => toggleUserActive(u.id, u.is_active)} title={u.is_active ? 'Deactivate' : 'Activate'}>
                              <i className={`fas fa-${u.is_active ? 'ban' : 'check'}`}></i>
                            </button>
                            <button className="btn btn-sm btn-danger" onClick={() => deleteUser(u.id)} title="Delete"><i className="fas fa-trash"></i></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="pagination">
                  {Array.from({ length: totalPages }, (_, i) => (
                    <button key={i} className={page === i + 1 ? 'active' : ''} onClick={() => setPage(i + 1)}>{i + 1}</button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* CREATE USER MODAL */}
        <Modal isOpen={showCreateUser} onClose={() => setShowCreateUser(false)} title={`Create New User — Step ${createStep}`} wide>
          {createStep === 1 && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                <div className="form-group"><label className="form-label">Full Name *</label><input className="form-input" value={newUser.full_name} onChange={e => setNewUser((p: any) => ({ ...p, full_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Role *</label>
                  <select className="form-select" value={newUser.role} onChange={e => setNewUser((p: any) => ({ ...p, role: e.target.value }))}>
                    {['student', 'teacher', 'parent', 'accountant', 'principal'].map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Email *</label><input className="form-input" type="email" value={newUser.email} onChange={e => setNewUser((p: any) => ({ ...p, email: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={newUser.phone} onChange={e => setNewUser((p: any) => ({ ...p, phone: e.target.value }))} /></div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}><label className="form-label">Address</label><input className="form-input" value={newUser.address} onChange={e => setNewUser((p: any) => ({ ...p, address: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Temporary Password</label><input className="form-input" value={newUser.password} onChange={e => setNewUser((p: any) => ({ ...p, password: e.target.value }))} placeholder="Leave blank to auto-generate" /></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 24 }}>
                <button className="btn btn-outline" onClick={() => setShowCreateUser(false)}>Cancel</button>
                {(newUser.role === 'student' || newUser.role === 'teacher') ? (
                  <button className="btn btn-primary" onClick={() => setCreateStep(2)} disabled={!newUser.full_name || !newUser.email}>Next <i className="fas fa-arrow-right"></i></button>
                ) : (
                  <button className="btn btn-primary" onClick={handleCreateUser} disabled={saving || !newUser.full_name || !newUser.email}>{saving ? 'Creating...' : 'Create User'}</button>
                )}
              </div>
            </div>
          )}
          {createStep === 2 && newUser.role === 'student' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                <div className="form-group"><label className="form-label">Class *</label><select className="form-select" value={newUser.class} onChange={e => setNewUser((p: any) => ({ ...p, class: e.target.value }))}><option value="">Select</option>{CLASSES.map(c => <option key={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Section</label><input className="form-input" value={newUser.section} onChange={e => setNewUser((p: any) => ({ ...p, section: e.target.value }))} placeholder="A" /></div>
                <div className="form-group"><label className="form-label">Roll Number</label><input className="form-input" type="number" value={newUser.roll_number} onChange={e => setNewUser((p: any) => ({ ...p, roll_number: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Date of Birth</label><input className="form-input" type="date" value={newUser.dob} onChange={e => setNewUser((p: any) => ({ ...p, dob: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Gender</label><select className="form-select" value={newUser.gender} onChange={e => setNewUser((p: any) => ({ ...p, gender: e.target.value }))}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></div>
                <div className="form-group"><label className="form-label">Blood Group</label><input className="form-input" value={newUser.blood_group} onChange={e => setNewUser((p: any) => ({ ...p, blood_group: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Emergency Contact</label><input className="form-input" value={newUser.emergency_contact} onChange={e => setNewUser((p: any) => ({ ...p, emergency_contact: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Parent</label>
                  <select className="form-select" value={newUser.parent_id} onChange={e => setNewUser((p: any) => ({ ...p, parent_id: e.target.value }))}>
                    <option value="">Select Parent</option>
                    {parents.map(p => <option key={p.id} value={p.id}>{p.full_name} ({p.email})</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
                <button className="btn btn-outline" onClick={() => setCreateStep(1)}><i className="fas fa-arrow-left"></i> Back</button>
                <button className="btn btn-primary" onClick={handleCreateUser} disabled={saving || !newUser.class}>{saving ? 'Creating...' : 'Create Student'}</button>
              </div>
            </div>
          )}
          {createStep === 2 && newUser.role === 'teacher' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                <div className="form-group"><label className="form-label">Employee ID</label><input className="form-input" value={newUser.employee_id} onChange={e => setNewUser((p: any) => ({ ...p, employee_id: e.target.value }))} placeholder="Auto-generated if empty" /></div>
                <div className="form-group"><label className="form-label">Qualification</label><input className="form-input" value={newUser.qualification} onChange={e => setNewUser((p: any) => ({ ...p, qualification: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Join Date</label><input className="form-input" type="date" value={newUser.joined_date} onChange={e => setNewUser((p: any) => ({ ...p, joined_date: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Salary</label><input className="form-input" type="number" value={newUser.salary} onChange={e => setNewUser((p: any) => ({ ...p, salary: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Subjects</label>
                  <div className="tag-container">{newUser.subjects.map((s: string) => <span key={s} className="tag">{s} <button className="tag-remove" onClick={() => setNewUser((p: any) => ({ ...p, subjects: p.subjects.filter((x: string) => x !== s) }))}>×</button></span>)}</div>
                  <select className="form-select" style={{ marginTop: 8 }} onChange={e => { if (e.target.value && !newUser.subjects.includes(e.target.value)) setNewUser((p: any) => ({ ...p, subjects: [...p.subjects, e.target.value] })); e.target.value = ''; }}>
                    <option value="">Add subject...</option>{SUBJECTS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Classes Assigned</label>
                  <div className="tag-container">{newUser.classes_assigned.map((c: string) => <span key={c} className="tag">{c} <button className="tag-remove" onClick={() => setNewUser((p: any) => ({ ...p, classes_assigned: p.classes_assigned.filter((x: string) => x !== c) }))}>×</button></span>)}</div>
                  <select className="form-select" style={{ marginTop: 8 }} onChange={e => { if (e.target.value && !newUser.classes_assigned.includes(e.target.value)) setNewUser((p: any) => ({ ...p, classes_assigned: [...p.classes_assigned, e.target.value] })); e.target.value = ''; }}>
                    <option value="">Add class...</option>{CLASSES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
                <button className="btn btn-outline" onClick={() => setCreateStep(1)}><i className="fas fa-arrow-left"></i> Back</button>
                <button className="btn btn-primary" onClick={handleCreateUser} disabled={saving}>{saving ? 'Creating...' : 'Create Teacher'}</button>
              </div>
            </div>
          )}
        </Modal>

        {/* Credentials Modal */}
        <Modal isOpen={!!showCredentials} onClose={() => setShowCredentials(null)} title="User Created Successfully">
          {showCredentials && (
            <div style={{ textAlign: 'center' }}>
              <svg className="checkmark-circle" viewBox="0 0 52 52"><circle className="checkmark-bg" cx="26" cy="26" r="25" fill="none" /><path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" /></svg>
              <h3 style={{ marginTop: 20, color: 'var(--color-navy)' }}>{showCredentials.name}</h3>
              <span className="badge badge-navy" style={{ marginTop: 4 }}>{showCredentials.role}</span>
              <div className="card" style={{ marginTop: 24, textAlign: 'left', background: '#f8f9fc' }}>
                <div style={{ marginBottom: 12 }}><strong>Email:</strong> {showCredentials.email}</div>
                <div><strong>Password:</strong> <code style={{ background: '#e5e7eb', padding: '2px 8px', borderRadius: 4 }}>{showCredentials.password}</code></div>
              </div>
              <p style={{ fontSize: 13, color: '#999', marginTop: 12 }}>Copy these credentials. The password will not be shown again.</p>
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => { navigator.clipboard.writeText(`Email: ${showCredentials.email}\nPassword: ${showCredentials.password}`); showToast('Copied!', 'success'); }}>
                <i className="fas fa-copy"></i> Copy Credentials
              </button>
            </div>
          )}
        </Modal>

        {/* DEEP EDIT USER MODAL */}
        <Modal isOpen={!!editingFullUser} onClose={() => setEditingFullUser(null)} title="God Mode: Edit Everything" wide>
          {editingFullUser && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
              <div className="card">
                <h4 style={{ marginBottom: 12, borderBottom: '1px solid #eee' }}>Basic Profile</h4>
                <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={editingFullUser.full_name || ''} onChange={e => setEditingFullUser({ ...editingFullUser, full_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email (Display Only)</label><input className="form-input" value={editingFullUser.email || ''} readOnly style={{ background: '#f5f5f5' }} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editingFullUser.phone || ''} onChange={e => setEditingFullUser({ ...editingFullUser, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={editingFullUser.address || ''} onChange={e => setEditingFullUser({ ...editingFullUser, address: e.target.value })} /></div>
              </div>

              {editingFullUser.role === 'teacher' && editingFullUser.teachers?.[0] && (
                <div className="card">
                  <h4 style={{ marginBottom: 12, borderBottom: '1px solid #eee' }}>Teacher Settings</h4>
                  <div className="form-group"><label className="form-label">Employee ID</label><input className="form-input" value={editingFullUser.teachers[0].employee_id || ''} onChange={e => {
                    const t = [...editingFullUser.teachers]; t[0].employee_id = e.target.value;
                    setEditingFullUser({ ...editingFullUser, teachers: t });
                  }} /></div>
                  <div className="form-group"><label className="form-label">Qualification</label><input className="form-input" value={editingFullUser.teachers[0].qualification || ''} onChange={e => {
                    const t = [...editingFullUser.teachers]; t[0].qualification = e.target.value;
                    setEditingFullUser({ ...editingFullUser, teachers: t });
                  }} /></div>
                  <div className="form-group"><label className="form-label">Salary</label><input className="form-input" type="number" value={editingFullUser.teachers[0].salary || ''} onChange={e => {
                    const t = [...editingFullUser.teachers]; t[0].salary = e.target.value;
                    setEditingFullUser({ ...editingFullUser, teachers: t });
                  }} /></div>
                  <div className="form-group"><label className="form-label">Subjects</label>
                    <div className="tag-container" style={{ marginBottom: 8 }}>
                      {(editingFullUser.teachers[0].subjects || []).map((s: string) => <span key={s} className="tag">{s} <button className="tag-remove" onClick={() => {
                        const t = [...editingFullUser.teachers]; t[0].subjects = t[0].subjects.filter((x: string) => x !== s);
                        setEditingFullUser({ ...editingFullUser, teachers: t });
                      }}>×</button></span>)}
                    </div>
                    <select className="form-select" onChange={e => {
                      if (e.target.value && !editingFullUser.teachers[0].subjects?.includes(e.target.value)) {
                        const t = [...editingFullUser.teachers]; t[0].subjects = [...(t[0].subjects || []), e.target.value];
                        setEditingFullUser({ ...editingFullUser, teachers: t });
                      }
                      e.target.value = '';
                    }}><option value="">Add Subject...</option>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>
                  </div>
                  <div className="form-group"><label className="form-label">Classes</label>
                    <div className="tag-container" style={{ marginBottom: 8 }}>
                      {(editingFullUser.teachers[0].classes_assigned || []).map((c: string) => <span key={c} className="tag">{c} <button className="tag-remove" onClick={() => {
                        const t = [...editingFullUser.teachers]; t[0].classes_assigned = t[0].classes_assigned.filter((x: string) => x !== c);
                        setEditingFullUser({ ...editingFullUser, teachers: t });
                      }}>×</button></span>)}
                    </div>
                    <select className="form-select" onChange={e => {
                      if (e.target.value && !editingFullUser.teachers[0].classes_assigned?.includes(e.target.value)) {
                        const t = [...editingFullUser.teachers]; t[0].classes_assigned = [...(t[0].classes_assigned || []), e.target.value];
                        setEditingFullUser({ ...editingFullUser, teachers: t });
                      }
                      e.target.value = '';
                    }}><option value="">Add Class...</option>{CLASSES.map(c => <option key={c}>{c}</option>)}</select>
                  </div>
                </div>
              )}

              {editingFullUser.role === 'student' && editingFullUser.students?.[0] && (
                <div className="card">
                  <h4 style={{ marginBottom: 12, borderBottom: '1px solid #eee' }}>Student Settings</h4>
                  <div className="form-group"><label className="form-label">Class</label>
                    <select className="form-select" value={editingFullUser.students[0].class} onChange={e => {
                      const s = [...editingFullUser.students]; s[0].class = e.target.value;
                      setEditingFullUser({ ...editingFullUser, students: s });
                    }}>{CLASSES.map(c => <option key={c}>{c}</option>)}</select>
                  </div>
                  <div className="form-group"><label className="form-label">Roll Number</label><input className="form-input" type="number" value={editingFullUser.students[0].roll_number || ''} onChange={e => {
                    const s = [...editingFullUser.students]; s[0].roll_number = e.target.value;
                    setEditingFullUser({ ...editingFullUser, students: s });
                  }} /></div>
                  <div className="form-group"><label className="form-label">Fiscal Year</label><input className="form-input" value={editingFullUser.students[0].fiscal_year || '2081'} onChange={e => {
                    const s = [...editingFullUser.students]; s[0].fiscal_year = e.target.value;
                    setEditingFullUser({ ...editingFullUser, students: s });
                  }} /></div>
                </div>
              )}

              <div style={{ gridColumn: '1 / -1' }}>
                <button className="btn btn-primary" style={{ width: '100%' }} onClick={async () => {
                  setSaving(true);
                  // Update Profile
                  await supabase.from('profiles').update({
                    full_name: editingFullUser.full_name,
                    phone: editingFullUser.phone,
                    address: editingFullUser.address,
                  }).eq('id', editingFullUser.id);

                  // Update Role Specifics
                  if (editingFullUser.role === 'teacher' && editingFullUser.teachers?.[0]) {
                    const t = editingFullUser.teachers[0];
                    await supabase.from('teachers').update({
                      employee_id: t.employee_id,
                      subjects: t.subjects,
                      classes_assigned: t.classes_assigned,
                      qualification: t.qualification,
                      salary: parseFloat(t.salary) || null,
                    }).eq('profile_id', editingFullUser.id);
                  }
                  if (editingFullUser.role === 'student' && editingFullUser.students?.[0]) {
                    const s = editingFullUser.students[0];
                    await supabase.from('students').update({
                      class: s.class,
                      roll_number: parseInt(s.roll_number) || null,
                      fiscal_year: s.fiscal_year,
                    }).eq('profile_id', editingFullUser.id);
                  }

                  showToast('Everything updated successfully', 'success');
                  setSaving(false);
                  setEditingFullUser(null);
                  loadUsers();
                }} disabled={saving}>{saving ? 'Saving Everything...' : 'Commit All Changes'}</button>
              </div>
            </div>
          )}
        </Modal>

        {/* ADMISSIONS */}
        {activeView === 'admissions' && (
          <>
            <div className="page-header"><h1 className="page-title">Admissions Manager</h1></div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              {['all', 'pending', 'reviewed', 'accepted', 'rejected'].map(s => (
                <button key={s} className={`btn btn-sm ${admFilter === s ? 'btn-navy' : 'btn-outline'}`} onClick={() => setAdmFilter(s)}>{s.charAt(0).toUpperCase() + s.slice(1)}</button>
              ))}
            </div>
            <div className="card">
              <div className="data-table-container responsive-cards" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Applicant</th><th>Class</th><th>Parent</th><th>Phone</th><th>Status</th><th>Date</th><th>Action</th></tr></thead>
                  <tbody>
                    {admissions.map(a => (
                      <tr key={a.id}>
                        <td data-label="Applicant" style={{ fontWeight: 600 }}>{a.applicant_name}</td>
                        <td data-label="Class">{a.class_applying}</td>
                        <td data-label="Parent">{a.parent_name}</td>
                        <td data-label="Phone">{a.parent_phone}</td>
                        <td data-label="Status"><span className={`badge badge-${a.status === 'accepted' ? 'success' : a.status === 'rejected' ? 'danger' : a.status === 'reviewed' ? 'info' : 'warning'}`}>{a.status}</span></td>
                        <td data-label="Date" style={{ fontSize: 13 }}>{new Date(a.submitted_at).toLocaleDateString()}</td>
                        <td data-label="Action"><button className="btn btn-sm btn-outline" onClick={() => setShowAdmDetail(a)}>View</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Admission Detail Modal */}
        <Modal isOpen={!!showAdmDetail} onClose={() => setShowAdmDetail(null)} title="Admission Details">
          {showAdmDetail && (
            <div>
              {[['Name', showAdmDetail.applicant_name], ['DOB', showAdmDetail.dob], ['Gender', showAdmDetail.gender], ['Class', showAdmDetail.class_applying], ['Parent', showAdmDetail.parent_name], ['Phone', showAdmDetail.parent_phone], ['Email', showAdmDetail.parent_email], ['Address', showAdmDetail.address], ['Previous School', showAdmDetail.previous_school]].map(([l, v], i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <span style={{ fontWeight: 600, color: 'var(--color-navy)', fontSize: 14 }}>{l as string}</span>
                  <span style={{ fontSize: 14 }}>{(v as string) || '—'}</span>
                </div>
              ))}
              <div className="form-group" style={{ marginTop: 16 }}>
                <label className="form-label">Status</label>
                <select className="form-select" value={showAdmDetail.status} onChange={e => setShowAdmDetail({ ...showAdmDetail, status: e.target.value })}>
                  {['pending', 'reviewed', 'accepted', 'rejected'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <textarea className="form-input" rows={3} value={showAdmDetail.remarks || ''} onChange={e => setShowAdmDetail({ ...showAdmDetail, remarks: e.target.value })} />
              </div>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => handleAdmissionUpdate(showAdmDetail.id, showAdmDetail.status, showAdmDetail.remarks)}>
                Save Changes
              </button>
            </div>
          )}
        </Modal>

        {/* POPUPS */}
        {activeView === 'popups' && (
          <>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div><h1 className="page-title">Website Popups</h1></div>
              <button className="btn btn-primary" onClick={() => { setShowPopupModal(true); setEditPopupId(null); setPopupForm({ title: '', body: '', image_url: '', is_active: true }); }}><i className="fas fa-plus"></i> Create Popup</button>
            </div>
            <div style={{ display: 'grid', gap: 16 }}>
              {popups.map(p => (
                <div key={p.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <h4 style={{ color: 'var(--color-navy)' }}>{p.title}</h4>
                    <p style={{ fontSize: 13, color: '#666', marginTop: 4 }}>{p.body?.substring(0, 80)}...</p>
                    <span style={{ fontSize: 12, color: '#999' }}>{new Date(p.created_at).toLocaleDateString()}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className={`badge ${p.is_active ? 'badge-success' : 'badge-danger'}`}>{p.is_active ? 'Active' : 'Inactive'}</span>
                    <button className="btn btn-sm btn-outline" onClick={() => togglePopup(p.id, p.is_active)}>{p.is_active ? 'Deactivate' : 'Activate'}</button>
                    <button className="btn btn-sm btn-outline" onClick={() => { setEditPopupId(p.id); setPopupForm({ title: p.title, body: p.body, image_url: p.image_url || '', is_active: p.is_active }); setShowPopupModal(true); }}><i className="fas fa-edit"></i></button>
                    <button className="btn btn-sm btn-danger" onClick={() => deletePopup(p.id)}><i className="fas fa-trash"></i></button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <Modal isOpen={showPopupModal} onClose={() => setShowPopupModal(false)} title={editPopupId ? 'Edit Popup' : 'Create Popup'}>
          <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={popupForm.title} onChange={e => setPopupForm(p => ({ ...p, title: e.target.value }))} /></div>
          <div className="form-group"><label className="form-label">Body</label><textarea className="form-input" rows={4} value={popupForm.body} onChange={e => setPopupForm(p => ({ ...p, body: e.target.value }))} /></div>
          <div className="form-group"><label className="form-label">Image URL</label><input className="form-input" value={popupForm.image_url} onChange={e => setPopupForm(p => ({ ...p, image_url: e.target.value }))} placeholder="https://..." /></div>
          <div className="form-group"><label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}><input type="checkbox" checked={popupForm.is_active} onChange={e => setPopupForm(p => ({ ...p, is_active: e.target.checked }))} /> Active</label></div>
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={handlePopupSave} disabled={saving}>{saving ? 'Saving...' : 'Save Popup'}</button>
        </Modal>

        {/* NOTIFICATIONS */}
        {activeView === 'notifications' && (
          <>
            <div className="page-header"><h1 className="page-title">Notifications</h1></div>
            <div className="card" style={{ marginBottom: 24 }}>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 16 }}>Send Notification</h3>
              <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={notifForm.title} onChange={e => setNotifForm(p => ({ ...p, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Body</label><textarea className="form-input" rows={3} value={notifForm.body} onChange={e => setNotifForm(p => ({ ...p, body: e.target.value }))} /></div>
              <div className="form-group">
                <label className="form-label">Target Roles</label>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  {['student', 'parent', 'teacher', 'principal', 'all'].map(r => (
                    <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 14 }}>
                      <input type="checkbox" checked={notifForm.target_roles.includes(r)} onChange={e => setNotifForm(p => ({ ...p, target_roles: e.target.checked ? [...p.target_roles, r] : p.target_roles.filter(x => x !== r) }))} />
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </label>
                  ))}
                </div>
              </div>
              <button className="btn btn-primary" onClick={sendNotification}><i className="fas fa-paper-plane"></i> Send</button>
            </div>
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 16 }}>Sent Notifications</h3>
              {notifications.map(n => (
                <div key={n.id} style={{ padding: '16px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontSize: 15, color: 'var(--color-navy)' }}>{n.title}</h4>
                      <p style={{ fontSize: 13, color: '#666', marginTop: 4 }}>{n.body}</p>
                      <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>{n.target_roles?.map((r: string) => <span key={r} className="badge badge-navy" style={{ fontSize: 10 }}>{r}</span>)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 11, color: '#999', marginBottom: 8 }}>{timeAgo(n.created_at)}</div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-sm btn-outline" onClick={() => {
                          setNotifForm({ title: n.title, body: n.body, target_roles: n.target_roles });
                          // Add a hidden state for editing
                          (notifForm as any).id = n.id;
                          showToast('Loaded for editing', 'info');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}><i className="fas fa-edit"></i></button>
                        <button className="btn btn-sm btn-danger" onClick={async () => {
                          if (confirm('Delete notification?')) {
                            await supabase.from('notifications').delete().eq('id', n.id);
                            loadNotifications();
                            showToast('Deleted', 'success');
                          }
                        }}><i className="fas fa-trash"></i></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* FINANCE */}
        {activeView === 'finance' && (
          <>
            <div className="page-header"><h1 className="page-title">Finance Overview</h1></div>
            <div className="stats-grid">
              <div className="stat-card"><div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}><i className="fas fa-arrow-down"></i></div><div className="stat-value">Rs. {feeTotal.toLocaleString()}</div><div className="stat-label">Total Fee Collected</div></div>
              <div className="stat-card"><div className="stat-icon" style={{ background: '#fee2e2', color: '#dc2626' }}><i className="fas fa-arrow-up"></i></div><div className="stat-value">Rs. {expenseTotal.toLocaleString()}</div><div className="stat-label">Total Expenses</div></div>
              <div className="stat-card"><div className="stat-icon" style={{ background: '#dbeafe', color: '#2563eb' }}><i className="fas fa-wallet"></i></div><div className="stat-value" style={{ color: feeTotal - expenseTotal >= 0 ? '#16a34a' : '#dc2626' }}>Rs. {(feeTotal - expenseTotal).toLocaleString()}</div><div className="stat-label">Net Balance</div></div>
            </div>
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 16 }}>Recent Payments</h3>
              <div className="data-table-container" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Receipt #</th><th>Amount</th><th>Date</th><th>Mode</th></tr></thead>
                  <tbody>
                    {recentPayments.map(p => (
                      <tr key={p.id}><td>{p.receipt_number}</td><td>Rs. {p.amount_paid?.toLocaleString()}</td><td>{new Date(p.payment_date).toLocaleDateString()}</td><td><span className="badge badge-info">{p.payment_mode}</span></td></tr>
                    ))}
                    {recentPayments.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#999' }}>No payments yet</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
