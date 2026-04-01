// src/components/detection/ConfBar.js
import React, { useEffect, useState } from 'react';

export default function ConfBar({ confidence, isFake }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(confidence), 120); return () => clearTimeout(t); }, [confidence]);
  const grad = isFake
    ? 'linear-gradient(90deg,#7f1d1d,#ff2d55)'
    : 'linear-gradient(90deg,#14532d,#00ff88)';
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#475569', fontFamily: 'Orbitron', marginBottom: 6 }}>
        <span>0%</span><span>50%</span><span>100%</span>
      </div>
      <div style={{ height: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden', position: 'relative' }}>
        {/* Threshold marker */}
        <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.2)' }} />
        <div style={{
          height: '100%', width: `${w}%`,
          background: grad,
          boxShadow: isFake ? '0 0 12px rgba(255,45,85,0.6)' : '0 0 12px rgba(0,255,136,0.6)',
          borderRadius: 99,
          transition: 'width 0.8s cubic-bezier(0.34,1.56,0.64,1)',
        }} />
      </div>
      <div style={{ textAlign: 'right', fontSize: 10, color: '#475569', marginTop: 4 }}>
        {confidence >= 85 ? 'HIGH CONFIDENCE' : confidence >= 65 ? 'MODERATE' : 'LOW CONFIDENCE'}
      </div>
    </div>
  );
}
