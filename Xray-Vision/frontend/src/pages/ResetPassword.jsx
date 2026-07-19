import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import AuthVisual from '../components/AuthVisual';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    if (password.length < 8) {
      setStatus({ type: 'error', message: 'Password must be at least 8 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      setStatus({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    try {
      await axios.post(`/api/reset-password/${token}`, { password });
      setStatus({ type: 'success', message: 'Password updated. Redirecting to sign in...' });
      setTimeout(() => navigate('/login'), 900);
    } catch (err) {
      setStatus({ type: 'error', message: err.response?.data?.error || 'Unable to reset password.' });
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
          <AuthVisual mode="reset" />
        </div>
        <div className="split-left-footer">Copyright 2026 X-ray Vision. Clinical decision support platform.</div>
      </div>

      <div className="split-right">
        <div className="form-container">
          <div className="form-header">
            <h2>Set new password</h2>
            <p>Use a secure password for your diagnostic workspace</p>
          </div>

          <form onSubmit={handleSubmit} className="form-body">
            <div className="form-group">
              <label>New Password</label>
              <div className="input-wrapper">
                <span className="input-icon">#</span>
                <input type="password" className="form-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 8 characters" required />
              </div>
            </div>

            <div className="form-group">
              <label>Confirm Password</label>
              <div className="input-wrapper">
                <span className="input-icon">#</span>
                <input type="password" className="form-input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat new password" required />
              </div>
            </div>

            {status.message && <div className={status.type === 'success' ? 'auth-ok' : 'auth-err'}>{status.message}</div>}

            <button type="submit" className="btn btn-primary form-btn" disabled={loading}>
              {loading ? <><span className="spinner" /> Updating...</> : 'Reset Password'}
            </button>
          </form>

          <p className="form-footer-copy">
            Return to <Link to="/login" className="form-link">sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
