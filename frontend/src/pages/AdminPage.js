// src/pages/AdminPage.js
import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { getStats, getHistory, deleteRec, healthCheck } from '../services/api';

function StatCard({ icon, label, value, color, sub }) {
  return (
    <div className="stat-tile" style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 22, marginBottom: 10, color: color || '#00f5ff' }}>{icon}</div>
      <div className="font-orb" style={{ fontSize: 28, fontWeight: 700, color: color || '#e2e8f0' }}>{value}</div>
      <div style={{ fontSize: 9, letterSpacing: '0.12em', color: '#475569', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: '#334155', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function ApiKeyGate({ onAuth }) {
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    healthCheck().then(r => setHealth(r.data)).catch(() => setHealth({ status: 'error' }));
  }, []);

  const handleLogin = async () => {
    if (!key.trim()) return toast.error('Enter admin key');
    setLoading(true);
    try {
      await getStats(key);
      onAuth(key);
      toast.success('Admin access granted');
    } catch (err) {
      if (err.response?.status === 403) toast.error('Invalid admin key');
      else toast.error('Cannot connect to API');
    } finally {
      setLoading(false);
    }
  };

  const isOk = health?.status === 'ok';

  return (
    <div style={{ maxWidth: 420, margin: '80px auto', padding: '0 20px' }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div style={{ fontSize: 52, marginBottom: 16 }}>◉</div>
        <h1 className="font-orb" style={{ fontSize: 24, color: '#e2e8f0', letterSpacing: '0.1em', marginBottom: 8 }}>
          ADMIN ACCESS
        </h1>
        <p style={{ fontSize: 13, color: '#475569' }}>Enter your admin key to access platform controls</p>
      </div>

      <div className="glass-bright" style={{ padding: 32, borderRadius: 20 }}>
        {/* API Status */}
        {health && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24,
            padding: '10px 14px', borderRadius: 10,
            background: isOk ? 'rgba(0,255,136,0.06)' : 'rgba(255,45,85,0.06)',
            border: `1px solid ${isOk ? 'rgba(0,255,136,0.2)' : 'rgba(255,45,85,0.2)'}`,
          }}>
            <div style={{
              width: 8, height: 8, borderRadius: '50%',
              background: isOk ? '#00ff88' : '#ff2d55',
              boxShadow: `0 0 8px ${isOk ? '#00ff88' : '#ff2d55'}`,
            }} />
            <span style={{ fontSize: 11, fontFamily: 'Orbitron', color: isOk ? '#00ff88' : '#ff2d55', letterSpacing: '0.08em' }}>
              API {isOk ? 'ONLINE' : 'OFFLINE'}
            </span>
            {health.mode && (
              <span className="hud-badge hud-badge-cyan" style={{ marginLeft: 'auto', fontSize: 9 }}>
                {health.mode.toUpperCase()}
              </span>
            )}
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 9, fontFamily: 'Orbitron', color: '#475569', letterSpacing: '0.1em', display: 'block', marginBottom: 8 }}>
            ADMIN API KEY
          </label>
          <input
            type="password"
            value={key}
            onChange={e => setKey(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
            placeholder="Enter admin key…"
            className="input"
          />
          <div style={{ fontSize: 10, color: '#334155', marginTop: 6 }}>
            Default: <span style={{ fontFamily: 'JetBrains Mono', color: '#475569' }}>change-me-in-production</span>
          </div>
        </div>

        <button
          onClick={handleLogin}
          disabled={loading}
          className="btn btn-primary"
          style={{ width: '100%' }}
        >
          {loading ? '◉ AUTHENTICATING…' : '◉ ACCESS ADMIN PANEL'}
        </button>
      </div>
    </div>
  );
}

