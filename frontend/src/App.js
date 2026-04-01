// src/App.js
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { healthCheck } from './services/api';
import DetectPage   from './pages/DetectPage';
import HistoryPage  from './pages/HistoryPage';
import AdminPage    from './pages/AdminPage';

function NavItem({ to, label, icon }) {
  return (
    <NavLink to={to} className={({ isActive }) =>
      `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
       ${isActive
         ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/25'
         : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`
    }>
      <span style={{ fontSize: 14 }}>{icon}</span>
      <span className="font-mono hidden sm:block" style={{ fontSize: 11, letterSpacing: '0.08em' }}>{label}</span>
    </NavLink>
  );
}

export default function App() {
  const [apiOk, setApiOk] = useState(null);

  useEffect(() => {
    healthCheck().then(() => setApiOk(true)).catch(() => setApiOk(false));
  }, []);

  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{
        style: { background: '#0a1628', color: '#e2e8f0', border: '1px solid rgba(0,245,255,0.15)', fontFamily: 'Inter, sans-serif' },
        success: { iconTheme: { primary: '#00ff88', secondary: '#000' } },
        error:   { iconTheme: { primary: '#ff2d55', secondary: '#000' } },
      }} />

      {/* Navbar */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(3,7,18,0.92)',
        borderBottom: '1px solid rgba(0,245,255,0.08)',
        backdropFilter: 'blur(20px)',
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg,#7c3aed,#00c8d4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 20px rgba(124,58,237,0.4)',
              fontSize: 16,
            }}>🛡️</div>
            <div>
              <div className="font-orb" style={{ fontSize: 15, fontWeight: 700, color: '#00f5ff', letterSpacing: '0.1em' }}>DEEPSHIELD</div>
              <div style={{ fontSize: 9, color: '#64748b', letterSpacing: '0.15em', fontFamily: 'Orbitron', marginTop: -2 }}>FORENSIC AI v2.0</div>
            </div>
          </div>

          {/* Nav links */}
          <div style={{ display: 'flex', gap: 4 }}>
            <NavItem to="/"        icon="⬡" label="DETECT"  />
            <NavItem to="/history" icon="◈" label="HISTORY" />
            <NavItem to="/admin"   icon="◉" label="ADMIN"   />
          </div>

          {/* Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 7, height: 7, borderRadius: '50%',
              background: apiOk === true ? '#00ff88' : apiOk === false ? '#ff2d55' : '#ffb700',
              boxShadow: apiOk === true ? '0 0 8px #00ff88' : apiOk === false ? '0 0 8px #ff2d55' : '0 0 8px #ffb700',
            }} />
            <span style={{ fontSize: 10, fontFamily: 'Orbitron', color: '#64748b', letterSpacing: '0.1em' }}>
              {apiOk === true ? 'ONLINE' : apiOk === false ? 'OFFLINE' : 'CONNECTING'}
            </span>
          </div>
        </div>
      </nav>

      {/* Routes */}
      <Routes>
        <Route path="/"        element={<DetectPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/admin"   element={<AdminPage />} />
      </Routes>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid rgba(0,245,255,0.06)',
        textAlign: 'center', padding: '16px 20px',
        fontSize: 11, color: '#334155',
        fontFamily: 'Orbitron', letterSpacing: '0.08em',
      }}>
        DEEPSHIELD FORENSIC AI · RESEARCH USE ONLY · {new Date().getFullYear()}
      </footer>
    </BrowserRouter>
  );
}
