import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import './LandingPage.css';
import heroXray from '../assets/hero-xray.jpg';

const reveal = {
  hidden: { opacity: 0, y: 22, filter: 'blur(8px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)' },
};

const motionProps = {
  initial: 'hidden',
  whileInView: 'show',
  viewport: { once: true, margin: '-80px' },
  variants: reveal,
  transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1] },
};

const metrics = [
  ['98%', 'Detection Accuracy'],
  ['<12 sec', 'Average Analysis'],
  ['500+', 'Hospitals Tested'],
];

const workflow = [
  ['Upload', 'Secure X-ray intake with patient context.', 'UPL'],
  ['AI Detection', 'Fracture markers with confidence scoring.', 'AID'],
  ['Clinical Review', 'Doctor-led review with overlays and notes.', 'REV'],
  ['Final Report', 'Structured export for follow-up care.', 'RPT'],
];

const features = [
  ['Automatic Localization', 'Suspected fracture regions are marked directly in the viewer.', 'LOC-01'],
  ['Heatmap Generation', 'Show model attention without hiding the radiograph.', 'MAP-02'],
  ['Case History', 'Patient studies, findings, and follow-up in one timeline.', 'HIS-03'],
  ['Report Export', 'Create concise clinical summaries from the reviewed scan.', 'EXP-04'],
  ['Cloud Storage', 'Protected storage for scans and generated reports.', 'CLD-05'],
  ['DICOM Support', 'Metadata-aware imaging compatibility for radiology teams.', 'DCM-06'],
  ['Team Collaboration', 'Shared queues for technicians, doctors, and admins.', 'COL-07'],
  ['Audit Trail', 'Trace every review action and report change.', 'AUD-08'],
];

const tech = [
  ['YOLO', 'Localization model for suspected fracture regions.'],
  ['DenseNet', 'Skeletal context and classification support.'],
  ['PyTorch', 'Reproducible model runtime for inference.'],
  ['DICOM', 'Imaging metadata and scan compatibility.'],
  ['HIPAA Ready', 'Privacy-first architecture for clinical use.'],
  ['Cloud API', 'Secure integration layer for hospital systems.'],
];

const windows = [
  ['Dashboard', 'Review queue and confidence overview'],
  ['Patient History', 'Prior scans and case timeline'],
  ['Report Generator', 'Findings, notes, and export controls'],
  ['Analytics', 'Throughput and confidence trends'],
];

const testimonials = [
  ['Dr. Anika Rao', 'Northline Orthopedic Center', 'Radiology Lead', 'The overlay is calm, readable, and easy to challenge. It behaves like a clinical tool, not a demo.', '4.9'],
  ['Dr. Marcus Lin', 'St. Cobalt Medical Group', 'Emergency Medicine', 'It gives our team a shared place to review suspected fractures while keeping the physician in control.', '4.8'],
  ['Dr. Lena Ortiz', 'Valley Imaging Institute', 'MSK Radiologist', 'The report flow is the strongest part. Findings move from image to record without breaking concentration.', '5.0'],
];

function Tag({ children, blue = false }) {
  return <span className={`lp-tag ${blue ? 'lp-tag-blue' : ''}`}>{children}</span>;
}

function Button({ children, secondary = false, onClick }) {
  return (
    <motion.button
      type="button"
      className={`lp-button ${secondary ? 'lp-button-secondary' : ''}`}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
    >
      {children}
    </motion.button>
  );
}

function SectionHeader({ label, title, copy, center = false }) {
  return (
    <motion.div {...motionProps} className={`lp-section-header ${center ? 'lp-center' : ''}`}>
      <Tag>{label}</Tag>
      <h2>{title}</h2>
      {copy && <p>{copy}</p>}
    </motion.div>
  );
}

function GlassPanel({ children, className = '' }) {
  return <div className={`lp-glass ${className}`}>{children}</div>;
}

function ScanBeam() {
  return (
    <motion.div
      className="lp-scan-beam"
      animate={{ y: ['-30%', '145%'], opacity: [0, 1, 1, 0] }}
      transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
    />
  );
}

function XrayViewer({ imageSrc = heroXray, imageAlt = 'X-ray workstation viewer' }) {
  return (
    <GlassPanel className="lp-viewer">
      <div className="lp-viewer-top">
        <span>Patient ID: XR-2048-771</span>
        <span>Scan type: Hand AP</span>
      </div>
      <div className="lp-viewer-toolbar">
        {['WL', 'Zoom 142%', 'Invert', 'Measure', 'Overlay'].map((item) => (
          <button type="button" key={item}>{item}</button>
        ))}
        <strong>Confidence 96%</strong>
      </div>
      <div className="lp-xray-stage">
        <img src={imageSrc} alt={imageAlt} />
        <div className="lp-grid-overlay" />
        <div className="lp-fracture-box" />
        <div className="lp-fracture-dot" />
        <ScanBeam />
        <div className="lp-viewer-stats">
          <div><span>AI Overlay</span><strong>Enabled</strong></div>
          <div><span>Marker</span><strong>Active</strong></div>
          <div><span>Review</span><strong>Pending</strong></div>
        </div>
      </div>
      <div className="lp-viewer-meta">
        <span>Modality <strong>XR</strong></span>
        <span>Region <strong>Metacarpal</strong></span>
        <span>Model <strong>YOLO + DenseNet</strong></span>
        <span>Status <strong>Clinical review</strong></span>
      </div>
    </GlassPanel>
  );
}

