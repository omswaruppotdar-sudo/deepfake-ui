// src/components/detection/RadarChart.js
import React, { useEffect, useRef } from 'react';

const SIGNAL_LABELS = {
  laplacian:'Sharpness', frequency:'Frequency', noise:'PRNU Noise',
  checkerboard:'Checkerboard', texture:'Texture', eye:'Eye Region',
  color:'Color', gradient:'Gradient', boundary:'Boundary',
  symmetry:'Symmetry', skin:'Skin', compression:'Compression',
  neural:'Neural Score',
};

function SignalBar({ name, value, index }) {
  const pct = Math.round(Math.min(value * 100, 100));
  const color = pct > 60 ? '#ff2d55' : pct > 35 ? '#ffb700' : '#00ff88';
  const flag  = pct > 60 ? '▲' : pct > 35 ? '◆' : '▼';

  return (
    <div style={{
      animation: `fadeUp 0.3s ease forwards`,
      animationDelay: `${index * 35}ms`,
      opacity: 0,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <span style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'JetBrains Mono' }}>
          {SIGNAL_LABELS[name] || name}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 9, color }}>{ flag }</span>
          <span style={{ fontSize: 11, fontFamily: 'Orbitron', fontWeight: 600, color, minWidth: 34, textAlign: 'right' }}>
            {pct}%
          </span>
        </div>
      </div>
      <div style={{ height: 4, background: 'rgba(255,255,255,0.05)', borderRadius: 99, overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct}%`,
          background: color,
          boxShadow: `0 0 8px ${color}60`,
          borderRadius: 99,
          transition: 'width 0.8s cubic-bezier(0.34,1.56,0.64,1)',
        }} />
      </div>
    </div>
  );
}

export default function RadarChart({ signals }) {
  const entries = Object.entries(signals);
  const avg = entries.reduce((a,[,v]) => a+v, 0) / (entries.length||1);
  const avgPct = Math.round(avg*100);

  return (
    <div className="glass-bright" style={{ borderRadius: 16, overflow: 'hidden' }}>
      <div style={{
        padding: '14px 20px', borderBottom: '1px solid rgba(0,245,255,0.08)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 14, color: '#00f5ff' }}>◈</span>
          <span className="font-orb" style={{ fontSize: 11, color: '#e2e8f0', letterSpacing: '0.1em' }}>FORENSIC SIGNAL BREAKDOWN</span>
          <span className="hud-badge hud-badge-cyan" style={{ fontSize: 9 }}>{entries.length} signals</span>
        </div>
        <div className="font-orb" style={{
          fontSize: 13, fontWeight: 700,
          color: avgPct > 50 ? '#ff2d55' : avgPct > 30 ? '#ffb700' : '#00ff88',
        }}>avg {avgPct}%</div>
      </div>
      <div style={{ padding: '16px 20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px' }}>
        {entries.map(([k,v],i) => <SignalBar key={k} name={k} value={v} index={i} />)}
      </div>
      <div style={{
        padding: '10px 20px', borderTop: '1px solid rgba(0,245,255,0.06)',
        display: 'flex', gap: 16, fontSize: 10, color: '#334155', fontFamily: 'JetBrains Mono',
      }}>
        <span>▼ LOW &lt;35%</span>
        <span>◆ MODERATE 35–60%</span>
        <span>▲ HIGH &gt;60%</span>
      </div>
    </div>
  );
}
