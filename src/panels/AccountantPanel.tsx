import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { checkSessionAndRole, generateReceiptNumber, type UserProfile } from '../lib/auth';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { showToast } from '../components/Toast';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const sidebarItems = [
  { icon: 'fas fa-tachometer-alt', label: 'Dashboard', key: 'dashboard' },
  { icon: 'fas fa-money-bill-wave', label: 'Fee Structure', key: 'fee-structure' },
  { icon: 'fas fa-cash-register', label: 'Fee Collection', key: 'fee-collection' },
  { icon: 'fas fa-receipt', label: 'Expenses', key: 'expenses' },
  { icon: 'fas fa-chart-pie', label: 'Reports', key: 'finance-reports' },
  { icon: 'fas fa-balance-scale', label: 'Balance Sheet', key: 'balance' },
];

const CLASSES = ['Pre-KG', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
const MONTHS = ['Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'];

export default function AccountantPanel() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState('dashboard');
  
  // Fee Structure
  const [feeStructures, setFeeStructures] = useState<any[]>([]);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [feeForm, setFeeForm] = useState<any>({ academic_year: '2081', class: '', admission_fee: 0, monthly_fee: 0, exam_fee: 0, other_fee: 0 });
  const [editFeeId, setEditFeeId] = useState<string | null>(null);

  // Fee Collection
  const [students, setStudents] = useState<any[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [searchClass, setSearchClass] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [studentFees, setStudentFees] = useState<any[]>([]);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [payForm, setPayForm] = useState<any>({ month: '', amount_paid: 0, payment_date: new Date().toISOString().split('T')[0], payment_mode: 'cash', remarks: '' });
  const [studentOverride, setStudentOverride] = useState<any>({});

  // Expenses
  const [expenses, setExpenses] = useState<any[]>([]);
  const [expForm, setExpForm] = useState<any>({ title: '', category: 'salary', amount: 0, expense_date: new Date().toISOString().split('T')[0], payment_mode: 'cash' });

  // Reporting
  const [viewDateRange, setViewDateRange] = useState({ start: new Date().toISOString().split('T')[0], end: new Date().toISOString().split('T')[0] });
  const [dailyReport, setDailyReport] = useState<any>({ collection: 0, expenses: 0, details: [] });

  const [totalCollected, setTotalCollected] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [monthlyCollection, setMonthlyCollection] = useState(0);
  const [monthlyExpenses, setMonthlyExpenses] = useState(0);
  const [showReceipt, setShowReceipt] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const searchTimeout = useRef<any>(null);

  useEffect(() => {
    (async () => {
      const result = await checkSessionAndRole('accountant');
      if (!result) { navigate('/login'); return; }
      setProfile(result.profile);
      setLoading(false);
    })();
  }, [navigate]);

  const loadFeeStructures = useCallback(async () => {
    const { data } = await supabase.from('fee_structure').select('*').order('class');
    setFeeStructures(data || []);
  }, []);

  const loadStudents = useCallback(async () => {
    let q = supabase.from('students').select('*, profiles:profile_id(full_name, email, photo_url)').order('student_id');
    if (searchClass !== 'all') q = q.eq('class', searchClass);
    const { data } = await q;
    setStudents(data || []);
  }, [searchClass]);

  const loadExpenses = useCallback(async () => {
    const { data } = await supabase.from('expenses').select('*').order('expense_date', { ascending: false });
    setExpenses(data || []);
  }, []);

  const loadDashboardData = useCallback(async () => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const [fees, exps, mFees, mExps] = await Promise.all([
      supabase.from('fee_records').select('amount_paid'),
      supabase.from('expenses').select('amount'),
      supabase.from('fee_records').select('amount_paid').gte('payment_date', monthStart),
      supabase.from('expenses').select('amount').gte('expense_date', monthStart),
    ]);
    setTotalCollected(fees.data?.reduce((s, f) => s + (f.amount_paid || 0), 0) || 0);
    setTotalExpenses(exps.data?.reduce((s, e) => s + (e.amount || 0), 0) || 0);
    setMonthlyCollection(mFees.data?.reduce((s, f) => s + (f.amount_paid || 0), 0) || 0);
    setMonthlyExpenses(mExps.data?.reduce((s, e) => s + (e.amount || 0), 0) || 0);
  }, []);

  const loadDetailedReport = useCallback(async () => {
    const { data: fees } = await supabase.from('fee_records').select('*, students(profiles(full_name))')
      .gte('payment_date', viewDateRange.start)
      .lte('payment_date', viewDateRange.end);
    const { data: exps } = await supabase.from('expenses').select('*')
      .gte('expense_date', viewDateRange.start)
      .lte('expense_date', viewDateRange.end);
    
    const collection = fees?.reduce((s, f) => s + f.amount_paid, 0) || 0;
    const expenseSum = exps?.reduce((s, e) => s + e.amount, 0) || 0;
    
    setDailyReport({
      collection,
      expenses: expenseSum,
      details: [
        ...(fees?.map(f => ({ type: 'Income', title: `Fee: ${f.students?.profiles?.full_name} (${f.month})`, amount: f.collection, mode: f.payment_mode, date: f.payment_date })) || []),
        ...(exps?.map(e => ({ type: 'Expense', title: e.title, amount: e.amount, mode: e.payment_mode, date: e.expense_date })) || [])
      ]
    });
  }, [viewDateRange]);

  useEffect(() => {
    if (!loading) {
      if (activeView === 'dashboard') loadDashboardData();
      if (activeView === 'fee-structure') loadFeeStructures();
      if (activeView === 'fee-collection') { loadStudents(); loadFeeStructures(); }
      if (activeView === 'expenses') loadExpenses();
      if (activeView === 'finance-reports') loadDetailedReport();
      if (activeView === 'balance') { loadDashboardData(); loadExpenses(); }
    }
  }, [activeView, loading, loadFeeStructures, loadStudents, loadExpenses, loadDashboardData, loadDetailedReport]);

  const loadStudentFees = async (studentId: string) => {
    const { data } = await supabase.from('fee_records').select('*').eq('student_id', studentId).order('payment_date', { ascending: false });
    setStudentFees(data || []);
  };

  const selectStudent = async (student: any) => {
    setSelectedStudent(student);
    setStudentOverride({
      custom_monthly_fee: student.custom_monthly_fee,
      custom_admission_fee: student.custom_admission_fee,
      bus_fee: student.bus_fee,
      event_fees: student.event_fees,
      other_additional_fees: student.other_additional_fees
    });
    await loadStudentFees(student.id);
  };

  const saveStudentOverride = async () => {
    setSaving(true);
    await supabase.from('students').update(studentOverride).eq('id', selectedStudent.id);
    showToast('Student fee configuration updated', 'success');
    setShowOverrideModal(false);
    loadStudents();
    setSaving(false);
  };

  const handleFeeStructureSave = async () => {
    setSaving(true);
    const totalYearly = (feeForm.monthly_fee * 12) + feeForm.admission_fee + feeForm.exam_fee + feeForm.other_fee;
    const payload = { ...feeForm, total_yearly: totalYearly, created_by: profile?.id };
    if (editFeeId) await supabase.from('fee_structure').update(payload).eq('id', editFeeId);
    else await supabase.from('fee_structure').insert(payload);
    setShowFeeModal(false); setEditFeeId(null);
    loadFeeStructures();
    showToast('Fee structure saved', 'success');
    setSaving(false);
  };

  const handlePayment = async () => {
    setSaving(true);
    try {
      const { data: lastReceipt } = await supabase.from('fee_records').select('receipt_number').order('receipt_number', { ascending: false }).limit(1);
      const receiptNumber = generateReceiptNumber(lastReceipt?.[0]?.receipt_number);
      const payload = {
        student_id: selectedStudent.id,
        academic_year: selectedStudent.fiscal_year || '2081',
        month: payForm.month,
        amount_paid: parseFloat(payForm.amount_paid),
        payment_date: payForm.payment_date,
        receipt_number: receiptNumber,
        payment_mode: payForm.payment_mode,
        remarks: payForm.remarks,
        created_by: profile?.id,
      };
      await supabase.from('fee_records').insert(payload);
      setShowPayModal(false);
      await loadStudentFees(selectedStudent.id);
      showToast(`Payment recorded. Receipt: ${receiptNumber}`, 'success');
    } catch (err: any) { showToast(err.message, 'error'); }
    setSaving(false);
  };

  const handleRollover = async () => {
    if (!confirm('This will promote ALL students to the next class and archive this year. Proceed?')) return;
    setSaving(true);
    // 1. Archive history for each student
    for (const s of students) {
      const classFS = feeStructures.find(f => f.class === s.class);
      const mFee = s.custom_monthly_fee || classFS?.monthly_fee || 0;
      const tDue = (mFee * 12) + (s.custom_admission_fee || classFS?.admission_fee || 0) + (s.bus_fee || 0) + (s.event_fees || 0);
      const tPaid = studentFees.filter(f => f.student_id === s.id).reduce((sum, f) => sum + f.amount_paid, 0);
      
      await supabase.from('fiscal_history').insert({
        student_id: s.id,
        fiscal_year: s.fiscal_year || '2081',
        total_due: tDue,
        total_paid: tPaid,
        bad_debt: Math.max(0, tDue - tPaid),
        class_at_time: s.class
      });

      // 2. Promote student
      const nextClassIdx = CLASSES.indexOf(s.class) + 1;
      const nextClass = nextClassIdx < CLASSES.length ? CLASSES[nextClassIdx] : s.class;
      await supabase.from('students').update({
        class: nextClass,
        fiscal_year: (parseInt(s.fiscal_year || '2081') + 1).toString(),
        is_fully_paid: false
      }).eq('id', s.id);
    }
    showToast('Fiscal Year Rollover Complete!', 'success');
    loadStudents();
    setSaving(false);
  };

  const filteredStudents = students.filter(s => {
    const name = (s.profiles as any)?.full_name || '';
    return name.toLowerCase().includes(searchQ.toLowerCase()) || s.student_id?.toLowerCase().includes(searchQ.toLowerCase());
  });

  const classFS = selectedStudent ? feeStructures.find(f => f.class === selectedStudent.class) : null;
  const currentMonthly = selectedStudent?.custom_monthly_fee || classFS?.monthly_fee || 0;
  const currentAdmission = selectedStudent?.custom_admission_fee || classFS?.admission_fee || 0;
  const totalYearly = (currentMonthly * 12) + currentAdmission + (selectedStudent?.bus_fee || 0) + (selectedStudent?.event_fees || 0) + (selectedStudent?.other_additional_fees || 0);
  const totalPaid = studentFees.reduce((s, f) => s + (f.amount_paid || 0), 0);
  const outstanding = totalYearly - totalPaid;

  const expensesByCategory = expenses.reduce((acc: Record<string, number>, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {});

  if (loading) return <div className="spinner"></div>;

  return (
    <div className="panel-layout">
      <Sidebar items={sidebarItems} activeKey={activeView} onSelect={setActiveView} userName={profile?.full_name || ''} userRole="accountant" />
      <main className="panel-main">
        {/* Dashboard */}
        {activeView === 'dashboard' && (
          <>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><h1 className="page-title">Finance Dashboard</h1></div>
              <button className="btn btn-navy" onClick={handleRollover}><i className="fas fa-calendar-alt"></i> New Fiscal Year Rollover</button>
            </div>
            <div className="stats-grid">
              <div className="stat-card"><div className="stat-label">Monthly Collection</div><div className="stat-value">Rs. {monthlyCollection.toLocaleString()}</div></div>
              <div className="stat-card"><div className="stat-label">Monthly Expenses</div><div className="stat-value">Rs. {monthlyExpenses.toLocaleString()}</div></div>
              <div className="stat-card"><div className="stat-label">Yearly Net</div><div className="stat-value" style={{ color: '#16a34a' }}>Rs. {(totalCollected - totalExpenses).toLocaleString()}</div></div>
            </div>
          </>
        )}

        {/* Fee Collection */}
        {activeView === 'fee-collection' && (
          <>
            <div className="page-header"><h1 className="page-title">Fee Collection</h1></div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
              <div className="search-bar" style={{ flex: 1 }}>
                <i className="fas fa-search"></i>
                <input className="form-input" placeholder="Search student..." value={searchQ} onChange={e => setSearchQ(e.target.value)} style={{ paddingLeft: 40 }} />
              </div>
              <select className="form-select" style={{ width: 200 }} value={searchClass} onChange={e => setSearchClass(e.target.value)}>
                <option value="all">All Classes</option>
                {CLASSES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            
            {!selectedStudent ? (
              <div className="card"><div className="data-table-container responsive-cards">
                <table className="data-table">
                  <thead><tr><th>ID</th><th>Name</th><th>Class</th><th>Fees Status</th><th>Action</th></tr></thead>
                  <tbody>{filteredStudents.map(s => (
                    <tr key={s.id}>
                      <td>{s.student_id}</td><td>{(s.profiles as any)?.full_name}</td><td>{s.class}</td>
                      <td>{s.is_fully_paid ? <span className="badge badge-success">Fully Paid</span> : <span className="badge badge-warning">Dues Pending</span>}</td>
                      <td><button className="btn btn-sm btn-primary" onClick={() => selectStudent(s)}>Manage Fees</button></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div></div>
            ) : (
              <div>
                <button className="btn btn-sm btn-outline" onClick={() => setSelectedStudent(null)} style={{ marginBottom: 16 }}><i className="fas fa-arrow-left"></i> Back</button>
                <div className="card" style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ color: 'var(--color-navy)' }}>{(selectedStudent.profiles as any)?.full_name}</h3>
                    <p style={{ fontSize: 14, color: '#666' }}>{selectedStudent.class} · Year: {selectedStudent.fiscal_year || '2081'}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-outline" onClick={() => setShowOverrideModal(true)}><i className="fas fa-cog"></i> Configure Student Fees</button>
                    <button className="btn btn-primary" onClick={() => setShowPayModal(true)}><i className="fas fa-plus"></i> Record Receipt</button>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card" style={{ borderTop: '4px solid var(--color-gold)' }}><div className="stat-label">Yearly Total Due</div><div className="stat-value">Rs. {totalYearly.toLocaleString()}</div></div>
                  <div className="stat-card" style={{ borderTop: '4px solid #22C55E' }}><div className="stat-label">Paid to Date</div><div className="stat-value">Rs. {totalPaid.toLocaleString()}</div></div>
                  <div className="stat-card" style={{ borderTop: `4px solid ${outstanding <= 0 ? '#22C55E' : '#EF4444'}` }}>
                    <div className="stat-label">Outstanding / Advance</div>
                    <div className="stat-value" style={{ color: outstanding <= 0 ? '#16a34a' : '#dc2626' }}>
                      {outstanding <= 0 ? `Rs. ${Math.abs(outstanding).toLocaleString()} (Advance)` : `Rs. ${outstanding.toLocaleString()} (Due)`}
                    </div>
                  </div>
                </div>

                {outstanding <= 0 && <div className="badge badge-success" style={{ width: '100%', padding: 16, fontSize: 18, marginBottom: 16, justifyContent: 'center' }}>✅ ALL FEES PAID FOR THIS YEAR</div>}

                <div className="card">
                  <h4 style={{ marginBottom: 12 }}>Receipt History</h4>
                  <table className="data-table">
                    <thead><tr><th>Date</th><th>Month</th><th>Amount</th><th>Mode</th><th>Receipt</th></tr></thead>
                    <tbody>{studentFees.map(f => (
                      <tr key={f.id}>
                        <td>{new Date(f.payment_date).toLocaleDateString()}</td><td>{f.month}</td><td>Rs. {f.amount_paid}</td><td>{f.payment_mode}</td>
                        <td><button className="btn btn-sm" onClick={() => setShowReceipt(f)}><i className="fas fa-print"></i></button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>

                {/* Configure Modal */}
                <Modal isOpen={showOverrideModal} onClose={() => setShowOverrideModal(false)} title="Configure Student-Specific Fees">
                  <div className="form-group"><label className="form-label">Monthly Fee Override</label><input className="form-input" type="number" value={studentOverride.custom_monthly_fee || ''} onChange={e => setStudentOverride({...studentOverride, custom_monthly_fee: parseFloat(e.target.value)})} placeholder={classFS?.monthly_fee} /></div>
                  <div className="form-group"><label className="form-label">Admission Fee Override</label><input className="form-input" type="number" value={studentOverride.custom_admission_fee || ''} onChange={e => setStudentOverride({...studentOverride, custom_admission_fee: parseFloat(e.target.value)})} placeholder={classFS?.admission_fee} /></div>
                  <div className="form-group"><label className="form-label">Bus Fee (Monthly)</label><input className="form-input" type="number" value={studentOverride.bus_fee || ''} onChange={e => setStudentOverride({...studentOverride, bus_fee: parseFloat(e.target.value)})} /></div>
                  <div className="form-group"><label className="form-label">Event/Misc Fees (Yearly)</label><input className="form-input" type="number" value={studentOverride.event_fees || ''} onChange={e => setStudentOverride({...studentOverride, event_fees: parseFloat(e.target.value)})} /></div>
                  <button className="btn btn-primary" style={{ width: '100%' }} onClick={saveStudentOverride}>Update Configuration</button>
                </Modal>

                {/* Receipt Modal */}
                <Modal isOpen={showPayModal} onClose={() => setShowPayModal(false)} title="Record Receipt">
                   <div className="form-group"><label className="form-label">Installment / Month</label><select className="form-select" value={payForm.month} onChange={e => setPayForm({...payForm, month: e.target.value})}><option value="">Select Month</option>{MONTHS.map(m => <option key={m}>{m}</option>)}</select></div>
                   <div className="form-group"><label className="form-label">Amount Paid</label><input className="form-input" type="number" value={payForm.amount_paid} onChange={e => setPayForm({...payForm, amount_paid: e.target.value})} /></div>
                   <div className="form-group"><label className="form-label">Payment Mode</label><select className="form-select" value={payForm.payment_mode} onChange={e => setPayForm({...payForm, payment_mode: e.target.value})}><option value="cash">Cash</option><option value="online">Online</option></select></div>
                   <button className="btn btn-primary" style={{ width: '100%' }} onClick={handlePayment}>Save Receipt</button>
                </Modal>
              </div>
            )}
          </>
        )}

        {/* Expenses */}
        {activeView === 'expenses' && (
          <>
            <div className="page-header"><h1 className="page-title">Expenses</h1></div>
            <div className="card" style={{ marginBottom: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={expForm.title} onChange={e => setExpForm({...expForm, title: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Amount</label><input className="form-input" type="number" value={expForm.amount} onChange={e => setExpForm({...expForm, amount: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={expForm.category} onChange={e => setExpForm({...expForm, category: e.target.value})}>{['salary','maintenance','utilities','events','stationery','other'].map(c => <option key={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Mode</label><select className="form-select" value={expForm.payment_mode} onChange={e => setExpForm({...expForm, payment_mode: e.target.value})}><option value="cash">Cash</option><option value="online">Online</option></select></div>
                <div className="form-group"><label className="form-label">Date</label><input className="form-input" type="date" value={expForm.expense_date} onChange={e => setExpForm({...expForm, expense_date: e.target.value})} /></div>
              </div>
              <button className="btn btn-primary" onClick={async () => {
                await supabase.from('expenses').insert({...expForm, added_by: profile?.id});
                showToast('Expense recorded', 'success');
                loadExpenses();
              }}>Record Expense</button>
            </div>
            <div className="card">
              <table className="data-table">
                <thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Mode</th><th>Amount</th></tr></thead>
                <tbody>{expenses.slice(0, 15).map(e => <tr key={e.id}><td>{e.expense_date}</td><td>{e.title}</td><td>{e.category}</td><td>{e.payment_mode}</td><td>Rs. {e.amount}</td></tr>)}</tbody>
              </table>
            </div>
          </>
        )}

        {/* Financial Reports */}
        {activeView === 'finance-reports' && (
          <>
             <div className="page-header"><h1 className="page-title">Detailed Financial Reports</h1></div>
             <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 12, alignItems: 'flex-end' }}>
               <div className="form-group" style={{ marginBottom: 0 }}><label className="form-label">From Date</label><input className="form-input" type="date" value={viewDateRange.start} onChange={e => setViewDateRange({...viewDateRange, start: e.target.value})} /></div>
               <div className="form-group" style={{ marginBottom: 0 }}><label className="form-label">To Date</label><input className="form-input" type="date" value={viewDateRange.end} onChange={e => setViewDateRange({...viewDateRange, end: e.target.value})} /></div>
               <button className="btn btn-navy" onClick={loadDetailedReport}>Generate Report</button>
             </div>
             <div className="stats-grid">
               <div className="stat-card"><div className="stat-label">Period Collection</div><div className="stat-value" style={{ color: '#16a34a' }}>Rs. {dailyReport.collection.toLocaleString()}</div></div>
               <div className="stat-card"><div className="stat-label">Period Expenses</div><div className="stat-value" style={{ color: '#dc2626' }}>Rs. {dailyReport.expenses.toLocaleString()}</div></div>
               <div className="stat-card"><div className="stat-label">Period Net</div><div className="stat-value">Rs. {(dailyReport.collection - dailyReport.expenses).toLocaleString()}</div></div>
             </div>
             <div className="card">
               <table className="data-table">
                 <thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Mode</th><th>Amount</th></tr></thead>
                 <tbody>{dailyReport.details.map((d: any, i: number) => <tr key={i}><td>{d.date}</td><td><span className={`badge ${d.type === 'Income' ? 'badge-success' : 'badge-danger'}`}>{d.type}</span></td><td>{d.title}</td><td>{d.mode}</td><td>Rs. {d.amount}</td></tr>)}</tbody>
               </table>
             </div>
          </>
        )}

        {/* Balance Sheet */}
        {activeView === 'balance' && (
          <>
            <div className="page-header"><h1 className="page-title">Balance Sheet Breakdown</h1></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div className="card">
                <h4 style={{ color: '#16a34a', borderBottom: '2px solid #eee', paddingBottom: 10 }}>Incomes (Year to Date)</h4>
                <div style={{ padding: '10px 0' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}><span>Tuition Fees</span><strong>Rs. {totalCollected.toLocaleString()}</strong></div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}><span>Others</span><strong>Rs. 0</strong></div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20, paddingTop: 10, borderTop: '2px solid #eee' }}><span style={{ fontWeight: 800 }}>Total Income</span><strong style={{ fontSize: 18 }}>Rs. {totalCollected.toLocaleString()}</strong></div>
                </div>
              </div>
              <div className="card">
                <h4 style={{ color: '#dc2626', borderBottom: '2px solid #eee', paddingBottom: 10 }}>Expenses (Year to Date)</h4>
                <div style={{ padding: '10px 0' }}>
                   {Object.entries(expensesByCategory).map(([cat, amt]) => (
                     <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, textTransform: 'capitalize' }}><span>{cat}</span><strong>Rs. {amt.toLocaleString()}</strong></div>
                   ))}
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20, paddingTop: 10, borderTop: '2px solid #eee' }}><span style={{ fontWeight: 800 }}>Total Expenses</span><strong style={{ fontSize: 18 }}>Rs. {totalExpenses.toLocaleString()}</strong></div>
                </div>
              </div>
            </div>
            <div className="card" style={{ marginTop: 20, textAlign: 'center', background: 'var(--color-navy)', color: 'white' }}>
               <h3 style={{ color: 'var(--color-gold)' }}>Grand Net Position</h3>
               <div style={{ fontSize: 32, fontWeight: 900 }}>Rs. {(totalCollected - totalExpenses).toLocaleString()}</div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
