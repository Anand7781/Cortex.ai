import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../App';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement,
  RadialLinearScale, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Bar, Doughnut, Line, Radar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement,
  RadialLinearScale, ArcElement, Title, Tooltip, Legend, Filler);

const chartOpts = (type) => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: type === 'doughnut' || type === 'radar', labels: { font: { family: 'DM Sans', size: 12 }, color: '#566c8b', boxWidth: 12 } } },
  scales: type === 'doughnut' || type === 'radar' ? {} : {
    y: { grid: { color: 'rgba(0,0,0,.04)' }, ticks: { color: '#7f95b4', font: { family: 'DM Sans', size: 11 } }, border: { display: false } },
    x: { grid: { display: false }, ticks: { color: '#7f95b4', font: { family: 'DM Sans', size: 11 } }, border: { display: false } },
  }
});

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [kpi, setKpi] = useState({ total: 0, fractures: 0, clear: 0, conf: 0 });

  useEffect(() => {
    const fetch_ = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('/api/reports', { headers: { Authorization: `Bearer ${token}` } });
        const data = (res.data.reports || []).filter(r => r.bone_type === 'arm' || r.bone_type === 'leg');
        setReports(data);
        const total = data.length;
        const frac  = data.filter(r => r.detection?.fracture_detected).length;
        const clear = total - frac;
        const conf  = frac > 0 ? (data.filter(r => r.detection?.fracture_detected).reduce((s, r) => s + (r.detection?.confidence || 0), 0) / frac * 100).toFixed(0) : 0;
        setKpi({ total, fractures: frac, clear, conf });
      } catch (e) { console.error(e); }
    };
    fetch_();
  }, []);

  const bones       = ['arm', 'leg'];
  const labels      = ['Arm', 'Leg'];
  const fracByBone  = bones.map(b => reports.filter(r => r.bone_type === b && r.detection?.fracture_detected).length);
  const clearByBone = bones.map(b => reports.filter(r => r.bone_type === b && !r.detection?.fracture_detected).length);
  const totals      = bones.map(b => reports.filter(r => r.bone_type === b).length);

  const trendData = {
    labels,
    datasets: [
      { label: 'Fracture', data: fracByBone, backgroundColor: '#fecaca', borderColor: '#dc2626', borderWidth: 1.5, borderRadius: 6 },
      { label: 'Clear',    data: clearByBone, backgroundColor: '#a7f3d0', borderColor: '#059669', borderWidth: 1.5, borderRadius: 6 },
    ],
  };
  const doughnutData = {
    labels: labels.filter((_, i) => totals[i] > 0),
    datasets: [{ data: totals.filter(t => t > 0), backgroundColor: ['#1a56db', '#06b6d4'], borderColor: '#ffffff', borderWidth: 3, hoverOffset: 5 }],
  };
  const confDataRaw   = reports.slice(-8).map(r => ((r.detection?.confidence || 0) * 100).toFixed(1));
  const confTrendData = {
    labels: confDataRaw.map((_, i) => `S${i + 1}`),
    datasets: [{
      label: 'Confidence %', data: confDataRaw.length ? confDataRaw : [85, 82, 90, 87, 93, 88, 91, 89],
      borderColor: '#1a56db', backgroundColor: 'rgba(26,86,219,0.06)', fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: '#1a56db',
    }],
  };
  const perfData = {
    labels: ['Precision', 'Recall', 'F1', 'mAP', 'Accuracy'],
    datasets: [
      { label: 'YOLOv11',      data: [97, 95, 96, 97, 97], borderColor: '#1a56db', backgroundColor: 'rgba(26,86,219,0.1)', pointBackgroundColor: '#1a56db' },
      { label: 'DenseNet-121', data: [93, 94, 93, 94, 94], borderColor: '#06b6d4', backgroundColor: 'rgba(6,182,212,0.1)',  pointBackgroundColor: '#06b6d4' },
    ],
  };

  const kpis = [
    { label: 'Total Scans',         value: kpi.total,     icon: '🩻', color: 'blue',  sub: 'All time scans' },
    { label: 'Fractures Detected',  value: kpi.fractures, icon: '⚠️', color: 'red',   sub: `${kpi.total ? ((kpi.fractures/kpi.total)*100).toFixed(0) : 0}% positive rate` },
    { label: 'Clear Scans',         value: kpi.clear,     icon: '✅', color: 'green', sub: `${kpi.total ? ((kpi.clear/kpi.total)*100).toFixed(0) : 0}% clear rate` },
    { label: 'Avg Confidence',   value: `${kpi.conf}%`, icon: '🎯', color: 'cyan',  sub: 'Fracture cases only' },
  ];

  return (
    <div style={{ animation: 'mcsIn 0.5s ease' }}>
      {/* Dashboard Header Card */}
      <div className="dashboard-header-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <div className="dashboard-greeting">
              Welcome back, <span>{user?.name?.split(' ')[0] || 'Doctor'}</span> 👋
            </div>
            <div className="dashboard-subtext">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} · Diagnostic Overview
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <span className="badge badge-accent" style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}>
              Role: {user?.role || 'User'}
            </span>
          </div>
        </div>
        <div className="dashboard-quick-actions">
          <button className="dashboard-action-btn" onClick={() => navigate('/new-scan')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>
            New Scan
          </button>
          <button className="dashboard-action-btn" onClick={() => navigate('/reports')}>
            📋 View All Reports
          </button>
          <button className="dashboard-action-btn" onClick={() => navigate('/ai-assistant')}>
            Diagnostic Assistant
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        {kpis.map((k, i) => (
          <div key={k.label} className={`kpi-card ${k.color}`} style={{ '--entry-delay': `${i * 0.08}s` }}>
            <div className="kpi-icon">
              {k.icon}
            </div>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="charts-grid">
        <div className="chart-card" style={{ '--entry-delay': '0.35s' }}>
          <div className="chart-card-title">Fracture Detection by Bone Type</div>
          <div className="chart-wrapper"><Bar data={trendData} options={chartOpts('bar')}/></div>
        </div>
        <div className="chart-card" style={{ '--entry-delay': '0.45s' }}>
          <div className="chart-card-title">Scan Distribution</div>
          <div className="chart-wrapper">
            {totals.reduce((a, b) => a + b, 0) > 0
              ? <Doughnut data={doughnutData} options={chartOpts('doughnut')}/>
              : <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-light)', fontSize: 14 }}>No scan data yet</div>
            }
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="charts-grid-3">
        <div className="chart-card" style={{ '--entry-delay': '0.55s' }}>
          <div className="chart-card-title">Confidence Trend</div>
          <div className="chart-wrapper"><Line data={confTrendData} options={chartOpts('line')}/></div>
        </div>
        <div className="chart-card" style={{ '--entry-delay': '0.65s' }}>
          <div className="chart-card-title">Model Performance Radar</div>
          <div className="chart-wrapper">
            <Radar data={perfData} options={{ ...chartOpts('radar'), scales: { r: { grid: { color: 'rgba(0,0,0,.05)' }, ticks: { display: false }, pointLabels: { color: '#566c8b', font: { family: 'DM Sans', size: 10 } } } } }}/>
          </div>
        </div>
        <div className="chart-card" style={{ '--entry-delay': '0.75s' }}>
          <div className="chart-card-title">Recent Activity</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
            {reports.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-light)', padding: '40px 0', fontSize: 14 }}>
                No activity yet. Start a scan!
              </div>
            ) : reports.slice(0, 5).map((r, i) => {
              const f = r.detection?.fracture_detected;
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 'var(--r-sm)', border: '1px solid var(--border-light)' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: f ? 'var(--danger)' : 'var(--success)', flexShrink: 0 }}/>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {r.patient_name || 'Unknown'} · {(r.bone_type || '').toUpperCase()}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-light)' }}>{r.created_at ? new Date(r.created_at).toLocaleDateString() : ''}</div>
                  </div>
                  <span className={`badge ${f ? 'badge-danger' : 'badge-success'}`}>{f ? '⚠ Fracture' : '✓ Clear'}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Scans Table */}
      <div className="chart-card">
        <div className="card-header">
          <div>
            <div className="card-title">Recent Scans</div>
            <div className="card-subtitle">{reports.length} total scans in your history</div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/reports')}>View All →</button>
        </div>
        {reports.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-light)', fontSize: 14 }}>
            No scans yet. <button className="btn btn-primary btn-sm" onClick={() => navigate('/new-scan')} style={{ marginLeft: 8 }}>Start your first scan →</button>
          </div>
        ) : (
          <div className="reports-table-wrap" style={{ border: 'none', boxShadow: 'none' }}>
            <table className="reports-table">
              <thead>
                <tr>
                  <th>Patient</th><th>Bone Type</th><th>Result</th><th>Confidence</th><th>Date</th>
                </tr>
              </thead>
              <tbody>
                {reports.slice(0, 6).map((r, i) => {
                  const f = r.detection?.fracture_detected;
                  return (
                    <tr key={i} className="recent-table-row">
                      <td style={{ fontWeight: 600 }}>{r.patient_name || 'Anonymous'}</td>
                      <td><span className="badge badge-primary">{(r.bone_type || '').toUpperCase()}</span></td>
                      <td><span className={`badge ${f ? 'badge-danger' : 'badge-success'}`}>{f ? '⚠ Fracture' : '✓ Clear'}</span></td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{((r.detection?.confidence || 0) * 100).toFixed(1)}%</td>
                      <td style={{ color: 'var(--text-muted)' }}>{r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
