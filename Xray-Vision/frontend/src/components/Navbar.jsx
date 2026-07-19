import React, { useContext, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { AuthContext, ThemeContext } from '../App';

function Navbar() {
  const { token, user, logout } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/'); };

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to={token ? '/dashboard' : '/'} className="nav-brand">
          <div className="logo-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L12 22M2 12H22" stroke="white" strokeWidth="3" strokeLinecap="round"/>
              <rect x="7" y="7" width="10" height="10" rx="2" stroke="white" strokeWidth="1.5" fill="none"/>
            </svg>
          </div>
          <span>X-ray Vision</span>
        </Link>

        <div className="nav-links">
          {token ? (
            <>
              <NavLink to="/dashboard"    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Dashboard</NavLink>
              <NavLink to="/new-scan"     className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>New Scan</NavLink>
              <NavLink to="/reports"      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Reports</NavLink>
              <NavLink to="/ai-assistant" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Diagnostic Assistant</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Home</NavLink>
              <a href="/#workflow" className="nav-link">Workflow</a>
              <a href="/#live-analysis" className="nav-link">Live Analysis</a>
              <a href="/#reports" className="nav-link">Reports</a>
            </>
          )}
        </div>

        <div className="nav-actions">
          {/* Theme Toggle Button */}
          <button 
            onClick={toggleTheme} 
            className="btn btn-ghost btn-sm" 
            style={{ padding: 6, borderRadius: '50%', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          >
            {theme === 'light' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.22" x2="5.64" y2="17.78"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
              </svg>
            )}
          </button>

          {token ? (
            <div className="nav-user">
              <div className="nav-avatar">{initials}</div>
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                <span className="nav-username">{user?.name?.split(' ')[0] || 'User'}</span>
                <span className="nav-role-badge">{user?.role || 'User'}</span>
              </div>
              <button onClick={handleLogout} className="btn btn-secondary btn-sm" style={{ marginLeft: 4 }}>
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <Link to="/login"    className="btn btn-secondary btn-sm">Log In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}
          <button className="nav-hamburger" onClick={() => setMobileOpen(o => !o)} aria-label="Menu">
            <span/><span/><span/>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div style={{
          position: 'absolute', top: '64px', left: 0, right: 0,
          background: 'var(--surface-card)', borderBottom: '1px solid var(--border-color)',
          padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: '8px',
          boxShadow: 'var(--shadow-md)', zIndex: 999,
          animation: 'fadeInUp var(--t-fast) ease both'
        }}>
          {token ? (
            <>
              <NavLink to="/dashboard"    onClick={() => setMobileOpen(false)} className="nav-link">Dashboard</NavLink>
              <NavLink to="/new-scan"     onClick={() => setMobileOpen(false)} className="nav-link">New Scan</NavLink>
              <NavLink to="/reports"      onClick={() => setMobileOpen(false)} className="nav-link">Reports</NavLink>
              <NavLink to="/ai-assistant" onClick={() => setMobileOpen(false)} className="nav-link">Diagnostic Assistant</NavLink>
              <button onClick={handleLogout} className="btn btn-secondary" style={{ marginTop: 8 }}>Sign Out</button>
            </>
          ) : (
            <>
              <Link to="/"        onClick={() => setMobileOpen(false)} className="nav-link">Home</Link>
              <Link to="/login"   onClick={() => setMobileOpen(false)} className="nav-link">Log In</Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="btn btn-primary" style={{ marginTop: 8 }}>Get Started</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}

export default Navbar;
