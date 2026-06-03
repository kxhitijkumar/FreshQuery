import { useState, useEffect, useRef } from "react";
import {
  Zap, Search, Play, RefreshCw, Wifi, WifiOff, Loader,
  CheckCircle, XCircle, AlertTriangle, Globe, BrainCircuit,
  Link2, ExternalLink, Clock, SlidersHorizontal, Timer,
  Database, Activity, ServerCrash
} from "lucide-react";

const API_BASE = "http://localhost:8000";
const SYSTEM_ENDPOINT = `${API_BASE}/system`;

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Space+Mono:ital,wght@0,400;0,700;1,400&family=Syne:wght@400;500;600;700;800&display=swap');`;

const styles = `
  ${FONTS}

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg-void: #050810;
    --bg-deep: #080d1a;
    --bg-panel: #0c1428;
    --bg-card: #101c34;
    --bg-hover: #162240;
    --border-dim: rgba(56, 139, 253, 0.12);
    --border-mid: rgba(56, 139, 253, 0.25);
    --border-bright: rgba(56, 139, 253, 0.55);
    --cyan: #22d3ee;
    --cyan-dim: rgba(34, 211, 238, 0.15);
    --cyan-glow: rgba(34, 211, 238, 0.08);
    --blue: #3b82f6;
    --blue-dim: rgba(59, 130, 246, 0.15);
    --green: #10d9a0;
    --green-dim: rgba(16, 217, 160, 0.12);
    --red: #f43f5e;
    --red-dim: rgba(244, 63, 94, 0.12);
    --amber: #f59e0b;
    --text-primary: #e8f0fe;
    --text-secondary: #7b96c8;
    --text-muted: #3d5580;
    --text-mono: #64ffda;
    --font-display: 'Syne', sans-serif;
    --font-mono: 'Space Mono', monospace;
    --radius-sm: 6px;
    --radius-md: 10px;
    --radius-lg: 16px;
    --radius-xl: 22px;
  }

  body {
    background: var(--bg-void);
    color: var(--text-primary);
    font-family: var(--font-display);
    min-height: 100vh;
    overflow-x: hidden;
  }

  .app-shell { display: flex; min-height: 100vh; }

  /* ── SIDEBAR ── */
  .sidebar {
    width: 260px;
    flex-shrink: 0;
    background: var(--bg-deep);
    border-right: 1px solid var(--border-dim);
    display: flex;
    flex-direction: column;
    position: sticky;
    top: 0;
    height: 100vh;
    overflow-y: auto;
  }

  .sidebar-logo {
    padding: 28px 20px 20px;
    border-bottom: 1px solid var(--border-dim);
  }

  .logo-mark {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 4px;
  }

  .logo-icon {
    width: 32px;
    height: 32px;
    border-radius: var(--radius-sm);
    background: linear-gradient(135deg, var(--cyan) 0%, var(--blue) 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: #050810;
  }

  .logo-text {
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -0.5px;
    color: var(--text-primary);
  }

  .logo-tagline {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-muted);
    letter-spacing: 0.08em;
  }

  .sidebar-section {
    padding: 18px 20px;
    border-bottom: 1px solid var(--border-dim);
  }

  .sidebar-label {
    font-family: var(--font-mono);
    font-size: 10px;
    letter-spacing: 0.12em;
    color: var(--text-muted);
    text-transform: uppercase;
    margin-bottom: 12px;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .sidebar-label svg { opacity: 0.6; }

  .status-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }
  .status-row:last-of-type { margin-bottom: 0; }

  .status-service {
    font-size: 13px;
    color: var(--text-secondary);
  }

  .status-badge {
    display: flex;
    align-items: center;
    gap: 5px;
    font-family: var(--font-mono);
    font-size: 11px;
    padding: 3px 8px;
    border-radius: 20px;
  }
  .status-badge.online  { color: var(--green); background: var(--green-dim); }
  .status-badge.offline { color: var(--red);   background: var(--red-dim); }
  .status-badge.checking { color: var(--amber); background: rgba(245,158,11,0.12); }

  .status-badge svg { flex-shrink: 0; }

  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
  .pulse-anim { animation: pulse 2s infinite; }

  @keyframes spin { to { transform: rotate(360deg); } }
  .spin-anim { animation: spin 0.8s linear infinite; }

  .time-display {
    font-family: var(--font-mono);
    font-size: 22px;
    font-weight: 700;
    color: var(--cyan);
    letter-spacing: 0.05em;
    margin-bottom: 4px;
  }

  .date-display {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-muted);
  }

  .config-block {
    background: var(--bg-card);
    border: 1px solid var(--border-dim);
    border-radius: var(--radius-md);
    padding: 12px;
    font-family: var(--font-mono);
    font-size: 11px;
    line-height: 1.8;
  }
  .config-line { display: flex; justify-content: space-between; }
  .config-key  { color: var(--text-muted); }
  .config-val  { color: var(--text-mono); }

  .refresh-btn {
    width: 100%;
    margin-top: 8px;
    padding: 8px 12px;
    background: transparent;
    border: 1px solid var(--border-mid);
    border-radius: var(--radius-sm);
    color: var(--text-secondary);
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.05em;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  .refresh-btn:hover {
    background: var(--blue-dim);
    border-color: var(--border-bright);
    color: var(--text-primary);
  }

  .sidebar-footer {
    margin-top: auto;
    padding: 16px 20px;
    border-top: 1px solid var(--border-dim);
  }
  .version-tag {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-muted);
    text-align: center;
  }

  /* ── MAIN ── */
  .main-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 40px 48px;
    max-width: 960px;
  }

  .page-header { margin-bottom: 36px; }

  .page-title {
    font-size: 36px;
    font-weight: 800;
    letter-spacing: -1px;
    color: var(--text-primary);
    line-height: 1.1;
    margin-bottom: 6px;
  }
  .page-title span {
    background: linear-gradient(90deg, var(--cyan) 0%, var(--blue) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .page-subtitle {
    font-size: 14px;
    color: var(--text-muted);
    font-family: var(--font-mono);
    letter-spacing: 0.04em;
  }

  /* ── SEARCH BOX ── */
  .search-container { position: relative; margin-bottom: 28px; }

  .search-box {
    width: 100%;
    background: var(--bg-panel);
    border: 1px solid var(--border-mid);
    border-radius: var(--radius-xl);
    display: flex;
    align-items: center;
    transition: border-color 0.2s, box-shadow 0.2s;
    overflow: hidden;
  }
  .search-box:focus-within {
    border-color: var(--cyan);
    box-shadow: 0 0 0 3px var(--cyan-glow), 0 0 40px var(--cyan-glow);
  }

  .search-icon-wrap {
    padding: 0 14px 0 20px;
    color: var(--text-muted);
    flex-shrink: 0;
    display: flex;
    align-items: center;
  }

  .search-input {
    flex: 1;
    background: transparent;
    border: none;
    outline: none;
    padding: 18px 0;
    font-family: var(--font-display);
    font-size: 15px;
    color: var(--text-primary);
    min-width: 0;
  }
  .search-input::placeholder { color: var(--text-muted); }

  .search-btn {
    flex-shrink: 0;
    margin: 6px 6px 6px 0;
    padding: 11px 22px;
    background: linear-gradient(135deg, var(--cyan) 0%, var(--blue) 100%);
    border: none;
    border-radius: calc(var(--radius-xl) - 4px);
    color: #050810;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 13px;
    letter-spacing: 0.03em;
    cursor: pointer;
    transition: opacity 0.2s, transform 0.15s;
    white-space: nowrap;
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .search-btn:hover { opacity: 0.88; }
  .search-btn:active { transform: scale(0.97); }
  .search-btn:disabled { opacity: 0.4; cursor: not-allowed; }

  /* ── STATUS BAR ── */
  .status-bar {
    background: var(--bg-panel);
    border: 1px solid var(--border-dim);
    border-radius: var(--radius-md);
    padding: 12px 16px;
    margin-bottom: 28px;
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--font-mono);
    font-size: 12px;
    animation: slideDown 0.3s ease;
  }
  @keyframes slideDown {
    from { opacity: 0; transform: translateY(-8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .status-bar.processing { border-color:rgba(34,211,238,.3);  background:rgba(34,211,238,.04);  color:var(--cyan);  }
  .status-bar.success    { border-color:rgba(16,217,160,.3);  background:rgba(16,217,160,.04);  color:var(--green); }
  .status-bar.error      { border-color:rgba(244,63,94,.3);   background:rgba(244,63,94,.04);   color:var(--red);   }
  .status-bar.warning    { border-color:rgba(245,158,11,.3);  background:rgba(245,158,11,.04);  color:var(--amber); }

  /* ── RESULTS ── */
  .results-grid {
    display: grid;
    grid-template-columns: 1fr 340px;
    gap: 20px;
    animation: fadeIn 0.4s ease;
  }
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .result-panel {
    background: var(--bg-panel);
    border: 1px solid var(--border-dim);
    border-radius: var(--radius-lg);
    overflow: hidden;
  }

  .panel-header {
    padding: 14px 20px;
    border-bottom: 1px solid var(--border-dim);
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--bg-card);
  }
  .panel-header-icon { color: var(--cyan); display: flex; align-items: center; }
  .panel-header-title {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-secondary);
    font-family: var(--font-mono);
  }
  .panel-header-badge {
    margin-left: auto;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-muted);
    background: var(--bg-panel);
    border: 1px solid var(--border-dim);
    border-radius: 12px;
    padding: 2px 9px;
  }

  .answer-body {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 180px;
  }

  .answer-section-label {
    font-family: var(--font-mono);
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--text-muted);
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .final-answer-box {
    padding: 18px 18px 17px;
    border-radius: 16px;
    border: 1px solid rgba(34, 211, 238, 0.22);
    background: linear-gradient(135deg, rgba(34, 211, 238, 0.12), rgba(59, 130, 246, 0.08));
    color: var(--text-primary);
    font-size: 16px;
    line-height: 1.65;
    font-weight: 700;
    letter-spacing: -0.01em;
    box-shadow: 0 0 0 1px rgba(34, 211, 238, 0.04) inset;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .explanation-box {
    padding: 16px 18px;
    border-radius: 14px;
    border: 1px solid var(--border-dim);
    background: rgba(255, 255, 255, 0.02);
    color: var(--text-primary);
    font-size: 14px;
    line-height: 1.8;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .answer-footer {
    padding: 12px 24px;
    border-top: 1px solid var(--border-dim);
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-muted);
    display: flex;
    align-items: center;
    gap: 7px;
  }

  /* ── SOURCES ── */
  .sources-body {
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .source-card {
    background: var(--bg-card);
    border: 1px solid var(--border-dim);
    border-radius: var(--radius-md);
    padding: 10px 13px;
    text-decoration: none;
    transition: border-color 0.2s, background 0.2s;
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }
  .source-card:hover {
    border-color: var(--border-bright);
    background: var(--bg-hover);
  }

  .source-card-icon {
    color: var(--blue);
    flex-shrink: 0;
    margin-top: 1px;
    opacity: 0.7;
    transition: opacity 0.2s;
  }
  .source-card:hover .source-card-icon { opacity: 1; }

  .source-card-body { min-width: 0; }

  .source-index {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-muted);
    margin-bottom: 3px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .source-index-bar {
    display: block;
    width: 14px;
    height: 2px;
    background: var(--cyan);
    border-radius: 1px;
    flex-shrink: 0;
  }

  .source-url {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--blue);
    word-break: break-all;
    line-height: 1.4;
  }

  /* ── METRICS ── */
  .metrics-strip {
    padding: 12px;
    border-top: 1px solid var(--border-dim);
    background: var(--bg-card);
  }
  .metric-item {
    display: flex;
    align-items: center;
    gap: 8px;
    justify-content: space-between;
    padding: 6px 2px;
  }
  .metric-item + .metric-item { border-top: 1px solid var(--border-dim); }
  .metric-label-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .metric-label-wrap svg { opacity: 0.6; }
  .metric-value {
    font-family: var(--font-mono);
    font-size: 15px;
    font-weight: 700;
    color: var(--cyan);
  }

  /* ── EMPTY STATE ── */
  .empty-state {
    text-align: center;
    padding: 64px 24px;
    color: var(--text-muted);
  }
  .empty-icon {
    display: flex;
    justify-content: center;
    margin-bottom: 16px;
    opacity: 0.2;
    color: var(--cyan);
  }
  .empty-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text-secondary);
    margin-bottom: 8px;
  }
  .empty-desc {
    font-size: 13px;
    font-family: var(--font-mono);
    color: var(--text-muted);
    line-height: 1.6;
  }

  /* ── SCANLINE ── */
  .scanline-overlay {
    position: fixed;
    inset: 0;
    background: repeating-linear-gradient(
      to bottom,
      transparent 0px, transparent 3px,
      rgba(0,0,0,0.03) 3px, rgba(0,0,0,0.03) 4px
    );
    pointer-events: none;
    z-index: 9999;
  }

  /* ── FOOTER ── */
  .footer {
    margin-top: auto;
    padding-top: 40px;
    padding-bottom: 8px;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-muted);
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .footer-divider { flex: 1; height: 1px; background: var(--border-dim); }

  @media (max-width: 900px) {
    .results-grid { grid-template-columns: 1fr; }
    .main-content { padding: 24px 20px; }
    .sidebar { width: 220px; }
  }
`;

