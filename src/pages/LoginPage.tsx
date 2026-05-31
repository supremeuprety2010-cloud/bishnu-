import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getSession, getUserProfile, getRolePath } from '../lib/auth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const session = await getSession();
      if (session) {
        const profile = await getUserProfile(session.user.id);
        if (profile && profile.is_active) {
          navigate(getRolePath(profile.role));
          return;
        }
      }
      setChecking(false);
    })();
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw authError;

      const profile = await getUserProfile(data.user.id);
      if (!profile) {
        setError('Profile not found. Contact IT administrator.');
        setLoading(false);
        return;
      }
      if (!profile.is_active) {
        setError('Account disabled. Contact IT.');
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }

      sessionStorage.setItem('role', profile.role);
      sessionStorage.setItem('full_name', profile.full_name);
      sessionStorage.setItem('user_id', profile.id);
      navigate(getRolePath(profile.role));
    } catch (err: any) {
      setError(err.message || 'Login failed. Check your credentials.');
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0B1A33' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #060f1f 0%, #0B1A33 50%, #132744 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    }}>
      <div style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 24,
        padding: '48px 40px',
        maxWidth: 420,
        width: '100%',
        backdropFilter: 'blur(20px)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <img
            src="/images/logo.png"
            alt="BBES Logo"
            style={{ width: 80, height: 80, borderRadius: '50%', marginBottom: 16, border: '3px solid rgba(212,175,55,0.3)' }}
          />
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, color: 'white', fontWeight: 800, marginBottom: 4 }}>
            Login
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>
            Bishnu Bhagawati English School
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" style={{ color: 'rgba(255,255,255,0.7)' }}>Email</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              style={{ background: 'rgba(255,255,255,0.05)', border: '2px solid rgba(255,255,255,0.1)', color: 'white' }}
            />
          </div>
          <div className="form-group">
            <label className="form-label" style={{ color: 'rgba(255,255,255,0.7)' }}>Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              style={{ background: 'rgba(255,255,255,0.05)', border: '2px solid rgba(255,255,255,0.1)', color: 'white' }}
            />
          </div>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 12,
              padding: '12px 16px',
              marginBottom: 16,
              color: '#EF4444',
              fontSize: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <i className="fas fa-exclamation-circle"></i> {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', padding: '14px 24px', fontSize: 16, fontWeight: 700, marginBottom: 12 }}
          >
            {loading ? <><div className="spinner" style={{ width: 20, height: 20, borderWidth: 2, margin: 0 }}></div> Signing in...</> : 'Login'}
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate('/')}
            style={{ width: '100%', borderColor: 'rgba(255,255,255,0.2)', color: 'white' }}
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}