function MetricCard({ value, label }) {
  return (
    <GlassPanel className="lp-metric">
      <strong>{value}</strong>
      <span>{label}</span>
    </GlassPanel>
  );
}

function Hero({ navigate }) {
  return (
    <section className="lp-section lp-hero">
      <ScanBeam />
      <motion.div {...motionProps} className="lp-hero-copy">
        <Tag>AI Assisted Skeletal Analysis</Tag>
        <h1>Detect fractures with clinical precision.</h1>
        <p>
          Xray Vision helps clinical teams identify suspected skeletal fractures,
          inspect AI confidence, and move from scan to structured report with control.
        </p>
        <div className="lp-actions">
          <Button onClick={() => navigate('/register')}>Start Analysis</Button>
          <Button secondary onClick={() => document.getElementById('live-analysis')?.scrollIntoView({ behavior: 'smooth' })}>
            Watch Demo
          </Button>
        </div>
        <div className="lp-metrics">
          {metrics.map(([value, label]) => <MetricCard key={label} value={value} label={label} />)}
        </div>
      </motion.div>
      <motion.div
        className="lp-hero-viewer"
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      >
        <XrayViewer />
      </motion.div>
    </section>
  );
}

function WorkflowStep({ item, index }) {
  const [title, copy, code] = item;
  return (
    <motion.article className="lp-workflow-step" whileHover={{ y: -5 }}>
      <div className="lp-card-top">
        <span>{code}</span>
        <em>0{index + 1}</em>
      </div>
      <h3>{title}</h3>
      <p>{copy}</p>
      <div className="lp-mini-shot">
        <span />
        <div><i /><i /><i /></div>
      </div>
    </motion.article>
  );
}

function Workflow() {
  return (
    <section id="workflow" className="lp-section">
      <SectionHeader
        label="Trusted Workflow"
        title="A clear path from upload to final report."
        copy="Each step is visible, traceable, and designed around clinical handoff."
      />
      <div className="lp-workflow-grid">
        {workflow.map((item, index) => <WorkflowStep key={item[0]} item={item} index={index} />)}
      </div>
    </section>
  );
}

function DetectionShowcase() {
  return (
    <section className="lp-section lp-detection">
      <GlassPanel className="lp-detection-view">
        <div className="lp-panel-heading">
          <Tag blue>AI Detection Showcase</Tag>
          <div><span>Hotspots</span><span>Heatmap On</span></div>
        </div>
        <div className="lp-detection-image">
          <img src="/clinical-xray.jpg" alt="Clinical fracture detection X-ray" />
          <div className="lp-grid-overlay" />
          <div className="lp-fracture-box lp-fracture-box-large" />
          <div className="lp-hotspot lp-hotspot-a">
            <span />
            <aside>
              <strong>Detected cortical discontinuity</strong>
              <em>Confidence 96%</em>
              <p>Compared against 128,000 annotated studies.</p>
            </aside>
          </div>
          <ScanBeam />
        </div>
      </GlassPanel>
      <GlassPanel className="lp-explain-card">
        <Tag>Explanation</Tag>
        <h3>Detected cortical discontinuity</h3>
        <p>The model highlights a narrow region of structural interruption and surfaces evidence for human review.</p>
        <div className="lp-confidence">
          <div><span>Confidence</span><strong>96%</strong></div>
          <i />
        </div>
        <div className="lp-bbox" />
        <ul>
          <li><span>Model</span><strong>YOLOv11 + DenseNet</strong></li>
          <li><span>Dataset</span><strong>128k annotated studies</strong></li>
          <li><span>Toggle</span><strong>Heatmap enabled</strong></li>
        </ul>
      </GlassPanel>
    </section>
  );
}

function FeatureCard({ item }) {
  const [title, copy, code] = item;
  return (
    <motion.article className="lp-feature-card" whileHover={{ y: -5 }}>
      <div className="lp-card-top"><span>+</span><em>{code}</em></div>
      <h3>{title}</h3>
      <p>{copy}</p>
    </motion.article>
  );
}

function FeatureGrid() {
  return (
    <section className="lp-section">
      <SectionHeader center label="Feature Grid" title="Modular tools for the complete radiology workflow." />
      <div className="lp-feature-grid">
        {features.map((item) => <FeatureCard key={item[0]} item={item} />)}
      </div>
    </section>
  );
}

