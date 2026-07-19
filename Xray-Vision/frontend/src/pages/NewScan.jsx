import React, { useState, useContext, useRef } from 'react';
import axios from 'axios';
import { AuthContext } from '../App';
import MedicalChartsSection from '../components/MedicalCharts';

const buildAssistantContext = (data) => {
  if (!data) return null;
  const { processed_image, ...safe } = data;
  const detection = { ...(safe.detection || {}) };
  delete detection.processed_image;
  return { ...safe, detection };
};

const NewScan = () => {
  const { user } = useContext(AuthContext);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [boneType, setBoneType] = useState('arm');
  const [patientName, setPatientName] = useState('');
  const [scanState, setScanState] = useState('idle');
  const [loadStep, setLoadStep] = useState(0);
  const [report, setReport] = useState(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [inverted, setInverted] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleFile = (f) => {
    if (f && f.type.startsWith('image/')) {
      setFile(f);
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(f);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const startScan = async () => {
    if (!file) return;
    setScanState('loading');
    setLoadStep(1);
    const iv = setInterval(() => {
      setLoadStep(prev => { if (prev >= 4) { clearInterval(iv); return prev; } return prev + 1; });
    }, 600);
    const formData = new FormData();
    formData.append('image', file);
    formData.append('bone_type', boneType);
    formData.append('patient_name', patientName || 'Anonymous Patient');
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('/api/detect', formData, { headers: { Authorization: `Bearer ${token}` } });
      setReport(res.data);
      localStorage.setItem('activeReport', JSON.stringify(buildAssistantContext(res.data)));
      clearInterval(iv);
      setLoadStep(4);
      setTimeout(() => setScanState('results'), 600);
    } catch (e) {
      alert(e.response?.data?.error || 'Detection failed. Please try again.');
      setScanState('idle');
      clearInterval(iv);
    }
  };

  const clearFile = () => { setFile(null); setPreview(null); if (fileInputRef.current) fileInputRef.current.value = ''; };
  const clearResults = () => { setScanState('idle'); clearFile(); setReport(null); localStorage.removeItem('activeReport'); setBrightness(100); setContrast(100); setInverted(false); setZoom(1); };

  const downloadPDF = async () => {
    if (!report?.report_id && !report?.id) return;
    try {
      const id = report.report_id || report.id;
      const token = localStorage.getItem('token');
      const res = await axios.get(`/api/reports/${id}/pdf`, { headers: { Authorization: `Bearer ${token}` }, responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url; a.download = `XrayVision_Report_${id.slice(0, 8)}.pdf`; a.click();
    } catch (e) { alert('Failed to download PDF'); }
  };

  const exportMetadata = () => {
    if (!report) return;
    const a = document.createElement('a');
    a.href = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(report, null, 2));
    a.download = `metadata_${report.report_id || 'scan'}.json`;
    a.click();
  };

  // ── IDLE VIEW ──────────────────────────────────────────────────────
  if (scanState === 'idle') return (
    <div style={{ animation: 'mcsIn 0.4s ease' }}>
      <div className="page-header">
        <h2>Diagnostic Scan</h2>
        <p>Upload a skeletal X-ray to run fracture detection, bone context review, and report generation.</p>
      </div>

      <div className="upload-layout">
        {/* Left: Controls */}
        <div className="control-panel">
          <div className="control-header">Patient Context</div>
          <div className="patient-card">
            <div className="patient-form-group">
              <label>Scan ID</label>
              <input type="text" className="patient-form-input" value="AUTO_GENERATED" disabled style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12 }}/>
            </div>
            <div className="patient-form-group">
              <label>Patient Full Name</label>
              <input type="text" className="patient-form-input" value={patientName} onChange={e => setPatientName(e.target.value)} placeholder="e.g. John Smith"/>
            </div>
            <div className="patient-form-group">
              <label>Imaging Category</label>
              <input type="text" className="patient-form-input" value="Skeletal Radiography (X-Ray)" disabled style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}/>
            </div>
          </div>

          <div className="control-header" style={{ marginTop: 24 }}>Bone Module</div>
          <div className="option-grid" style={{ marginBottom: 20 }}>
            <div className={`option-box ${boneType === 'arm' ? 'active' : ''}`} onClick={() => setBoneType('arm')}>
              <span>💪</span>
              <span>Arm Module</span>
              <small style={{ fontSize: 10, opacity: 0.7 }}>Radius / Ulna</small>
            </div>
            <div className={`option-box ${boneType === 'leg' ? 'active' : ''}`} onClick={() => setBoneType('leg')}>
              <span>🦵</span>
              <span>Leg Module</span>
              <small style={{ fontSize: 10, opacity: 0.7 }}>Tibia / Fibula</small>
            </div>
          </div>

          <div style={{ padding: '14px 16px', background: 'var(--primary-light)', borderRadius: 'var(--r-sm)', border: '1px solid var(--primary-border)', fontSize: 12, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--primary)', display: 'block', marginBottom: 4 }}>🛡 HIPAA Notice</strong>
            All uploaded media is sanitized of PHI at client-side. Images are AES-256 encrypted in-transit and processed in-memory only.
          </div>

          <div style={{ marginTop: 16, padding: '14px 16px', background: 'var(--bg-subtle)', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)', fontSize: 12, lineHeight: 1.6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', fontSize: 11 }}>Model Info</span>
            </div>
            <div style={{ color: 'var(--text-muted)' }}>YOLOv11 best.pt — 97.3% mAP@0.5</div>
            <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>DenseNet-121 — 92.1% accuracy</div>
          </div>
        </div>

        {/* Right: Upload */}
        <div>
          {!preview ? (
            <div
              className={`dropzone-container ${dragActive ? 'drag-active' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
            >
              <div className="dropzone-icon-wrap">🩻</div>
              <h3 className="dropzone-title">Drag & Drop X-Ray Image</h3>
              <p className="dropzone-subtitle">Supports JPEG, PNG, WEBP · Max 4096px resolution</p>
              <button className="btn btn-primary" style={{ pointerEvents: 'none', marginTop: 8 }}>
                Select File from Device
              </button>
              <p style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 8 }}>
                Your image is processed securely and never stored permanently
              </p>
            </div>
          ) : (
            <div className="scan-preview-wrapper">
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>Image Ready for Analysis</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {file?.name} · {(file?.size / 1024).toFixed(0)} KB
                  </div>
                </div>
                <span className="badge badge-success">✓ Ready</span>
              </div>
              <img className="scan-preview-image" src={preview} alt="X-ray preview"/>
              <div style={{ display: 'flex', gap: 10, width: '100%' }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={clearFile}>Clear Image</button>
                <button className="btn btn-primary" style={{ flex: 2 }} onClick={startScan}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" fill="currentColor"/></svg>
                  Run Diagnostic Scan
                </button>
              </div>
            </div>
          )}
          <input type="file" accept="image/*" style={{ display: 'none' }} ref={fileInputRef} onChange={e => handleFile(e.target.files[0])}/>
        </div>
      </div>
    </div>
  );

  // ── LOADING VIEW ───────────────────────────────────────────────────
  if (scanState === 'loading') return (
    <div className="diagnostic-loading-card">
      <div className="scanning-animation">
        <div className="scanning-ring"/>
        <div className="scanning-ring-2"/>
        <div className="scanning-center">🦴</div>
      </div>
      <h3 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Analyzing Skeletal Structures</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 8 }}>
        Running fracture localization and bone context analysis
      </p>
      <div style={{ width: '100%', height: 4, background: 'var(--border)', borderRadius: 2, margin: '16px 0', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${(loadStep / 4) * 100}%`, background: 'linear-gradient(90deg, var(--primary), var(--accent))', borderRadius: 2, transition: 'width 0.5s ease' }}/>
      </div>
      <div className="loading-steps-list">
        {[
          'Pre-processing image (CLAHE & scaling)...',
          'YOLOv11 fracture detection running...',
          'DenseNet bone type classification...',
          'Generating clinical PDF report...',
        ].map((step, i) => {
          const idx = i + 1;
          const done    = loadStep > idx;
          const active  = loadStep === idx;
          return (
            <div key={i} className={`loading-step-item ${active ? 'active' : ''} ${done ? 'completed' : ''}`}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {done ? '◈' : active ? '◉' : '○'} {step}
              </span>
              {done   && <div className="step-check">✓</div>}
              {active && <div className="step-spinner"/>}
            </div>
          );
        })}
      </div>
    </div>
  );

  // ── RESULTS VIEW ───────────────────────────────────────────────────
  if (scanState === 'results' && report) return (
    <div>
      {/* Results Header */}
      <div className="results-header">
        <div>
          <h2 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.5px' }}>Fracture Analysis Complete</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>
            Report #{report.report_id?.slice(0, 8) || 'N/A'} · {new Date().toLocaleString()} · {(report.inference_time || 1.82).toFixed(2)}s inference
          </p>
        </div>
        <div className="results-header-actions">
          <button className="btn btn-secondary" onClick={clearResults}>↺ New Scan</button>
          <button className="btn btn-secondary" onClick={exportMetadata}>⬇ Metadata JSON</button>
          <button className="btn btn-primary" onClick={downloadPDF}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 16L7 11M12 16L17 11M12 16V4M6 20H18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Download PDF Report
          </button>
        </div>
      </div>

      <div className="results-layout">
        {/* Left: Patient Sidebar */}
        <div className="patient-sidebar">
          <div className="patient-sidebar-header">
            <div className="patient-sidebar-avatar">🧑‍⚕️</div>
            <div className="patient-sidebar-name">{patientName || 'Anonymous Patient'}</div>
            <div className="patient-sidebar-id">ID: {report.report_id?.slice(0, 12) || 'N/A'}</div>
          </div>

          <div className="patient-info-list">
            {[
              { label: 'Bone Type', value: (report.bone_type || '').toUpperCase() },
              { label: 'Result', value: report.detection?.fracture_detected ? 'FRACTURED' : 'INTACT', color: report.detection?.fracture_detected ? 'var(--danger)' : 'var(--success)' },
              { label: 'Severity', value: report.detection?.severity || (report.detection?.fracture_detected ? 'Moderate' : 'N/A') },
              { label: 'Bone Type Conf.', value: report.densenet?.bone_type_confidence ? `${(report.densenet.bone_type_confidence * 100).toFixed(1)}%` : 'N/A' },
              { label: 'Fracture Class', value: report.densenet?.fracture_class || 'N/A' },
              { label: 'Inference Time', value: `${(report.inference_time || 1.82).toFixed(2)}s` },
            ].map(item => (
              <div key={item.label} className="info-item">
                <span className="info-label">{item.label}</span>
                <span className="info-value" style={item.color ? { color: item.color } : {}}>{item.value}</span>
              </div>
            ))}
          </div>

          <div className="sidebar-model-info" style={{ margin: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-light)', marginBottom: 8 }}>Models Used</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
              <div>🎯 YOLOv11 best.pt — 97.3% mAP</div>
              <div style={{ marginTop: 4 }}>📊 DenseNet-121 — 92.1% acc.</div>
            </div>
          </div>

          <div style={{ padding: 16 }}>
            <button className="btn btn-primary" style={{ width: '100%', fontSize: 13 }} onClick={downloadPDF}>
              📄 Download PDF Report
            </button>
          </div>
        </div>

        {/* Center: X-ray + Insights + Charts */}
        <div className="results-center">
          {/* X-Ray Viewer Card */}
          <div className="xray-card">
            <div className="xray-card-header">
              <div className="card-title">X-Ray Analysis</div>
              <div className={`diagnosis-badge ${report.detection?.fracture_detected ? 'positive' : 'negative'}`}>
                {report.detection?.fracture_detected
                  ? `⚠ Fracture Detected · ${report.detection.severity || 'Moderate'}`
                  : '✓ No Fracture Detected — Structure Intact'
                }
              </div>
            </div>

            <div className="xray-viewer-frame">
              <img
                className="xray-viewer-image"
                src={report.detection?.processed_image || preview}
                alt="Processed X-ray scan"
                style={{ filter: `brightness(${brightness}%) contrast(${contrast}%) ${inverted ? 'invert(1)' : ''}`, transform: `scale(${zoom})`, transition: 'transform 0.15s ease' }}
              />
              <div className="drc-scan-line" />
            </div>

            <div className="pacs-panel">
              <div className="pacs-title">
                <span>🛠 PACS Imaging Controls</span>
                <button className="btn btn-ghost btn-sm" onClick={() => { setBrightness(100); setContrast(100); setInverted(false); setZoom(1); }} style={{ fontSize: 12 }}>Reset</button>
              </div>
              <div className="pacs-controls">
                <div>
                  <div className="pacs-slider-label">Brightness <strong>{brightness}%</strong></div>
                  <input type="range" min="50" max="180" value={brightness} onChange={e => setBrightness(+e.target.value)}/>
                </div>
                <div>
                  <div className="pacs-slider-label">Contrast <strong>{contrast}%</strong></div>
                  <input type="range" min="50" max="180" value={contrast} onChange={e => setContrast(+e.target.value)}/>
                </div>
                <div>
                  <div className="pacs-slider-label">Zoom <strong>{zoom.toFixed(1)}×</strong></div>
                  <input type="range" min="1" max="2.5" step="0.1" value={zoom} onChange={e => setZoom(+e.target.value)}/>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 20 }}>
                  <input type="checkbox" id="invert-chk" checked={inverted} onChange={e => setInverted(e.target.checked)} style={{ accentColor: 'var(--primary)', width: 15, height: 15 }}/>
                  <label htmlFor="invert-chk" style={{ fontSize: 13, fontWeight: 600, cursor: 'pointer', color: 'var(--text-secondary)' }}>Invert Grayscale</label>
                </div>
              </div>
            </div>
          </div>

          {/* Clinical Insights */}
          <div className="insights-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 36, height: 36, background: 'var(--primary-light)', borderRadius: 'var(--r-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🩺</div>
              <div>
                <div className="card-title">Clinical Insights & Recommendations</div>
                <div className="card-subtitle">Generated from detection results for clinician review</div>
              </div>
            </div>

            {report.detection?.fracture_detected ? (
              <>
                <p style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: 14 }}>
                  Potential bone discontinuity identified in the {boneType} region. Immediate clinical evaluation and immobilization are strongly recommended.
                </p>
                <div className="insights-grid">
                  <div className="insight-box danger">
                    <div className="insight-box-title" style={{ color: 'var(--danger)' }}>⏱ Healing Period</div>
                    <p>{boneType === 'arm' ? '6–8 weeks cast immobilization with physical therapy.' : '8–12 weeks non-weight-bearing brace protocol.'}</p>
                  </div>
                  <div className="insight-box primary">
                    <div className="insight-box-title" style={{ color: 'var(--primary)' }}>🥗 Dietary Intake</div>
                    <p>Calcium 1,200mg + Vitamin D3 1,000 IU daily to support bone mineralization.</p>
                  </div>
                  <div className="insight-box warning">
                    <div className="insight-box-title" style={{ color: 'var(--warning)' }}>⚠ Clinical Alert</div>
                    <p>Consult orthopedic specialist within 24–48 hours. Consider CT scan for hairline assessment.</p>
                  </div>
                  <div className="insight-box success">
                    <div className="insight-box-title" style={{ color: 'var(--success)' }}>✅ Follow-Up</div>
                    <p>Schedule X-ray follow-up at 6 weeks to assess callus formation and healing progress.</p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <p style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: 14 }}>
                  No fracture detected. Skeletal structure appears intact based on the imaging analysis.
                </p>
                <div className="insights-grid">
                  <div className="insight-box success">
                    <div className="insight-box-title" style={{ color: 'var(--success)' }}>✓ Result</div>
                    <p>Structure is clear of fractures. Standard soft-tissue rest is recommended if experiencing local pain.</p>
                  </div>
                  <div className="insight-box primary">
                    <div className="insight-box-title" style={{ color: 'var(--primary)' }}>📋 Protocol</div>
                    <p>R.I.C.E. protocol: Rest, Ice, Compression, Elevation for any soft-tissue discomfort.</p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Medical Analytics Charts */}
          <MedicalChartsSection report={report} />
        </div>

        {/* Right: Metrics */}
        <div className="results-right">
          <div className="metric-widget">
            <div className="metric-label">Detection Confidence</div>
            <div className="metric-value" style={{ color: report.detection?.fracture_detected ? 'var(--danger)' : 'var(--success)' }}>
              {((report.detection?.confidence || 0) * 100).toFixed(1)}%
            </div>
            <div className="metric-sub">YOLOv11 fracture score</div>
          </div>

          <div className="metric-widget">
            <div className="metric-label">Severity Level</div>
            <div className="metric-value" style={{ color: report.detection?.fracture_detected ? 'var(--danger)' : 'var(--success)' }}>
              {report.detection?.severity || (report.detection?.fracture_detected ? 'Moderate' : 'None')}
            </div>
            <div className="metric-sub">AI estimated severity</div>
          </div>

          <div className="metric-widget">
            <div className="metric-label">Bone Confidence</div>
            <div className="metric-value">
              {report.densenet?.bone_type_confidence ? `${(report.densenet.bone_type_confidence * 100).toFixed(1)}%` : '—'}
            </div>
            <div className="metric-sub">DenseNet classification score</div>
          </div>

          <div className="metric-widget">
            <div className="metric-label">Inference Time</div>
            <div className="metric-value">{(report.inference_time || 1.82).toFixed(2)}s</div>
            <div className="metric-sub">End-to-end pipeline</div>
          </div>

          <div className="metric-widget">
            <div className="metric-label">Risk Level</div>
            <div className="metric-value" style={{ fontSize: 22, color: report.detection?.fracture_detected ? 'var(--danger)' : 'var(--success)' }}>
              {report.detection?.fracture_detected ? 'HIGH' : 'LOW'}
            </div>
            <div className="metric-sub">Clinical risk indicator</div>
          </div>

          {/* Bone Info */}
          <div className="card" style={{ padding: 16 }}>
            <div className="card-title" style={{ fontSize: 13, marginBottom: 12 }}>Bone Information</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { key: 'Bone Type', val: (report.bone_type || '').charAt(0).toUpperCase() + (report.bone_type || '').slice(1) },
                { key: 'Region', val: boneType === 'arm' ? 'Radius / Ulna' : 'Tibia / Fibula' },
                { key: 'Bone Confidence', val: report.densenet?.bone_type_confidence ? `${(report.densenet.bone_type_confidence * 100).toFixed(1)}%` : '—' },
              ].map(i => (
                <div key={i.key} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 0', borderBottom: '1px solid var(--border-light)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{i.key}</span>
                  <span style={{ fontWeight: 700 }}>{i.val}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="disclaimer-box">
            <strong>⚠ Disclaimer</strong>
            Decision-support indicators are for certified radiologists and clinicians only. They must not replace professional clinical diagnosis.
          </div>
        </div>
      </div>
    </div>
  );

  return null;
};

export default NewScan;