/* ─── Hooks ─── */
function useLiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/* ─── StatusBadge ─── */
function StatusBadge({ status }) {
  const map = {
    online:   { label: "Online",   icon: <Wifi size={12} className="pulse-anim" /> },
    offline:  { label: "Offline",  icon: <WifiOff size={12} /> },
    checking: { label: "Checking", icon: <Loader size={12} className="spin-anim" /> },
  };
  const { label, icon } = map[status] || map.checking;
  return (
    <span className={`status-badge ${status}`}>
      {icon}
      {label}
    </span>
  );
}

/* ─── Sidebar ─── */
function Sidebar({ systemData, systemLoading, onRefresh }) {
  const now = useLiveClock();
  const whoogleStatus = systemLoading ? "checking" : (systemData?.services?.whoogle_search || "offline");
  const backendStatus = systemLoading ? "checking" : (systemData?.services?.backend_api || "offline");
  const config = systemData?.configuration || {};
  const [spinning, setSpinning] = useState(false);

  const handleRefresh = () => {
    setSpinning(true);
    onRefresh();
    setTimeout(() => setSpinning(false), 700);
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-mark">
          <div className="logo-icon">
            <Zap size={16} strokeWidth={2.5} />
          </div>
          <span className="logo-text">FreshQuery</span>
        </div>
        <div className="logo-tagline">// LIVE RAG ENGINE v2.0</div>
      </div>

      {/* Clock */}
      <div className="sidebar-section">
        <div className="sidebar-label">
          <Clock size={11} />
          System Clock
        </div>
        <div className="time-display">
          {now.toLocaleTimeString("en-US", { hour12: false })}
        </div>
        <div className="date-display">
          {now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
        </div>
      </div>

      {/* Service Status */}
      <div className="sidebar-section">
        <div className="sidebar-label">
          <Activity size={11} />
          Service Status
        </div>
        <div className="status-row">
          <span className="status-service">Whoogle Search</span>
          <StatusBadge status={whoogleStatus} />
        </div>
        <div className="status-row">
          <span className="status-service">Backend API</span>
          <StatusBadge status={backendStatus} />
        </div>
        <button className="refresh-btn" onClick={handleRefresh}>
          <RefreshCw size={12} className={spinning ? "spin-anim" : ""} />
          REFRESH STATUS
        </button>
      </div>

      {/* Config */}
      <div className="sidebar-section">
        <div className="sidebar-label">
          <SlidersHorizontal size={11} />
          Configuration
        </div>
        <div className="config-block">
          <div className="config-line"><span className="config-key">model</span><span className="config-val">{config.model || "--"}</span></div>
          <div className="config-line"><span className="config-key">memory</span><span className="config-val">{config.memory || "--"}</span></div>
          <div className="config-line"><span className="config-key">policy</span><span className="config-val">{config.policy || "--"}</span></div>
          <div className="config-line"><span className="config-key">arch</span><span className="config-val">{config.arch || "--"}</span></div>
        </div>
      </div>

      <div className="sidebar-footer">
        <div className="version-tag">FreshQuery · Ephemeral RAG · Local-First</div>
      </div>
    </aside>
  );
}

/* ─── StatusBar ─── */
function StatusBar({ state, message }) {
  if (!state) return null;
  const icons = {
    processing: <Loader size={14} className="spin-anim" />,
    success:    <CheckCircle size={14} />,
    error:      <XCircle size={14} />,
    warning:    <AlertTriangle size={14} />,
  };
  return (
    <div className={`status-bar ${state}`}>
      {icons[state]}
      <span>{message}</span>
    </div>
  );
}

/* ─── SourceCard ─── */
function SourceCard({ url, index }) {
  const displayUrl = url.length > 52 ? url.slice(0, 52) + "…" : url;
  return (
    <a className="source-card" href={url} target="_blank" rel="noreferrer">
      <ExternalLink size={13} className="source-card-icon" />
      <div className="source-card-body">
        <div className="source-index">
          <span className="source-index-bar" />
          SRC_{String(index + 1).padStart(2, "0")}
        </div>
        <div className="source-url">{displayUrl}</div>
      </div>
    </a>
  );
}

/* ─── Main App ─── */
export default function FreshQuery() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusState, setStatusState] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [result, setResult] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [systemData, setSystemData] = useState(null);
  const [systemLoading, setSystemLoading] = useState(true);
  const [elapsed, setElapsed] = useState(null);
  const inputRef = useRef(null);

  const fetchSystemMetadata = async () => {
    setSystemLoading(true);
    try {
      const response = await fetch(SYSTEM_ENDPOINT, { signal: AbortSignal.timeout(4000) });
      if (!response.ok) {
        setSystemData(null);
        return null;
      }
      const data = await response.json();
      setSystemData(data);
      return data;
    } catch {
      setSystemData(null);
      return null;
    } finally {
      setSystemLoading(false);
    }
  };

  useEffect(() => {
    fetchSystemMetadata();
  }, [refreshTrigger]);

  const handleSearch = async () => {
    if (!query.trim()) {
      setStatusState("warning");
      setStatusMsg("Please enter a query before executing.");
      return;
    }

    const system = await fetchSystemMetadata();
    const backendStatus = system?.services?.backend_api || "offline";
    const whoogleStatus = system?.services?.whoogle_search || "offline";

    if (backendStatus !== "online") {
      setStatusState("error");
      setStatusMsg("Backend API is offline. Please start app.py before querying.");
      return;
    }
    if (whoogleStatus !== "online") {
      setStatusState("error");
      setStatusMsg("Whoogle Search is offline. Please start the Whoogle service before querying.");
      return;
    }

    setLoading(true);
    setResult({ final_answer: "", explanation: "", sources: [] });
    setStatusState("processing");
    setStatusMsg("Crawling web sources and preparing the final answer…");
    const t0 = Date.now();

    try {
      const response = await fetch(
        `${API_BASE}/ask?query=${encodeURIComponent(query)}`,
        { signal: AbortSignal.timeout(300_000) }
      );
      const secs = ((Date.now() - t0) / 1000).toFixed(1);
      setElapsed(secs);

      if (response.ok) {
        const data = await response.json();
        setResult(data);
        setStatusState("success");
        setStatusMsg(`Query resolved in ${secs}s · ${(data.sources || []).length} sources grounded`);
      } else {
        const txt = await response.text();
        setStatusState("error");
        setStatusMsg(`Engine error: ${txt}`);
      }
    } catch (err) {
      const secs = ((Date.now() - t0) / 1000).toFixed(1);
      setElapsed(secs);
      if (err.name === "TimeoutError") {
        setStatusState("error");
        setStatusMsg("Request timed out. Live crawling multiple sites can exceed 2 minutes.");
      } else {
        setStatusState("error");
        setStatusMsg(`Unexpected failure: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !loading) handleSearch();
  };

  return (
    <>
      <style>{styles}</style>
      <div className="scanline-overlay" />
      <div className="app-shell">
        <Sidebar
          systemData={systemData}
          systemLoading={systemLoading}
          onRefresh={() => setRefreshTrigger(n => n + 1)}
        />

        <div className="main-content">
          <div className="page-header">
            <div className="page-title">
              Live <span>Web-Grounded</span> QA
            </div>
            <div className="page-subtitle">
              // real-time crawl · ephemeral rag · majority consensus
            </div>
          </div>

          {/* Search */}
          <div className="search-container">
            <div className="search-box">
              <div className="search-icon-wrap">
                <Search size={18} />
              </div>
              <input
                ref={inputRef}
                className="search-input"
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a time-sensitive or factual question…"
                disabled={loading}
              />
              <button
                className="search-btn"
                onClick={handleSearch}
                disabled={loading || !query.trim()}
              >
                {loading
                  ? <><Loader size={13} className="spin-anim" /> Processing</>
                  : <><Play size={13} strokeWidth={2.5} /> Execute</>
                }
              </button>
            </div>
          </div>

          {/* Status bar */}
          {(statusState || loading) && (
            <StatusBar state={statusState} message={statusMsg} />
          )}

          {/* Results */}
          {result ? (
            <div className="results-grid">
              {/* Answer panel */}
              <div className="result-panel">
                <div className="panel-header">
                  <span className="panel-header-icon">
                    <BrainCircuit size={15} />
                  </span>
                  <span className="panel-header-title">Generated Answer</span>
                  <span className="panel-header-badge">{loading ? "RUNNING" : `${elapsed}s`}</span>
                </div>
                <div className="answer-body">
                  <div className="answer-section-label">Exact Final Answer</div>
                  <div className="final-answer-box">
                    {result.final_answer || result.answer || (loading ? "Generating the final answer…" : "No answer was returned.")}
                  </div>
                  <div className="answer-section-label">Explanation</div>
                  <div className="explanation-box">
                    {result.explanation || (loading ? "Fetching grounded context and preparing the explanation…" : "No explanation was returned.")}
                  </div>
                </div>
                <div className="answer-footer">
                  <Globe size={12} />
                  FreshQuery identified {(result.sources || []).length} distinct perspectives for this response.
                </div>
              </div>

              {/* Sources panel */}
              <div className="result-panel" style={{ display: "flex", flexDirection: "column" }}>
                <div className="panel-header">
                  <span className="panel-header-icon">
                    <Link2 size={15} />
                  </span>
                  <span className="panel-header-title">Grounding Sources</span>
                  <span className="panel-header-badge">{(result.sources || []).length} srcs</span>
                </div>

                {result.sources && result.sources.length > 0 ? (
                  <div className="sources-body">
                    {result.sources.map((url, i) => (
                      <SourceCard key={i} url={url} index={i} />
                    ))}
                  </div>
                ) : (
                  <div style={{ padding: "20px", fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--text-muted)", textAlign: "center" }}>
                    {loading ? "Grounded sources will appear when the stream completes." : "No citations extracted for this response."}
                  </div>
                )}

                <div className="metrics-strip">
                  <div className="metric-item">
                    <span className="metric-label-wrap">
                      <Timer size={12} />
                      Response Latency
                    </span>
                    <span className="metric-value">{elapsed}s</span>
                  </div>
                  <div className="metric-item">
                    <span className="metric-label-wrap">
                      <Database size={12} />
                      Sources Grounded
                    </span>
                    <span className="metric-value">{(result.sources || []).length}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : !loading && !statusState && (
            <div className="empty-state">
              <div className="empty-icon">
                <Globe size={52} strokeWidth={1} />
              </div>
              <div className="empty-title">Ready to Query</div>
              <div className="empty-desc">
                Enter a time-sensitive or factual question above.<br />
                FreshQuery will crawl live sources and ground a response.
              </div>
            </div>
          )}

          <div className="footer">
            <div className="footer-divider" />
            <span>FreshQuery v2.0 · Ephemeral RAG · Local-First Architecture</span>
          </div>
        </div>
      </div>
    </>
  );
}
