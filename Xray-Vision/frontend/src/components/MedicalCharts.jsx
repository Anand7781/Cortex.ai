import React, { useEffect, useState } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, RadialLinearScale, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Doughnut, Radar, Bar } from 'react-chartjs-2';
import './MedicalCharts.css';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, RadialLinearScale, ArcElement, Title, Tooltip, Legend, Filler
);

const tooltipDefaults = {
  backgroundColor: '#ffffff',
  borderColor: '#e2e8f0',
  borderWidth: 1,
  titleColor: '#0f172a',
  bodyColor: '#475569',
  titleFont: { family: 'Inter', weight: 'bold' },
  bodyFont: { family: 'Inter' },
  padding: 10,
  cornerRadius: 6,
};

/* ══════════════════════════════════════════════════
   1. AI DIAGNOSIS SUMMARY CARD (Replaces Bone Density)
   ══════════════════════════════════════════════════ */
export const AIDiagnosisSummaryCard = ({ report }) => {
  const fracDetected = report?.detection?.fracture_detected;
  const confidence = (report?.detection?.confidence || 0) * 100;
  const severity = report?.detection?.severity || (fracDetected ? 'Moderate' : 'None');
  const bone = (report?.bone_type || 'arm').toUpperCase();
  const boneConf = (report?.densenet?.bone_type_confidence || 0) * 100;
  const severityConf = (report?.densenet?.severity_confidence || (fracDetected ? 0.78 : 0.94)) * 100;

  const statusColor = fracDetected ? 'var(--danger)' : 'var(--success)';
  const statusBg = fracDetected ? 'var(--danger-glow)' : 'var(--success-glow)';
  const statusBorder = fracDetected ? 'var(--danger-border)' : 'var(--success-border)';

  const chartData = {
    labels: ['Region ID', 'Fracture Det.', 'Severity Class'],
    datasets: [{
      label: 'AI Confidence Score (%)',
      data: [
        Math.round(boneConf),
        Math.round(fracDetected ? confidence : (100 - confidence)),
        Math.round(severityConf)
      ],
      backgroundColor: [
        'rgba(21, 101, 192, 0.75)', // var(--primary)
        fracDetected ? 'rgba(211, 47, 47, 0.75)' : 'rgba(46, 125, 50, 0.75)', // Danger / Success
        fracDetected ? 'rgba(245, 124, 0, 0.75)' : 'rgba(46, 125, 50, 0.75)', // Warning / Success
      ],
      borderColor: [
        '#1565c0',
        fracDetected ? '#d32f2f' : '#2e7d32',
        fracDetected ? '#f57c00' : '#2e7d32',
      ],
      borderWidth: 1.5,
      borderRadius: 4,
      barThickness: 14,
    }]
  };

  const chartOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => ` ${context.raw}% Confidence`
        }
      }
    },
    scales: {
      x: {
        min: 0,
        max: 100,
        grid: { color: 'rgba(0,0,0,0.03)' },
        ticks: {
          color: '#64748b',
          font: { family: 'DM Sans', size: 9 },
          callback: (value) => `${value}%`
        },
        border: { display: false }
      },
      y: {
        grid: { display: false },
        ticks: {
          color: '#0f172a',
          font: { family: 'DM Sans', size: 10, weight: '700' }
        },
        border: { display: false }
      }
    }
  };

  return (
    <div className="mc-card" style={{ '--entry-delay': '0.1s' }}>
      <div className="mc-hdr">
        <div className="mc-title"><span className="mc-icon">📋</span>AI Diagnosis Summary</div>
        <span className="badge" style={{ background: statusBg, color: statusColor, borderColor: statusBorder }}>
          {fracDetected ? 'Fracture Detected' : 'No Fracture'}
        </span>
      </div>

      <div style={{ height: '110px', marginTop: '10px', position: 'relative' }}>
        <Bar data={chartData} options={chartOptions} />
      </div>

      <div className="summary-details-row" style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '10px', fontSize: '11px' }}>
        <div style={{ flex: 1, background: 'var(--bg-subtle)', border: '1px solid var(--border-light)', borderRadius: 'var(--r-sm)', padding: '6px 8px', textAlign: 'center' }}>
          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Region</span>
          <strong style={{ color: 'var(--text)', fontSize: '11px' }}>{bone} ({boneConf.toFixed(0)}%)</strong>
        </div>
        <div style={{ flex: 1, background: 'var(--bg-subtle)', border: '1px solid var(--border-light)', borderRadius: 'var(--r-sm)', padding: '6px 8px', textAlign: 'center' }}>
          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Findings</span>
          <strong style={{ color: fracDetected ? 'var(--danger)' : 'var(--success)', fontSize: '11px' }}>{fracDetected ? 'SUSPECTED' : 'INTACT'}</strong>
        </div>
        <div style={{ flex: 1, background: 'var(--bg-subtle)', border: '1px solid var(--border-light)', borderRadius: 'var(--r-sm)', padding: '6px 8px', textAlign: 'center' }}>
          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Severity</span>
          <strong style={{ color: fracDetected ? 'var(--warning)' : 'var(--text-muted)', fontSize: '11px' }}>{severity.toUpperCase()}</strong>
        </div>
      </div>

      <div className="ai-findings" style={{ marginTop: '12px', padding: '10px', background: 'linear-gradient(135deg, var(--primary-light), var(--accent-light))', borderRadius: 'var(--r-sm)', border: '1px solid var(--primary-border)' }}>
        <div className="ai-findings-title" style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--primary)', marginBottom: '3px' }}>AI Findings Note</div>
        <p style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.4, margin: 0 }}>
          {fracDetected
            ? `Suspected structural discontinuity in the ${bone} area with ${confidence.toFixed(1)}% model confidence. Recommended priority specialist clinical review.`
            : `Skeletal integrity in the ${bone} area appears intact. Normal bony structures mapped with no active fracture lines localized.`}
        </p>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════
   2. FRACTURE SEVERITY CHART
   ══════════════════════════════════════════════════ */
