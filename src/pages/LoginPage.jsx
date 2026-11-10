import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', password: '', name: '', orgName: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate('/', { replace: true });
  }, [user, loading, navigate]);

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="glass-panel auth-card" onSubmit={handleSubmit}>
        <div className="auth-brand">
          <div className="auth-logo">
            <Layers size={24} color="var(--accent-cyan)" />
          </div>
          <div>
            <h1>Plate Machining</h1>
            <p>Online plate ordering</p>
          </div>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => setMode('login')}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => setMode('register')}
          >
            Create account
          </button>
        </div>

        {mode === 'register' && (
          <>
            <label className="order-field-label" htmlFor="auth-name">
              Your name
            </label>
            <input
              id="auth-name"
              className="text-input"
              value={form.name}
              onChange={set('name')}
              placeholder="Full name"
              autoComplete="name"
              required
            />

            <label className="order-field-label" htmlFor="auth-org">
              Company (optional)
            </label>
            <input
              id="auth-org"
              className="text-input"
              value={form.orgName}
              onChange={set('orgName')}
              placeholder="Company name"
              autoComplete="organization"
            />
          </>
        )}

        <label className="order-field-label" htmlFor="auth-email">
          Email
        </label>
        <input
          id="auth-email"
          className="text-input"
          type="email"
          value={form.email}
          onChange={set('email')}
          placeholder="you@company.com"
          autoComplete="email"
          required
        />

        <label className="order-field-label" htmlFor="auth-password">
          Password
        </label>
        <input
          id="auth-password"
          className="text-input"
          type="password"
          value={form.password}
          onChange={set('password')}
          placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          required
        />

        {error && <div className="field-error">{error}</div>}

        <button type="submit" className="btn-primary auth-submit" disabled={busy}>
          {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
          <span>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</span>
        </button>
      </form>
    </div>
  );
}
