// src/components/detection/FrameGrid.js
import React, { useState } from 'react';

function FrameCard({ frame, onClick }) {
  const isFake = frame.label === 'FAKE';
  const col = isFake ? '#ff2d55' : '#00ff88';
  return (
    <button onClick={onClick} style={{
      background: 'none', border: `1px solid ${col}30`, borderRadius: 12,
      overflow: 'hidden', cursor: 'pointer', padding: 0, position: 'relative',
      transition: 'all 0.2s', display: 'block', width: '100%',
    }}
    onMouseEnter={e => { e.currentTarget.style.borderColor = col; e.currentTarget.style.boxShadow = `0 0 16px ${col}30`; }}
    onMouseLeave={e => { e.currentTarget.style.borderColor = col + '30'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div style={{ aspectRatio: '1', background: '#060d1f', overflow: 'hidden' }}>
        {frame.face_b64
          ? <img src={`data:image/jpeg;base64,${frame.face_b64}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#334155', fontSize: 24 }}>◈</div>
        }
      </div>
      {/* Label bar */}
      <div style={{
        background: isFake ? 'rgba(255,45,85,0.15)' : 'rgba(0,255,136,0.12)',
        padding: '6px 8px', textAlign: 'center',
      }}>
        <span className="font-orb" style={{ fontSize: 9, color: col, letterSpacing: '0.08em' }}>
          {isFake ? '⛔' : '✅'} F{frame.index+1} · {frame.confidence?.toFixed(0)}%
        </span>
      </div>
      {/* Fake prob badge */}
      <div style={{
        position: 'absolute', top: 6, right: 6,
        background: 'rgba(3,7,18,0.85)', borderRadius: 6,
        padding: '2px 6px', fontSize: 9, fontFamily: 'JetBrains Mono', color: col,
      }}>
        {frame.fake_probability?.toFixed(0)}%
      </div>
    </button>
  );
}

function Lightbox({ frame, onClose }) {
  if (!frame) return null;
  const isFake = frame.label === 'FAKE';
  const col = isFake ? '#ff2d55' : '#00ff88';
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }}>
      <div onClick={e => e.stopPropagation()} className="glass-bright" style={{
        maxWidth: 400, width: '100%', borderRadius: 20, overflow: 'hidden',
        border: `1px solid ${col}40`,
      }}>
        {frame.face_b64 && (
          <img src={`data:image/jpeg;base64,${frame.face_b64}`} alt="" style={{ width: '100%', display: 'block' }} />
        )}
        <div style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <span className="font-orb" style={{ fontSize: 18, color: col }}>{frame.label}</span>
            <span style={{ fontSize: 12, color: '#475569' }}>Frame #{frame.index+1}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
            {[
              { l: 'Confidence',   v: `${frame.confidence?.toFixed(1)}%`,     c: col },
              { l: 'Fake Prob',    v: `${frame.fake_probability?.toFixed(1)}%`, c: '#a855f7' },
            ].map(s => (
              <div key={s.l} style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
                <div className="font-orb" style={{ fontSize: 18, color: s.c }}>{s.v}</div>
                <div style={{ fontSize: 10, color: '#475569', marginTop: 2 }}>{s.l}</div>
              </div>
            ))}
          </div>
          {frame.signals && Object.keys(frame.signals).length > 0 && (
            <div style={{ fontSize: 11, color: '#475569', marginBottom: 12 }}>
              <div style={{ marginBottom: 6, fontFamily: 'Orbitron', fontSize: 9, letterSpacing: '0.1em' }}>TOP SIGNALS</div>
              {Object.entries(frame.signals).sort(([,a],[,b])=>b-a).slice(0,4).map(([k,v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: '#64748b', textTransform: 'capitalize' }}>{k}</span>
                  <span style={{ color: v>0.5?'#ff2d55':v>0.3?'#ffb700':'#00ff88', fontFamily:'JetBrains Mono' }}>
                    {Math.round(v*100)}%
                  </span>
                </div>
              ))}
            </div>
          )}
          <button onClick={onClose} className="btn btn-ghost" style={{ width: '100%', fontSize: 12 }}>CLOSE</button>
        </div>
      </div>
    </div>
  );
}

export default function FrameGrid({ frames }) {
  const [sel, setSel] = useState(null);
  if (!frames?.length) return null;
  const fakes = frames.filter(f => f.label==='FAKE').length;

  return (
    <div className="glass-bright" style={{ borderRadius: 16, overflow: 'hidden' }}>
      <div style={{
        padding: '14px 20px', borderBottom: '1px solid rgba(0,245,255,0.08)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: '#00f5ff' }}>⬡</span>
          <span className="font-orb" style={{ fontSize: 11, letterSpacing: '0.1em' }}>FRAME ANALYSIS</span>
          <span className="hud-badge hud-badge-cyan" style={{ fontSize: 9 }}>{frames.length} frames</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {fakes > 0 && <span className="hud-badge hud-badge-fake" style={{ fontSize: 9 }}>{fakes} fake</span>}
          {frames.length-fakes > 0 && <span className="hud-badge" style={{ fontSize:9, background:'rgba(0,255,136,0.1)', color:'#00ff88', border:'1px solid rgba(0,255,136,0.3)' }}>{frames.length-fakes} real</span>}
        </div>
      </div>
      <div style={{ padding: 16, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
        {frames.map((f,i) => <FrameCard key={i} frame={f} onClick={() => setSel(f)} />)}
      </div>
      <div style={{ padding: '8px 20px 12px', fontSize: 10, color: '#334155', fontFamily: 'JetBrains Mono' }}>
        CLICK FRAME FOR DETAILED SIGNAL ANALYSIS
      </div>
      <Lightbox frame={sel} onClose={() => setSel(null)} />
    </div>
  );
}
