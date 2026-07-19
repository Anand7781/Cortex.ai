import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import AuthVisual from '../components/AuthVisual';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [resetUrl, setResetUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    setResetUrl('');
    if (!email) {
      setStatus({ type: 'error', message: 'Please enter your account email address.' });
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/forgot-password', { email });
      setStatus({ type: 'success', message: res.data.message || 'Password reset instructions have been sent.' });
      if (res.data.reset_url) {
        const url = new URL(res.data.reset_url, window.location.origin);
        setResetUrl(`${url.pathname}${url.search}`);
      }
    } catch (err) {
      setStatus({ type: 'error', message: err.response?.data?.error || 'Unable to start password reset.' });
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
          <AuthVisual mode="forgot" />
        </div>
        <div className="split-left-footer">Copyright 2026 X-ray Vision. Clinical decision support platform.</div>
      </div>

      <div className="split-right">
        <div className="form-container">
          <div className="form-header">
            <h2>Reset access</h2>
            <p>Enter your account email to receive a secure password reset link</p>
          </div>

          <form onSubmit={handleSubmit} className="form-body">
            <div className="form-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <span className="input-icon">@</span>
                <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="clinician@hospital.org" required />
              </div>
            </div>

            {status.message && <div className={status.type === 'success' ? 'auth-ok' : 'auth-err'}>{status.message}</div>}
            {resetUrl && (
              <Link to={resetUrl} className="reset-link-card">
                Continue to secure password reset
              </Link>
            )}

            <button type="submit" className="btn btn-primary form-btn" disabled={loading}>
              {loading ? <><span className="spinner" /> Sending...</> : 'Send Reset Link'}
            </button>
          </form>

          <p className="form-footer-copy">
            Remembered your password? <Link to="/login" className="form-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
