import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../App';
import AuthVisual from '../components/AuthVisual';

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [tab, setTab] = useState('user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/login', { email, password, role: tab });
      login(res.data.user, res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="split-layout">
      <div className="split-left">
        <div className="split-left-grid" />
        <div className="split-left-content">
          <div className="split-brand">
            <div className="split-brand-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L12 22M2 12H22" stroke="white" strokeWidth="3" strokeLinecap="round" />
                <rect x="7" y="7" width="10" height="10" rx="2" stroke="white" strokeWidth="1.5" fill="none" />
              </svg>
            </div>
            <span className="split-brand-name">X-ray Vision</span>
          </div>

          <AuthVisual mode="login" />

        </div>
        <div className="split-left-footer">Copyright 2026 X-ray Vision. Clinical decision support platform.</div>
      </div>

      <div className="split-right">
        <div className="form-container">
          <div className="form-header">
            <h2>Welcome back</h2>
            <p>Sign in to your diagnostic workspace</p>
          </div>

          <div className="form-tabs">
            <button type="button" className={`form-tab ${tab === 'user' ? 'active' : ''}`} onClick={() => setTab('user')}>
              User Login
            </button>
            <button type="button" className={`form-tab ${tab === 'admin' ? 'active' : ''}`} onClick={() => setTab('admin')}>
              Admin Login
            </button>
          </div>

          <form onSubmit={handleLogin} className="form-body">
            <div className="form-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <span className="input-icon">@</span>
                <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={tab === 'admin' ? 'admin@hospital.org' : 'clinician@hospital.org'} required />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="input-wrapper">
                <span className="input-icon">#</span>
                <input type={showPw ? 'text' : 'password'} className="form-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
                <button type="button" onClick={() => setShowPw((p) => !p)} className="input-action">
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="form-row">
              <label className="form-checkbox">
                <input type="checkbox" /> Remember me
              </label>
              <Link to="/forgot-password" className="form-link">Forgot password?</Link>
            </div>

            {error && <div className="auth-err">{error}</div>}

            <button type="submit" className="btn btn-primary form-btn" disabled={loading}>
              {loading ? <><span className="spinner" /> Signing in...</> : `Sign In as ${tab === 'admin' ? 'Admin' : 'User'}`}
            </button>
          </form>

          <p className="form-footer-copy">
            Do not have an account? <Link to="/register" className="form-link">Create one</Link>
          </p>

          <div className="compliance-badges">
            <div className="badge-item"><span>SSL</span> Encrypted</div>
            <div className="badge-item"><span>JWT</span> Secured</div>
            <div className="badge-item"><span>PHI</span> Protected</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
