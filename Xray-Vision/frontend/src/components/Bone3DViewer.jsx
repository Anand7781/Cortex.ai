// Replaced 3D viewer with premium medical SVG illustration panel
import React from 'react';

const BoneIllustration = ({ boneType, hasFracture }) => {
  if (boneType === 'leg') {
    return (
      <svg viewBox="0 0 160 280" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', maxHeight: 260 }}>
        <rect width="160" height="280" rx="12" fill="#0a1628"/>
        {/* Femur */}
        <ellipse cx="80" cy="80" rx="18" ry="12" fill="none" stroke="#cbd5e1" strokeWidth="2" opacity="0.7"/>
        <line x1="62" y1="80" x2="60" y2="160" stroke="#cbd5e1" strokeWidth="14" strokeLinecap="round" opacity="0.5"/>
        <line x1="98" y1="80" x2="100" y2="160" stroke="#cbd5e1" strokeWidth="10" strokeLinecap="round" opacity="0.5"/>
        <line x1="80" y1="80" x2="80" y2="160" stroke="#e2e8f0" strokeWidth="2" opacity="0.3"/>
        {/* Knee joint */}
        <ellipse cx="80" cy="163" rx="22" ry="10" fill="none" stroke="#94a3b8" strokeWidth="2" opacity="0.6"/>
        {/* Tibia */}
        <line x1="70" y1="163" x2="68" y2="250" stroke="#cbd5e1" strokeWidth="12" strokeLinecap="round" opacity="0.5"/>
        <line x1="90" y1="163" x2="92" y2="250" stroke="#cbd5e1" strokeWidth="8" strokeLinecap="round" opacity="0.4"/>
        <line x1="80" y1="163" x2="80" y2="250" stroke="#e2e8f0" strokeWidth="2" opacity="0.3"/>
        {hasFracture && (
          <>
            <line x1="64" y1="200" x2="76" y2="208" stroke="#ef4444" strokeWidth="2.5" opacity="0.9"/>
            <rect x="58" y="194" width="28" height="20" rx="3" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3,2" opacity="0.7"/>
            <circle cx="72" cy="204" r="14" fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.3" className="svg-pulse"/>
          </>
        )}
        {/* Ankle */}
        <ellipse cx="80" cy="252" rx="16" ry="8" fill="none" stroke="#94a3b8" strokeWidth="2" opacity="0.5"/>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 280" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', maxHeight: 260 }}>
      <rect width="160" height="280" rx="12" fill="#0a1628"/>
      {/* Humerus */}
      <ellipse cx="80" cy="50" rx="20" ry="12" fill="none" stroke="#cbd5e1" strokeWidth="2" opacity="0.7"/>
      <line x1="60" y1="50" x2="58" y2="130" stroke="#cbd5e1" strokeWidth="16" strokeLinecap="round" opacity="0.5"/>
      <line x1="100" y1="50" x2="102" y2="130" stroke="#cbd5e1" strokeWidth="10" strokeLinecap="round" opacity="0.4"/>
      <line x1="80" y1="50" x2="80" y2="130" stroke="#e2e8f0" strokeWidth="2" opacity="0.3"/>
      {/* Elbow */}
      <ellipse cx="80" cy="133" rx="24" ry="10" fill="none" stroke="#94a3b8" strokeWidth="2" opacity="0.6"/>
      {/* Radius */}
      <line x1="72" y1="133" x2="65" y2="230" stroke="#cbd5e1" strokeWidth="10" strokeLinecap="round" opacity="0.5"/>
      {/* Ulna */}
      <line x1="90" y1="133" x2="96" y2="230" stroke="#cbd5e1" strokeWidth="8" strokeLinecap="round" opacity="0.45"/>
      <line x1="80" y1="133" x2="80" y2="230" stroke="#e2e8f0" strokeWidth="2" opacity="0.3"/>
      {hasFracture && (
        <>
          <line x1="68" y1="175" x2="80" y2="183" stroke="#ef4444" strokeWidth="2.5" opacity="0.9"/>
          <rect x="60" y="168" width="32" height="22" rx="3" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3,2" opacity="0.7"/>
          <circle cx="76" cy="179" r="15" fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.3" className="svg-pulse"/>
        </>
      )}
      {/* Wrist */}
      <ellipse cx="80" cy="233" rx="18" ry="8" fill="none" stroke="#94a3b8" strokeWidth="2" opacity="0.5"/>
    </svg>
  );
};

const BoneDiagramViewer = ({ report }) => {
  const hasFracture = report?.detection?.fracture_detected;
  const boneType    = report?.bone_type || 'arm';
  const confidence  = ((report?.detection?.confidence || 0) * 100).toFixed(1);
  const tScore      = report?.density?.t_score?.toFixed(2);

  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', overflow: 'hidden', boxShadow: 'var(--shadow-card)' }}>
      {/* Header */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Skeletal Diagram</div>
        <span className={`badge ${hasFracture ? 'badge-danger' : 'badge-success'}`}>
          {hasFracture ? '⚠ Fractured' : '✓ Intact'}
        </span>
      </div>

      {/* Illustration */}
      <div style={{ background: '#0a1628', padding: '16px 24px', display: 'flex', justifyContent: 'center', position: 'relative' }}>
        <BoneIllustration boneType={boneType} hasFracture={hasFracture} />

        {hasFracture && (
          <div style={{
            position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(220,38,38,0.9)', color: 'white', padding: '4px 12px',
            borderRadius: 'var(--r-full)', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap'
          }}>
            Fracture Region Marked
          </div>
        )}
      </div>

      {/* Metrics */}
      <div style={{ padding: '14px 18px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={{ padding: '10px', background: 'var(--bg-subtle)', borderRadius: 'var(--r-sm)', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>Confidence</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)', letterSpacing: '-0.5px' }}>{confidence}%</div>
        </div>
        <div style={{ padding: '10px', background: 'var(--bg-subtle)', borderRadius: 'var(--r-sm)', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>T-Score</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.5px' }}>{tScore || '—'}</div>
        </div>
        <div style={{ padding: '10px', background: 'var(--bg-subtle)', borderRadius: 'var(--r-sm)', textAlign: 'center', gridColumn: '1 / -1' }}>
          <div style={{ fontSize: 11, color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>Bone Region</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>
            {boneType === 'arm' ? '💪 Arm — Radius / Ulna' : '🦵 Leg — Tibia / Fibula'}
          </div>
        </div>
      </div>

      <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border-light)', fontSize: 11, color: 'var(--text-light)', textAlign: 'center' }}>
        Anatomical diagram — not a direct render of uploaded X-ray
      </div>
    </div>
  );
};

export default BoneDiagramViewer;