export const FractureSeverityChart = ({ report }) => {
  const [animated, setAnimated] = useState(false);
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 350); return () => clearTimeout(t); }, []);

  const severity = report?.detection?.severity || 'None';
  const fracDetected = report?.detection?.fracture_detected;

  const sevMap = {
    'None':     { low: 5,  medium: 5,  high: 5,  color: '#2e7d32' },
    'Low':      { low: 82, medium: 28, high: 8,  color: '#2e7d32' },
    'Moderate': { low: 42, medium: 76, high: 22, color: '#f57c00' },
    'High':     { low: 14, medium: 42, high: 88, color: '#d32f2f' },
    'Severe':   { low: 5,  medium: 18, high: 96, color: '#d32f2f' },
  };
  const cfg = sevMap[severity] || sevMap['None'];

  const levels = [
    { label: 'Low Risk Indicator',    key: 'low',    value: cfg.low,    color: '#2e7d32' },
    { label: 'Medium Risk Indicator', key: 'medium', value: cfg.medium, color: '#f57c00' },
    { label: 'High Risk Indicator',   key: 'high',   value: cfg.high,   color: '#d32f2f' },
  ];

  return (
    <div className="mc-card" style={{ '--entry-delay': '0s' }}>
      <div className="mc-hdr">
        <div className="mc-title"><span className="mc-icon">⚡</span>Fracture Severity Analysis</div>
        <div className="mc-badge" style={{ background: `${cfg.color}1a`, color: cfg.color, border: `1px solid ${cfg.color}44` }}>
          {severity === 'None' ? 'N/A' : severity}
        </div>
      </div>
      <div className="sev-bars">
        {levels.map(lv => (
          <div key={lv.key} className="sev-bar-row">
            <div className="sev-bar-meta">
              <span>{lv.label}</span>
              <span className="sev-pct" style={{ color: lv.color }}>{lv.value}%</span>
            </div>
            <div className="sev-track">
              <div className="sev-fill" style={{
                width: animated ? `${lv.value}%` : '0%',
                background: `linear-gradient(90deg,${lv.color}aa,${lv.color})`,
              }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mc-summary">
        <span style={{ color: cfg.color }}>●</span>&nbsp;
        Severity classified as <strong style={{ color: cfg.color }}>{severity}</strong>
        {fracDetected ? ' — Immediate orthopedic review advised' : ' — No critical fracture pattern'}
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════
   3. AI CONFIDENCE METER
   ══════════════════════════════════════════════════ */
export const AIConfidenceMeter = ({ report }) => {
  const confidence = (report?.detection?.confidence || 0) * 100;
  const fracDetected = report?.detection?.fracture_detected;
  const severity = report?.detection?.severity || (fracDetected ? 'Moderate' : 'None');

  const color = confidence >= 85 ? '#2e7d32' : confidence >= 70 ? '#1565c0' : confidence >= 50 ? '#f57c00' : '#d32f2f';
  const level = confidence >= 85 ? 'Very High' : confidence >= 70 ? 'High' : confidence >= 50 ? 'Moderate' : 'Low';

  const gaugeData = {
    datasets: [{
      data: [confidence, 100 - confidence],
      backgroundColor: [color, 'rgba(0,0,0,0.03)'],
      borderColor: [color, 'transparent'],
      borderWidth: [3, 0],
      circumference: 270,
      rotation: 225,
    }],
  };

  const gaugeOpts = {
    responsive: true, maintainAspectRatio: false, cutout: '78%',
    animation: { duration: 1500, easing: 'easeOutQuart' },
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
  };

  const infoRows = [
    { label: 'Detection Model', val: 'YOLOv11 best.pt',   color: '#1565c0' },
    { label: 'Skeletal Model',  val: 'DenseNet-121',     color: '#00bcd4' },
    { label: 'AI Severity',     val: severity,           color: fracDetected ? '#f57c00' : '#2e7d32' },
    { label: 'Result Class',    val: fracDetected ? 'Fracture Suspected' : 'Intact Structure', color: fracDetected ? '#d32f2f' : '#2e7d32' },
  ];

  return (
    <div className="mc-card" style={{ '--entry-delay': '0.2s' }}>
      <div className="mc-hdr">
        <div className="mc-title"><span className="mc-icon">🎯</span>AI Confidence Meter</div>
        <div className="mc-badge" style={{ background: `${color}1a`, color, border: `1px solid ${color}44` }}>{level}</div>
      </div>
      <div className="gauge-layout">
        <div className="gauge-wrap" style={{ '--gc': color }}>
          <div style={{ height: '155px', position: 'relative' }}>
            <Doughnut data={gaugeData} options={gaugeOpts} />
            <div className="gauge-center">
              <div className="gauge-pct" style={{ color }}>{confidence.toFixed(1)}%</div>
              <div className="gauge-lbl">AI Score</div>
            </div>
          </div>
        </div>
        <div className="gauge-info">
          {infoRows.map(r => (
            <div className="gi-row" key={r.label}>
              <span>{r.label}</span>
              <span style={{ color: r.color, fontWeight: 700 }}>{r.val}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════
   4. RECOVERY PROGRESS TIMELINE
   ══════════════════════════════════════════════════ */
export const RecoveryTimeline = ({ report }) => {
  const [openStep, setOpenStep] = useState(null);
  const boneType   = report?.bone_type || 'arm';
  const severity   = report?.detection?.severity || 'None';
  const fracDetected = report?.detection?.fracture_detected;

  const stepsMap = {
    arm: [
      { week: 'Week 1', label: 'Immobilization & Rest',  desc: 'Splinting/casting applied. Ice & elevation protocol. Analgesic therapy initiated.',                           color: '#d32f2f' },
      { week: 'Week 2', label: 'Swelling Reduction',     desc: 'Inflammation subsides. X-ray follow-up. Early callus formation observed on imaging.',                        color: '#f57c00' },
      { week: 'Week 4', label: 'Fracture Union',         desc: 'Visible bone callus on imaging. Gentle physiotherapy starts. Grip-strength exercises.',                      color: '#1565c0' },
      { week: 'Week 8', label: 'Full Recovery',          desc: 'Cast removed. Full range-of-motion exercises. Return to daily activities cleared by orthopaedist.',          color: '#2e7d32' },
    ],
    leg: [
      { week: 'Week 1', label: 'Non-Weight Bearing',    desc: 'Casting/splinting. Bed rest with limb elevation. DVT prophylaxis initiated.',                                color: '#d32f2f' },
      { week: 'Week 2', label: 'Monitoring Phase',      desc: 'Repeat imaging review. Calcium 1200 mg/day + Vitamin D3 1000 IU/day supplementation.',                      color: '#f57c00' },
      { week: 'Week 4', label: 'Partial Weight Bearing',desc: 'Crutch-assisted walking begins. Hydrotherapy. Bone bridge formation confirmed.',                             color: '#1565c0' },
      { week: 'Week 8', label: 'Rehabilitation',        desc: 'Full weight bearing. Strengthening exercises. Gradual return to pre-injury activity level.',                 color: '#2e7d32' },
    ],
  };

  const steps = stepsMap[boneType] || stepsMap.arm;

  if (!fracDetected) {
    return (
      <div className="mc-card" style={{ '--entry-delay': '0.3s' }}>
        <div className="mc-hdr">
          <div className="mc-title"><span className="mc-icon">🗓️</span>Recovery Timeline</div>
        </div>
        <div className="rtl-no-frac" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', textAlign: 'center' }}>
          <div style={{ fontSize: '38px', marginBottom: '10px' }}>✅</div>
          <p style={{ fontWeight: 700, fontSize: '15px' }}>No fracture detected — standard preventive care applies.</p>
          <p style={{ color: 'var(--text-light)', fontSize: '13px', marginTop: '4px' }}>Maintain bone health with calcium-rich diet and routine check-ups.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mc-card mc-card-wide" style={{ '--entry-delay': '0.3s' }}>
      <div className="mc-hdr">
        <div className="mc-title"><span className="mc-icon">🗓️</span>Recovery Progress Timeline</div>
        <div className="mc-meta" style={{ textTransform: 'uppercase', fontWeight: 700, fontSize: '12px' }}>{boneType} · {severity} Severity</div>
      </div>
      <div className="rtl-track">
        {steps.map((step, i) => (
          <div key={i} className={`rtl-step${openStep === i ? ' rtl-open' : ''}`} onClick={() => setOpenStep(openStep === i ? null : i)}>
            <div className="rtl-dot-col">
              <div className="rtl-dot" style={{ background: step.color }} />
              {i < steps.length - 1 && <div className="rtl-line" style={{ background: `linear-gradient(to bottom, ${step.color}, ${steps[i+1].color})` }} />}
            </div>
            <div className="rtl-body">
              <div className="rtl-week" style={{ color: step.color }}>{step.week}</div>
              <div className="rtl-label">{step.label}</div>
              {openStep === i && <div className="rtl-desc">{step.desc}</div>}
            </div>
            <div className="rtl-caret" style={{ color: step.color }}>{openStep === i ? '▲' : '▼'}</div>
          </div>
        ))}
      </div>
      <p className="rtl-hint" style={{ fontSize: '11px', textAlign: 'center', color: 'var(--text-light)', marginTop: '12px' }}>
        💡 Tap any stage to expand clinical detail
      </p>
    </div>
  );
};

/* ══════════════════════════════════════════════════
   5. DIAGNOSTIC RADAR (Replaces Fracture Risk Radar)
   ══════════════════════════════════════════════════ */
export const FractureRiskRadar = ({ report }) => {
  const fracDetected = report?.detection?.fracture_detected;
  const severity = report?.detection?.severity || 'None';
  const confidence = (report?.detection?.confidence || 0) * 100;
  const boneConf = (report?.densenet?.bone_type_confidence || 0) * 100;

  const sevNum = { 'None': 10, 'Low': 35, 'Moderate': 60, 'High': 85, 'Severe': 98 };
  const sevScore = sevNum[severity] || 10;

  // Compute stats for Radar Chart
  const yoloConfidence  = Math.round(confidence);
  const boneIdConfidence = Math.round(boneConf);
  const severityScore   = Math.round(sevScore);
  const healingCapacity = Math.round(Math.max(30, 100 - sevScore * 0.7));
  const systemicRisk    = fracDetected ? Math.min(95, sevScore + 10) : Math.max(5, sevScore - 8);

  const accentColor = fracDetected ? '#d32f2f' : '#1565c0';

  const radarData = {
    labels: ['YOLO Confidence', 'Bone ID Conf.', 'Severity Score', 'Healing Capacity', 'Diagnostic Risk'],
    datasets: [
      {
        label: 'Patient Metrics',
        data: [yoloConfidence, boneIdConfidence, severityScore, healingCapacity, systemicRisk],
        borderColor: accentColor,
        backgroundColor: `${accentColor}1a`,
        pointBackgroundColor: accentColor,
        pointBorderColor: 'transparent',
        pointRadius: 4,
        borderWidth: 2,
      },
      {
        label: 'Reference Standard',
        data: [90, 95, 15, 85, 10],
        borderColor: '#2e7d32',
        backgroundColor: 'rgba(46,125,50,0.05)',
        pointBackgroundColor: '#2e7d32',
        pointBorderColor: 'transparent',
        pointRadius: 3,
        borderWidth: 1.5,
        borderDash: [4, 4],
      },
    ],
  };

  const radarOpts = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 1300, easing: 'easeOutQuart' },
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: { color: '#64748b', font: { size: 10, family: 'Inter' }, boxWidth: 12, padding: 12 },
      },
      tooltip: tooltipDefaults,
    },
    scales: {
      r: {
        min: 0,
        max: 100,
        grid: { color: 'rgba(0,0,0,0.05)' },
        angleLines: { color: 'rgba(0,0,0,0.05)' },
        ticks: { display: false, stepSize: 25 },
        pointLabels: { color: '#64748b', font: { size: 9, weight: '600', family: 'Inter' } },
      },
    },
  };

  const metricChips = [
    { label: 'Detection', val: yoloConfidence, color: '#1565c0' },
    { label: 'Classification', val: boneIdConfidence, color: '#00bcd4' },
    { label: 'Diagnostic Risk', val: systemicRisk, color: fracDetected ? '#d32f2f' : '#2e7d32' },
  ];

  return (
    <div className="mc-card" style={{ '--entry-delay': '0.4s' }}>
      <div className="mc-hdr">
        <div className="mc-title"><span className="mc-icon">🕸️</span>Diagnostic Risk Radar</div>
        <div className="mc-badge" style={{
          background: fracDetected ? 'rgba(211,47,47,0.12)' : 'rgba(46,125,50,0.12)',
          color: fracDetected ? '#d32f2f' : '#2e7d32',
          border: `1px solid ${fracDetected ? 'rgba(211,47,47,0.3)' : 'rgba(46,125,50,0.3)'}`,
        }}>
          {fracDetected ? 'Action Needed' : 'Standard Risk'}
        </div>
      </div>
      <div style={{ height: '210px' }}>
        <Radar data={radarData} options={radarOpts} />
      </div>
      <div className="radar-chips" style={{ display: 'flex', justifyContent: 'space-around', marginTop: '10px' }}>
        {metricChips.map(m => (
          <div className="rc-chip" key={m.label} style={{ textAlign: 'center' }}>
            <div className="rc-chip-label" style={{ fontSize: '10px', color: 'var(--text-light)' }}>{m.label}</div>
            <div className="rc-chip-val" style={{ color: m.color, fontWeight: 800, fontSize: '13px' }}>{m.val}%</div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════
   SECTION WRAPPER — renders all 5 charts/cards
   ══════════════════════════════════════════════════ */
const MedicalChartsSection = ({ report }) => {
  if (!report) return null;
  return (
    <div className="medical-charts-section" style={{ marginTop: '24px' }}>
      <div className="mcs-header">
        <div className="mcs-title-row">
          <span className="mcs-icon">🧬</span>
          <h3>Advanced Medical Analytics</h3>
          <div className="mcs-badge">AI Clinical Insights</div>
        </div>
        <p className="mcs-sub">Real-time fracture intelligence, localized detection metrics & recovery insights</p>
      </div>

      {/* Row 1: Severity + Confidence */}
      <div className="mc-grid-2">
        <FractureSeverityChart report={report} />
        <AIConfidenceMeter report={report} />
      </div>

      {/* Row 2: Summary + Radar */}
      <div className="mc-grid-2">
        <AIDiagnosisSummaryCard report={report} />
        <FractureRiskRadar report={report} />
      </div>

      {/* Row 3: Timeline (full width) */}
      <RecoveryTimeline report={report} />
    </div>
  );
};

export default MedicalChartsSection;
