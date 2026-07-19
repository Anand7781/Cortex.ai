import React from 'react';

const AuthVisual = ({ mode = 'login' }) => {
  const labels = {
    login: {
      title: 'Bone Fracture Diagnostic System',
      subtitle: 'Secure access for radiology teams, orthopedic workflows, and clinical reporting.',
      badge: 'Radiology Suite',
    },
    register: {
      title: 'Clinical Imaging Workspace',
      subtitle: 'Create a hospital or clinic account for fracture analysis and structured reports.',
      badge: 'Account Setup',
    },
    forgot: {
      title: 'Secure Account Recovery',
      subtitle: 'Reset access while keeping diagnostic data and patient records protected.',
      badge: 'Identity Check',
    },
    reset: {
      title: 'Protected Password Update',
      subtitle: 'Choose a strong password before returning to the diagnostic dashboard.',
      badge: 'Credential Reset',
    },
  };
  const copy = labels[mode] || labels.login;

  return (
    <div className="auth-visual-card">
      <div className="auth-medical-photo" />
      <div className="auth-xray-panel">
        <div className="auth-xray-header">
          <span>{copy.badge}</span>
          <strong>XR-2048</strong>
        </div>
        <div className="auth-xray-body">
          <div className="auth-bone auth-bone-primary" />
          <div className="auth-bone auth-bone-secondary" />
          <div className="auth-fracture-mark" />
          <div className="auth-scan-line" />
        </div>
        <div className="auth-xray-footer">
          <span>Confidence</span>
          <div><i /></div>
          <strong>97.3%</strong>
        </div>
      </div>

      <div className="auth-visual-overlay">
        <span>{copy.badge}</span>
        <h3>{copy.title}</h3>
        <p>{copy.subtitle}</p>
      </div>
    </div>
  );
};

export default AuthVisual;
