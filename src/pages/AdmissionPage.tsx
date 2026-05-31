import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '../lib/supabase';
import { showToast } from '../components/Toast';

export default function AdmissionPage() {
  const [form, setForm] = useState({ applicant_name: '', dob: '', gender: '', class_applying: '', parent_name: '', parent_phone: '', parent_email: '', address: '', previous_school: '' });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fees, setFees] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('fee_structure').select('*').order('class');
      if (data) setFees(data);
    })();
  }, []);

  const classes = ['Pre-KG', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from('admissions').insert([form]);
    if (error) {
      showToast('Submission failed. Please try again.', 'error');
    } else {
      setSubmitted(true);
    }
    setLoading(false);
  };

  const handleChange = (field: string, value: string) => setForm(p => ({ ...p, [field]: value }));

  return (
    <>
      <Navbar />
      <section style={{ height: 400, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(rgba(11,26,51,.85),rgba(11,26,51,.7)), url(/images/school-building.jpg) center/cover` }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(32px,5vw,52px)', fontWeight: 900 }}>Admission</h1>
          <p style={{ fontSize: 18, opacity: .8, marginTop: 8 }}>Join the BBES family</p>
        </div>
      </section>

      <div className="section">
        {/* Step Indicator */}
        <div className="step-indicator">
          {['Download Form', 'Submit Application', 'Document Verification', 'Admission Confirmed'].map((s, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
              <div className={`step ${i <= 1 ? 'active' : ''}`}>
                <div className="step-number">{i + 1}</div>
                <span className="step-label" style={{ display: 'none' }}>{s}</span>
              </div>
              {i < 3 && <div className="step-line"></div>}
            </div>
          ))}
        </div>
        <div style={{ textAlign: 'center', marginBottom: 32, display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
          {['1. Download Form', '2. Submit Application', '3. Document Verification', '4. Admission Confirmed'].map((s, i) => (
            <span key={i} style={{ color: i <= 1 ? 'var(--color-navy)' : '#999', fontWeight: i <= 1 ? 600 : 400 }}>{s}</span>
          ))}
        </div>

        {/* Required Documents */}
        <div className="card" style={{ marginBottom: 32 }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 16 }}>
            <i className="fas fa-file-alt" style={{ color: 'var(--color-gold)', marginRight: 8 }}></i> Required Documents
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
            {['Birth Certificate', 'Previous School Character Certificate & Marksheet', 'Passport-sized Photos (4 copies)', 'Parent/Guardian ID Proof', 'Medical Certificate'].map((d, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 14px', borderRadius: 10, background: '#f8f9fc' }}>
                <i className="fas fa-check-circle" style={{ color: 'var(--color-success)' }}></i>
                <span style={{ fontSize: 14 }}>{d}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Fee Overview */}
        {fees.length > 0 && (
          <div className="card" style={{ marginBottom: 32 }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 16 }}>
              <i className="fas fa-money-bill-wave" style={{ color: 'var(--color-gold)', marginRight: 8 }}></i> Fee Overview
            </h3>
            <div className="data-table-container" style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead><tr><th>Class</th><th>Monthly Fee</th><th>Yearly Total</th></tr></thead>
                <tbody>
                  {fees.map((f: any, i: number) => (
                    <tr key={i}><td>{f.class}</td><td>Rs. {f.monthly_fee?.toLocaleString()}</td><td>Rs. {f.total_yearly?.toLocaleString()}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Application Form */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 24 }}>
            <i className="fas fa-edit" style={{ color: 'var(--color-gold)', marginRight: 8 }}></i> Online Application Form
          </h3>

          {submitted ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <svg className="checkmark-circle" viewBox="0 0 52 52">
                <circle className="checkmark-bg" cx="26" cy="26" r="25" fill="none" />
                <path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
              </svg>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-success)', marginTop: 20, fontSize: 22 }}>Application Submitted!</h3>
              <p style={{ color: '#666', marginTop: 8 }}>We will contact you shortly. Thank you for choosing BBES!</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Applicant Name *</label>
                  <input className="form-input" required value={form.applicant_name} onChange={e => handleChange('applicant_name', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input className="form-input" type="date" value={form.dob} onChange={e => handleChange('dob', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={form.gender} onChange={e => handleChange('gender', e.target.value)}>
                    <option value="">Select</option>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Class Applying For *</label>
                  <select className="form-select" required value={form.class_applying} onChange={e => handleChange('class_applying', e.target.value)}>
                    <option value="">Select Class</option>
                    {classes.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Parent/Guardian Name *</label>
                  <input className="form-input" required value={form.parent_name} onChange={e => handleChange('parent_name', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Phone *</label>
                  <input className="form-input" type="tel" required value={form.parent_phone} onChange={e => handleChange('parent_phone', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Email</label>
                  <input className="form-input" type="email" value={form.parent_email} onChange={e => handleChange('parent_email', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Home Address</label>
                  <input className="form-input" value={form.address} onChange={e => handleChange('address', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Previous School (if any)</label>
                  <input className="form-input" value={form.previous_school} onChange={e => handleChange('previous_school', e.target.value)} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: 16, width: '100%', maxWidth: 300 }}>
                {loading ? 'Submitting...' : 'Submit Application'} <i className="fas fa-paper-plane"></i>
              </button>
            </form>
          )}
        </div>
      </div>

      <Footer />
    </>
  );
}