function LiveAnalysis() {
  return (
    <section id="live-analysis" className="lp-section">
      <SectionHeader
        label="Live Analysis"
        title="A software interface that feels alive, not busy."
        copy="The analysis flow communicates state, progress, and confidence without overwhelming the reviewer."
      />
      <GlassPanel className="lp-live-panel">
        {['Upload panel', 'Processing', 'Prediction', 'Generated report'].map((stage, index) => (
          <div className="lp-live-step" key={stage}>
            <div><span>Step 0{index + 1}</span><i /></div>
            <h3>{stage}</h3>
            <b style={{ width: `${38 + index * 18}%` }} />
            <em>{index === 0 ? 'Study accepted' : index === 1 ? 'Inference running' : index === 2 ? '96% confidence' : 'Report ready'}</em>
          </div>
        ))}
      </GlassPanel>
    </section>
  );
}

function Trust() {
  return (
    <section className="lp-section lp-trust">
      <SectionHeader
        label="Clinical Trust"
        title="Designed to assist. Never replace."
        copy="Xray Vision increases visibility and traceability while preserving human authority."
      />
      <div className="lp-trust-grid">
        {[
          ['AI detects', 'Surfaces possible findings and confidence markers.'],
          ['Doctor reviews', 'Clinical context and judgment stay central.'],
          ['Human decides', 'Final diagnosis remains with the physician.'],
        ].map(([title, copy]) => (
          <GlassPanel className="lp-trust-card" key={title}>
            <i />
            <h3>{title}</h3>
            <p>{copy}</p>
          </GlassPanel>
        ))}
      </div>
    </section>
  );
}

function TechStack() {
  return (
    <section className="lp-section">
      <SectionHeader label="Technology Stack" title="Blueprint-grade infrastructure for medical AI." />
      <div className="lp-tech-grid">
        {tech.map(([title, copy]) => (
          <GlassPanel className="lp-tech-card" key={title}>
            <div />
            <h3>{title}</h3>
            <p>{copy}</p>
          </GlassPanel>
        ))}
      </div>
    </section>
  );
}

function PlatformPreview() {
  return (
    <section className="lp-section">
      <SectionHeader label="Platform Preview" title="A complete platform, shown as real working surfaces." />
      <div className="lp-window-grid">
        {windows.map(([title, copy]) => (
          <GlassPanel className="lp-window" key={title}>
            <div><i /><i /><i /></div>
            <h3>{title}</h3>
            <p>{copy}</p>
            <section><span /><span /><span /></section>
          </GlassPanel>
        ))}
      </div>
    </section>
  );
}

function Testimonials() {
  return (
    <section id="reports" className="lp-section">
      <SectionHeader label="Testimonials" title="Report-style feedback from clinical reviewers." />
      <div className="lp-testimonial-grid">
        {testimonials.map(([name, hospital, role, quote, rating], index) => (
          <GlassPanel className="lp-report-card" key={name}>
            <div className="lp-report-doctor">
              <img
                src={`/doctor-${index + 1}.jpg`}
                onError={(event) => { event.currentTarget.style.display = 'none'; }}
                alt={name}
              />
              <div>
                <h3>{name}</h3>
                <p>{hospital}</p>
                <span>{role}</span>
              </div>
            </div>
            <blockquote>{quote}</blockquote>
            <footer><span>Clinical report</span><strong>{rating}/5</strong></footer>
          </GlassPanel>
        ))}
      </div>
    </section>
  );
}

function FinalCTA({ navigate }) {
  return (
    <section className="lp-final-wrap">
      <div className="lp-final">
        <ScanBeam />
        <Tag>Final CTA</Tag>
        <h2>Ready to modernize radiology workflows?</h2>
        <div className="lp-actions lp-actions-center">
          <Button onClick={() => navigate('/register')}>Book Demo</Button>
          <Button secondary onClick={() => navigate('/login')}>Launch Platform</Button>
        </div>
      </div>
    </section>
  );
}

function Nav({ navigate }) {
  return (
    <header className="lp-nav">
      <a href="#top" className="lp-brand"><span>XV</span><strong>Xray Vision</strong></a>
      <nav>
        <a href="#workflow">Workflow</a>
        <a href="#live-analysis">Live Analysis</a>
        <a href="#reports">Reports</a>
      </nav>
      <button type="button" onClick={() => navigate('/login')}>Sign in</button>
    </header>
  );
}

function LandingPage() {
  const navigate = useNavigate();

  return (
    <div id="top" className="lp-page">
      <div className="lp-background" />
      <Nav navigate={navigate} />
      <main>
        <Hero navigate={navigate} />
        <Workflow />
        <DetectionShowcase />
        <FeatureGrid />
        <LiveAnalysis />
        <Trust />
        <TechStack />
        <PlatformPreview />
        <Testimonials />
        <FinalCTA navigate={navigate} />
      </main>
    </div>
  );
}

export default LandingPage;
