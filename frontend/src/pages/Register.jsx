import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', currency: 'USD' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await AuthAPI.register(form);
      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-brand">
          <span className="brand-mark">$</span>
          <span>Ledgerly</span>
        </div>
        <h1>Create your account</h1>
        <p className="auth-sub">Track spending, scan receipts, and get AI forecasts.</p>

        {error && <div className="error-banner">{error}</div>}

        <div className="form-field">
          <label>Name</label>
          <input required value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Jordan Lee" />
        </div>
        <div className="form-field">
          <label>Email</label>
          <input type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" />
        </div>
        <div className="form-field">
          <label>Password</label>
          <input type="password" required minLength={6} value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="At least 6 characters" />
        </div>
        <div className="form-field">
          <label>Currency</label>
          <select value={form.currency} onChange={(e) => update('currency', e.target.value)}>
            <option value="USD">USD ($)</option>
            <option value="INR">INR (₹)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </div>

        <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>

      <style>{`
        .auth-screen {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg);
          padding: 20px;
        }
        .auth-card {
          width: 100%;
          max-width: 400px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 32px;
        }
        .auth-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: var(--font-display);
          font-weight: 700;
          margin-bottom: 24px;
        }
        .auth-brand .brand-mark {
          width: 28px; height: 28px; border-radius: 8px;
          background: var(--accent); color: #17130a;
          display: flex; align-items: center; justify-content: center;
          font-family: var(--font-mono); font-weight: 700;
        }
        .auth-card h1 { font-size: 22px; margin-bottom: 6px; }
        .auth-sub { color: var(--text-muted); font-size: 14px; margin: 0 0 20px; }
        .auth-switch { text-align: center; font-size: 13.5px; color: var(--text-muted); margin-top: 18px; }
      `}</style>
    </div>
  );
}
