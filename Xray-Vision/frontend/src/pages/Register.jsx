import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../App';
import AuthVisual from '../components/AuthVisual';

const Register = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('user');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (!name || !email || !password || !confirmPassword) {
      setError('Please complete every required field.');
      return;
    }
    if (!['user', 'admin'].includes(role)) {
      setError('Please select either User or Admin.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/register', { name, email, password, role });
      login(res.data.user, res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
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

          <AuthVisual mode="register" />

          <div className="split-stats">
            <div><div className="split-stat-value">2</div><div className="split-stat-label">Roles</div></div>
            <div><div className="split-stat-value">PDF</div><div className="split-stat-label">Reports</div></div>
            <div><div className="split-stat-value">XR</div><div className="split-stat-label">Imaging</div></div>
          </div>
        </div>
        <div className="split-left-footer">Copyright 2026 X-ray Vision. Clinical decision support platform.</div>
      </div>

      <div className="split-right">
        <div className="form-container">
          <div className="form-header">
            <h2>Create account</h2>
            <p>Set up access for fracture analysis and reporting</p>
          </div>

          <form onSubmit={handleRegister} className="form-body">
            <div className="form-group">
              <label>Full Name</label>
              <div className="input-wrapper">
                <span className="input-icon">ID</span>
                <input type="text" className="form-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Dr. John Smith" required />
              </div>
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <span className="input-icon">@</span>
                <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="clinician@hospital.org" required />
              </div>
            </div>

            <div className="form-group">
              <label>Account Type</label>
              <div className="role-selector">
                {[
                  { val: 'user', label: 'User', desc: 'Clinician or staff access' },
                  { val: 'admin', label: 'Admin', desc: 'Manage users and all scans' },
                ].map((r) => (
                  <button
                    type="button"
                    key={r.val}
                    onClick={() => setRole(r.val)}
                    className={`role-option ${role === r.val ? 'active' : ''}`}
                  >
                    <span>{r.label}</span>
                    <small>{r.desc}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="input-wrapper">
                <span className="input-icon">#</span>
                <input type="password" className="form-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 8 characters" required />
              </div>
            </div>

            <div className="form-group">
              <label>Confirm Password</label>
              <div className="input-wrapper">
                <span className="input-icon">#</span>
                <input type="password" className="form-input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat password" required />
              </div>
            </div>

            <label className="form-checkbox form-agreement">
              <input type="checkbox" required />
              I agree to secure handling of diagnostic data according to the platform policy.
            </label>

            {error && <div className="auth-err">{error}</div>}

            <button type="submit" className="btn btn-primary form-btn" disabled={loading}>
              {loading ? <><span className="spinner" /> Creating account...</> : 'Create Account'}
            </button>
          </form>

          <p className="form-footer-copy">
            Already have an account? <Link to="/login" className="form-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