function DistBar({ fakeCount, total }) {
  const fakePct = total ? Math.round(fakeCount / total * 100) : 0;
  return (
    <div className="glass-bright" style={{ borderRadius: 14, padding: 20 }}>
      <div className="font-orb" style={{ fontSize: 10, color: '#475569', letterSpacing: '0.1em', marginBottom: 12 }}>
        DETECTION DISTRIBUTION
      </div>
      <div style={{ display: 'flex', height: 12, borderRadius: 99, overflow: 'hidden', marginBottom: 10 }}>
        <div style={{
          width: `${fakePct}%`, background: 'linear-gradient(90deg,#7f1d1d,#ff2d55)',
          transition: 'width 0.8s ease',
        }} />
        <div style={{ flex: 1, background: 'linear-gradient(90deg,#14532d,#00ff88)' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontFamily: 'Orbitron' }}>
        <span style={{ color: '#ff2d55' }}>⛔ FAKE {fakePct}%</span>
        <span style={{ color: '#00ff88' }}>✅ REAL {100 - fakePct}%</span>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [apiKey, setApiKey]   = useState('');
  const [authed, setAuthed]   = useState(false);
  const [stats, setStats]     = useState(null);
  const [records, setRecords] = useState([]);
  const [deleting, setDeleting] = useState(null);
  const [tab, setTab]         = useState('overview');

  const handleAuth = async (key) => {
    setApiKey(key);
    setAuthed(true);
    try {
      const [sRes, rRes] = await Promise.all([getStats(key), getHistory({ limit: 50 })]);
      setStats(sRes.data);
      setRecords(rRes.data);
    } catch { toast.error('Failed to load data'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    setDeleting(id);
    try {
      await deleteRec(id, apiKey);
      setRecords(r => r.filter(x => x.id !== id));
      toast.success('Record deleted');
    } catch { toast.error('Delete failed'); }
    finally { setDeleting(null); }
  };

  if (!authed) return <ApiKeyGate onAuth={handleAuth} />;

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div className="hud-badge hud-badge-cyan" style={{ marginBottom: 8, fontSize: 9 }}>◉ ADMIN PANEL</div>
          <h1 className="font-orb" style={{ fontSize: 24, color: '#e2e8f0', letterSpacing: '0.06em' }}>PLATFORM DASHBOARD</h1>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="hud-badge hud-badge-cyan" style={{ fontSize: 9 }}>AUTHENTICATED</span>
          <button onClick={() => setAuthed(false)} className="btn btn-ghost btn-sm" style={{ fontSize: 10, fontFamily: 'Orbitron' }}>
            SIGN OUT
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'rgba(10,22,40,0.6)', borderRadius: 12, padding: 4, width: 'fit-content' }}>
        {['overview', 'records'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={tab === t ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} style={{ fontSize: 10, fontFamily: 'Orbitron', letterSpacing: '0.08em' }}>
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {tab === 'overview' && stats && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Stat grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            <StatCard icon="◈" label="TOTAL SCANS"     value={stats.total}             color="#00f5ff" />
            <StatCard icon="⛔" label="FAKES DETECTED" value={stats.fake}              color="#ff2d55" sub={`${stats.real} real`} />
            <StatCard icon="⚡" label="AVG PROCESS"    value={`${stats.avg_ms.toFixed(0)}ms`} color="#ffb700" />
            <StatCard icon="◉" label="AVG CONFIDENCE" value={`${stats.avg_confidence.toFixed(1)}%`} color="#a855f7" />
            <StatCard icon="🖼️" label="IMAGES"        value={stats.images}            color="#00c8d4" />
            <StatCard icon="🎬" label="VIDEOS"         value={stats.videos}            color="#7c3aed" />
          </div>

          <DistBar fakeCount={stats.fake} total={stats.total} />

          {/* API docs */}
          <div className="glass-bright" style={{ borderRadius: 14, padding: 20 }}>
            <div className="font-orb" style={{ fontSize: 10, color: '#475569', letterSpacing: '0.1em', marginBottom: 14 }}>API REFERENCE</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { method: 'GET',    path: '/health',       note: 'Status check' },
                { method: 'POST',   path: '/api/predict',  note: 'Detect deepfake (multipart file)' },
                { method: 'GET',    path: '/api/history',  note: '?page=1&limit=20&label=FAKE' },
                { method: 'GET',    path: '/api/stats',    note: 'Requires X-Api-Key header' },
                { method: 'DELETE', path: '/api/history/{id}', note: 'Requires X-Api-Key header' },
              ].map(r => (
                <div key={r.path} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 12 }}>
                  <span style={{
                    fontFamily: 'JetBrains Mono', fontSize: 10, padding: '2px 8px', borderRadius: 6, minWidth: 52, textAlign: 'center',
                    background: r.method === 'GET' ? 'rgba(0,255,136,0.1)' : r.method === 'POST' ? 'rgba(0,245,255,0.1)' : 'rgba(255,45,85,0.1)',
                    color: r.method === 'GET' ? '#00ff88' : r.method === 'POST' ? '#00f5ff' : '#ff2d55',
                    border: `1px solid ${r.method === 'GET' ? 'rgba(0,255,136,0.25)' : r.method === 'POST' ? 'rgba(0,245,255,0.25)' : 'rgba(255,45,85,0.25)'}`,
                  }}>{r.method}</span>
                  <span style={{ fontFamily: 'JetBrains Mono', color: '#94a3b8', fontSize: 12 }}>{r.path}</span>
                  <span style={{ color: '#334155', fontSize: 11 }}>{r.note}</span>
                </div>
              ))}
            </div>
            <a href="http://localhost:8000/docs" target="_blank" rel="noopener noreferrer"
              style={{ display: 'inline-flex', marginTop: 14, fontSize: 11, color: '#00f5ff', textDecoration: 'none', fontFamily: 'Orbitron', letterSpacing: '0.06em' }}>
              SWAGGER DOCS →
            </a>
          </div>
        </div>
      )}

      {/* Records tab */}
      {tab === 'records' && (
        <div className="glass-bright" style={{ borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(0,245,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="font-orb" style={{ fontSize: 11, letterSpacing: '0.1em' }}>RECENT DETECTIONS ({records.length})</span>
            <span style={{ fontSize: 10, color: '#334155', fontFamily: 'Orbitron' }}>CLICK 🗑 TO DELETE</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(0,245,255,0.08)' }}>
                  {['FILE', 'RESULT', 'CONFIDENCE', 'TYPE', 'MODEL', 'ACTION'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 9, fontFamily: 'Orbitron', color: '#334155', letterSpacing: '0.1em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.map(r => {
                  const isFake = r.label === 'FAKE';
                  const col = isFake ? '#ff2d55' : '#00ff88';
                  return (
                    <tr key={r.id} style={{ borderBottom: '1px solid rgba(0,245,255,0.04)' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,245,255,0.02)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontSize: 13, color: '#e2e8f0', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.filename}</div>
                        <div style={{ fontSize: 10, color: '#334155', fontFamily: 'JetBrains Mono' }}>{r.uid.slice(0, 8).toUpperCase()}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className="hud-badge" style={{ fontSize: 9, background: `${col}15`, color: col, border: `1px solid ${col}40` }}>
                          {isFake ? '⛔' : '✅'} {r.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ fontSize: 12, fontFamily: 'Orbitron', color: col }}>{r.confidence.toFixed(1)}%</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className="hud-badge hud-badge-cyan" style={{ fontSize: 9 }}>{r.file_type}</span>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 10, color: '#475569', maxWidth: 140 }}>
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9 }}>
                          {r.model_mode?.includes('Neural') ? '🧠 Neural' : '◈ Forensic'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <button
                          onClick={() => handleDelete(r.id)}
                          disabled={deleting === r.id}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, opacity: deleting === r.id ? 0.4 : 1, color: '#475569', transition: 'color 0.2s' }}
                          onMouseEnter={e => e.currentTarget.style.color = '#ff2d55'}
                          onMouseLeave={e => e.currentTarget.style.color = '#475569'}
                        >
                          {deleting === r.id ? '…' : '🗑'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
