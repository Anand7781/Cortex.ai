import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    const fetch_ = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('/api/reports', { headers: { Authorization: `Bearer ${token}` } });
        setReports((res.data.reports || []).filter(r => r.bone_type === 'arm' || r.bone_type === 'leg'));
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch_();
  }, []);

  const downloadPDF = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`/api/reports/${id}/pdf`, { headers: { Authorization: `Bearer ${token}` }, responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = `XrayVision_${id.slice(0, 8)}.pdf`; a.click();
    } catch (e) { alert('PDF download failed'); }
  };

  const filtered = reports.filter(r => {
    const matchSearch = !search || (r.patient_name || '').toLowerCase().includes(search.toLowerCase()) || (r.report_id || '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || (filter === 'fracture' && r.detection?.fracture_detected) || (filter === 'clear' && !r.detection?.fracture_detected) || filter === r.bone_type;
    return matchSearch && matchFilter;
  });

  const fracCount  = reports.filter(r => r.detection?.fracture_detected).length;
  const clearCount = reports.length - fracCount;

  return (
    <div style={{ animation: 'mcsIn 0.4s ease' }}>
      <div className="page-header">
        <h2>Scan Reports</h2>
        <p>Complete history of all diagnostic scans with downloadable PDF reports.</p>
      </div>

      {/* Stats Row */}
      <div className="kpi-grid" style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Reports', value: reports.length, icon: '📋', color: 'blue' },
          { label: 'Fractures Found', value: fracCount, icon: '⚠️', color: 'red' },
          { label: 'Clear Scans', value: clearCount, icon: '✅', color: 'green' },
          { label: 'Fracture Rate', value: reports.length ? `${((fracCount / reports.length) * 100).toFixed(0)}%` : '0%', icon: '📊', color: 'cyan' },
        ].map(k => (
          <div key={k.label} className={`kpi-card ${k.color}`}>
            <div className="kpi-icon" style={{ background: k.color === 'blue' ? 'var(--primary-light)' : k.color === 'red' ? 'var(--danger-bg)' : k.color === 'green' ? 'var(--success-bg)' : 'var(--accent-light)' }}>{k.icon}</div>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-value">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 20, padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="input-wrapper" style={{ flex: 1, minWidth: 200 }}>
            <span className="input-icon">🔍</span>
            <input type="text" className="form-input" placeholder="Search by patient name or scan ID..." value={search} onChange={e => setSearch(e.target.value)}/>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { val: 'all',      label: 'All' },
              { val: 'fracture', label: '⚠ Fracture' },
              { val: 'clear',    label: '✓ Clear' },
              { val: 'arm',      label: '💪 Arm' },
              { val: 'leg',      label: '🦵 Leg' },
            ].map(f => (
              <button key={f.val} className={`btn ${filter === f.val ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => setFilter(f.val)}>
                {f.label}
              </button>
            ))}
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/new-scan')}>
            + New Scan
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 0' }}>
          <div className="spinner spinner-primary" style={{ margin: '0 auto 16px' }}/>
          <p style={{ color: 'var(--text-muted)' }}>Loading reports...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 0' }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>📂</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>
            {reports.length === 0 ? 'No reports yet' : 'No matching reports'}
          </div>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
            {reports.length === 0 ? 'Run your first diagnostic scan to see reports here.' : 'Try adjusting your search or filter.'}
          </p>
          {reports.length === 0 && <button className="btn btn-primary" onClick={() => navigate('/new-scan')}>Start First Scan →</button>}
        </div>
      ) : (
        <div className="reports-table-wrap">
          <table className="reports-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Patient</th>
                <th>Bone Type</th>
                <th>Result</th>
                <th>Confidence</th>
                <th>Severity</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => {
                const frac = r.detection?.fracture_detected;
                return (
                  <tr key={r.report_id || i}>
                    <td style={{ color: 'var(--text-light)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{i + 1}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text)' }}>{r.patient_name || 'Anonymous'}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-light)', fontFamily: 'var(--font-mono)' }}>{(r.report_id || '').slice(0, 10)}…</div>
                    </td>
                    <td><span className="badge badge-primary">{(r.bone_type || '').toUpperCase()}</span></td>
                    <td><span className={`badge ${frac ? 'badge-danger' : 'badge-success'}`}>{frac ? '⚠ Fracture' : '✓ Clear'}</span></td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600 }}>
                      {((r.detection?.confidence || 0) * 100).toFixed(1)}%
                    </td>
                    <td><span className="badge badge-muted">{r.detection?.severity || (frac ? 'Moderate' : 'None')}</span></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm reports-table-action"
                        onClick={() => downloadPDF(r.report_id || r.id)}
                        title="Download PDF Report"
                      >
                        📄 PDF
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div style={{ padding: '12px 18px', background: 'var(--bg-subtle)', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
            <span>Showing {filtered.length} of {reports.length} reports</span>
            <span>All times in local timezone</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
