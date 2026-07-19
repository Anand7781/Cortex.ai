import React from 'react';
import { Link } from 'react-router-dom';

function Footer() {
  return (
    <footer className="footer">
      <div style={{ maxWidth: 1360, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="logo-icon" style={{ width: 28, height: 28, borderRadius: 7 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L12 22M2 12H22" stroke="white" strokeWidth="3" strokeLinecap="round"/>
              <rect x="7" y="7" width="10" height="10" rx="2" stroke="white" strokeWidth="1.5" fill="none"/>
            </svg>
          </div>
          <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 14 }}>X-ray Vision</span>
        </div>
        <span>© 2026 X-ray Vision · AI-Powered Fracture Detection Platform · HIPAA Compliant</span>
        <div style={{ display: 'flex', gap: 20, fontSize: 13 }}>
          <a href="#" className="nav-link" style={{ padding: '2px 8px' }}>Privacy</a>
          <a href="#" className="nav-link" style={{ padding: '2px 8px' }}>Terms</a>
          <a href="#" className="nav-link" style={{ padding: '2px 8px' }}>Contact</a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
