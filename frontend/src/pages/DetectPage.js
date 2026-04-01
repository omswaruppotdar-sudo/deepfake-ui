// src/pages/DetectPage.js
import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { detect } from '../services/api';
import RadarChart from '../components/detection/RadarChart';
import FrameGrid  from '../components/detection/FrameGrid';
import ConfBar    from '../components/detection/ConfBar';

const ACCEPTED = {
  'image/jpeg':[],'image/png':[],'image/webp':[],
  'video/mp4':[],'video/avi':[],'video/quicktime':[],
};

// ── Scanning animation overlay ─────────────────────────────────────────────
function ScanOverlay({ stage, progress }) {
  const stages = [
    { id: 0, label: 'UPLOADING', icon: '⬆' },
    { id: 1, label: 'EXTRACTING FRAMES', icon: '◈' },
    { id: 2, label: 'FACE DETECTION', icon: '◉' },
    { id: 3, label: 'MODEL INFERENCE', icon: '⬡' },
    { id: 4, label: 'AGGREGATING', icon: '⊕' },
  ];
  return (
    <div className="glass-bright bracket" style={{
      padding: 40, textAlign: 'center', position: 'relative',
      animation: 'fadeIn 0.3s ease',
    }}>
      {/* Radar */}
      <div style={{ position: 'relative', width: 120, height: 120, margin: '0 auto 28px' }}>
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '50%',
          border: '1px solid rgba(0,245,255,0.15)',
        }} />
        <div style={{
          position: 'absolute', inset: 8, borderRadius: '50%',
          border: '1px solid rgba(0,245,255,0.1)',
        }} />
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '50%',
          background: 'conic-gradient(from 0deg, transparent 0deg, rgba(0,245,255,0.3) 60deg, transparent 60deg)',
          animation: 'radar 1.5s linear infinite',
        }} />
        <div style={{
          position: 'absolute', inset: '50%', width: 2, height: '50%',
          transformOrigin: '0 0', background: 'var(--cyan)',
          boxShadow: '0 0 6px var(--cyan)',
          animation: 'radar 1.5s linear infinite',
        }} />
        <div style={{
          position: 'absolute', inset: 0, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          fontSize: 28, animation: 'glow-pulse 1.5s ease infinite',
        }}>🛡️</div>
      </div>

      <div className="font-orb" style={{ fontSize: 13, color: '#00f5ff', letterSpacing: '0.12em', marginBottom: 6 }}>
        ANALYSING MEDIA
      </div>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 24 }}>
        {stages[Math.min(stage, stages.length-1)].label}
      </div>

      {/* Progress bar */}
      <div style={{ height: 3, background: 'rgba(0,245,255,0.08)', borderRadius: 99, marginBottom: 24, overflow: 'hidden' }}>
        <div className="shimmer" style={{
          height: '100%', borderRadius: 99,
          width: `${Math.max(8, progress)}%`,
          transition: 'width 0.3s ease',
        }} />
      </div>

      {/* Stage indicators */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
        {stages.map(s => (
          <div key={s.id} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 10, fontFamily: 'Orbitron',
            color: stage >= s.id ? '#00f5ff' : '#334155',
            letterSpacing: '0.06em',
            transition: 'color 0.3s',
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: '50%',
              background: stage > s.id ? '#00ff88' : stage === s.id ? '#00f5ff' : '#334155',
              boxShadow: stage === s.id ? '0 0 8px #00f5ff' : 'none',
              transition: 'all 0.3s',
            }} />
            {s.label}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Drop zone ──────────────────────────────────────────────────────────────
function DropZone({ onFile }) {
  const onDrop = useCallback(accepted => {
    if (accepted[0]) onFile(accepted[0]);
  }, [onFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: ACCEPTED, maxFiles: 1, maxSize: 200*1024*1024,
    onDropRejected: (r) => toast.error(r[0]?.errors[0]?.message || 'File rejected'),
  });

  return (
    <div {...getRootProps()} className={`scanner-wrap ${isDragActive ? 'border-cyan' : ''}`} style={{
      background: isDragActive ? 'rgba(0,245,255,0.04)' : 'rgba(6,13,31,0.6)',
      border: `2px dashed ${isDragActive ? '#00c8d4' : 'rgba(0,245,255,0.15)'}`,
      borderRadius: 20, padding: '60px 40px', textAlign: 'center',
      cursor: 'pointer', transition: 'all 0.3s',
      boxShadow: isDragActive ? '0 0 40px rgba(0,245,255,0.1)' : 'none',
    }}>
      <input {...getInputProps()} />

      <div style={{ fontSize: 52, marginBottom: 20, filter: isDragActive ? 'drop-shadow(0 0 16px #00f5ff)' : 'none', transition: 'filter 0.3s' }}>
        {isDragActive ? '📂' : '🎬'}
      </div>

      <div className="font-orb" style={{ fontSize: 16, color: '#00f5ff', letterSpacing: '0.1em', marginBottom: 8 }}>
        {isDragActive ? 'RELEASE TO SCAN' : 'DROP MEDIA TO ANALYSE'}
      </div>
      <div style={{ fontSize: 13, color: '#475569', marginBottom: 24 }}>
        Drag & drop or click to browse · Max 200 MB
      </div>

      {/* Supported formats */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        {['JPG','PNG','WebP','MP4','AVI','MOV'].map(f => (
          <span key={f} className="hud-badge hud-badge-cyan" style={{ fontSize: 10 }}>.{f.toLowerCase()}</span>
        ))}
      </div>

      {/* Corner decorations */}
      {[
        { top: 12, left: 12, borderWidth: '2px 0 0 2px' },
        { top: 12, right: 12, borderWidth: '2px 2px 0 0' },
        { bottom: 12, left: 12, borderWidth: '0 0 2px 2px' },
        { bottom: 12, right: 12, borderWidth: '0 2px 2px 0' },
      ].map((s, i) => (
        <div key={i} style={{
          position: 'absolute', width: 20, height: 20,
          borderColor: 'rgba(0,245,255,0.4)', borderStyle: 'solid',
          ...s,
        }} />
      ))}
    </div>
  );
}

// ── File preview card ──────────────────────────────────────────────────────
function FileCard({ file, onRemove }) {
  const isVid = file.type.startsWith('video/');
  const url   = URL.createObjectURL(file);
  return (
    <div className="glass-bright" style={{ overflow: 'hidden', borderRadius: 16 }}>
      {isVid
        ? <video src={url} controls style={{ width: '100%', maxHeight: 280, display: 'block', background: '#000' }} />
        : <img src={url} alt="preview" style={{ width: '100%', maxHeight: 280, objectFit: 'contain', display: 'block', background: '#060d1f' }} />
      }
      <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 500 }}>{file.name}</div>
          <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
            {(file.size/1024/1024).toFixed(2)} MB · {isVid ? 'Video' : 'Image'}
          </div>
        </div>
        <button onClick={onRemove} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: 18, padding: 4 }}>✕</button>
      </div>
    </div>
  );
}

// ── Result verdict ─────────────────────────────────────────────────────────
function Verdict({ result }) {
  const isFake = result.label === 'FAKE';
  const [count, setCount] = useState(0);

  useEffect(() => {
    const target = result.confidence;
    const step = target / 50;
    let cur = 0;
    const t = setInterval(() => {
      cur = Math.min(cur + step, target);
      setCount(Math.round(cur));
      if (cur >= target) clearInterval(t);
    }, 20);
    return () => clearInterval(t);
  }, [result.confidence]);

  return (
    <div className="fade-up" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20 }}>

      {/* Main verdict hero */}
      <div style={{
        padding: '40px 32px', borderRadius: 20, textAlign: 'center', position: 'relative', overflow: 'hidden',
        background: isFake
          ? 'radial-gradient(ellipse at center, rgba(255,45,85,0.08) 0%, rgba(3,7,18,0.95) 70%)'
          : 'radial-gradient(ellipse at center, rgba(0,255,136,0.08) 0%, rgba(3,7,18,0.95) 70%)',
        border: `1px solid ${isFake ? 'rgba(255,45,85,0.3)' : 'rgba(0,255,136,0.3)'}`,
        boxShadow: isFake ? '0 0 60px rgba(255,45,85,0.12)' : '0 0 60px rgba(0,255,136,0.12)',
      }}>
        {/* Animated background rings */}
        {[1,2,3].map(i => (
          <div key={i} style={{
            position: 'absolute', borderRadius: '50%',
            border: `1px solid ${isFake ? 'rgba(255,45,85,' : 'rgba(0,255,136,'}${0.08/i})`,
            width: `${80+i*80}px`, height: `${80+i*80}px`,
            top: '50%', left: '50%',
            transform: 'translate(-50%,-50%)',
            animation: `glow-pulse ${1.5+i*0.5}s ease infinite`,
          }} />
        ))}

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: 56, marginBottom: 12 }}>{isFake ? '⛔' : '✅'}</div>
          <div className={`font-orb ${isFake ? 'glow-fake' : 'glow-real'}`} style={{
            fontSize: 48, fontWeight: 900, letterSpacing: '0.06em',
            color: isFake ? '#ff2d55' : '#00ff88', marginBottom: 8,
          }}>
            {result.label}
          </div>
          <div style={{ fontSize: 14, color: '#64748b', marginBottom: 24, fontFamily: 'JetBrains Mono' }}>
            {result.explanation}
          </div>
          <div style={{ fontSize: 48, fontFamily: 'Orbitron', fontWeight: 700, color: isFake ? '#ff2d55' : '#00ff88' }}>
            {count}<span style={{ fontSize: 24 }}>%</span>
          </div>
          <div style={{ fontSize: 11, letterSpacing: '0.12em', color: '#475569', marginTop: 4 }}>CONFIDENCE SCORE</div>
          <div style={{ marginTop: 20, maxWidth: 320, margin: '20px auto 0' }}>
            <ConfBar confidence={result.confidence} isFake={isFake} />
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
        {[
          { label: 'FAKE PROBABILITY', value: `${(result.fake_probability ?? 0).toFixed(1)}`, color: isFake ? '#ff2d55' : '#00ff88' },
          { label: 'FRAMES ANALYSED', value: result.frames_analyzed, color: '#00f5ff' },
          { label: 'FACES DETECTED',  value: result.faces_detected, color: '#a855f7' },
          { label: 'PROCESS TIME',    value: `${(result.processing_ms ?? 0).toFixed(0)}ms`, color: '#ffb700' },
        ].map(s => (
          <div key={s.label} className="stat-tile" style={{ textAlign: 'center' }}>
            <div className="font-orb" style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 9, letterSpacing: '0.12em', color: '#475569', marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Model + video info */}
      <div style={{
        padding: '10px 16px', borderRadius: 10,
        background: 'rgba(10,22,40,0.6)', border: '1px solid rgba(0,245,255,0.08)',
        display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', fontSize: 12,
      }}>
        <span className="hud-badge hud-badge-cyan">{result.model_mode}</span>
        {result.video_meta?.duration_s && (
          <span style={{ color: '#475569' }}>Duration: <span style={{ color: '#94a3b8' }}>{result.video_meta.duration_s}s</span></span>
        )}
        {result.video_meta?.resolution && (
          <span style={{ color: '#475569' }}>Resolution: <span style={{ color: '#94a3b8' }}>{result.video_meta.resolution}</span></span>
        )}
        <span style={{ color: '#475569', fontFamily: 'JetBrains Mono', fontSize: 11 }}>
          ID: <span style={{ color: '#475569' }}>{(result.uid || "UNKNOWN").slice(0,8).toUpperCase()}</span>
        </span>
      </div>

      {/* Signal radar */}
      {result.signals && Object.keys(result.signals).length > 0 && (
        <RadarChart signals={result.signals} />
      )}

      {/* Frame gallery */}
      {result.frame_results?.length > 0 && (
        <FrameGrid frames={result.frame_results} />
      )}
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────
const STAGES = [0,1,2,3,4];
const STAGE_DUR = 1800; // ms per stage

export default function DetectPage() {
  const [file, setFile]       = useState(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage]     = useState(0);
  const [progress, setProgress] = useState(0);
  const [result, setResult]   = useState(null);

  const handleFile = f => { setFile(f); setResult(null); };
  const handleReset = () => { setFile(null); setResult(null); setProgress(0); setStage(0); };

  const handleAnalyse = async () => {
    if (!file) return;
    setLoading(true); setStage(0); setProgress(0);

    // Advance stages automatically
    let s = 0;
    const stageTimer = setInterval(() => {
      s = Math.min(s+1, 4);
      setStage(s);
    }, STAGE_DUR);

    try {
      const { data } = await detect(file, pct => { setProgress(pct); if (pct > 5) setStage(1); });
      clearInterval(stageTimer);
      setStage(4);
      await new Promise(r => setTimeout(r, 400));
      setResult(data);
    } catch (err) {
      clearInterval(stageTimer);
      const msg = err.response?.data?.detail || err.message || 'Analysis failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '40px 20px' }}>

      {/* Hero header */}
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <div className="hud-badge hud-badge-cyan" style={{ marginBottom: 16, fontSize: 10 }}>
          ◈ FORENSIC AI DETECTION SYSTEM
        </div>
        <h1 className="font-orb grad-cyan" style={{ fontSize: 'clamp(28px,5vw,52px)', fontWeight: 900, letterSpacing: '0.04em', marginBottom: 12 }}>
          DEEPSHIELD
        </h1>
        <p style={{ color: '#475569', fontSize: 14, maxWidth: 480, margin: '0 auto', lineHeight: 1.7 }}>
          Upload an image or video. Our AI forensic engine analyses facial patterns, frequency artifacts, and 12 signal channels to detect manipulation.
        </p>
      </div>

      {/* Main content */}
      {result ? (
        <div>
          <Verdict result={result} />
          <button onClick={handleReset} className="btn btn-ghost" style={{ width: '100%', marginTop: 20 }}>
            ← SCAN ANOTHER FILE
          </button>
        </div>
      ) : loading ? (
        <ScanOverlay stage={stage} progress={progress} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {!file ? <DropZone onFile={handleFile} /> : <FileCard file={file} onRemove={handleReset} />}
          {file && (
            <button onClick={handleAnalyse} className="btn btn-primary btn-lg pulse-cyan" style={{ width: '100%' }}>
              ⬡ INITIATE FORENSIC SCAN
            </button>
          )}

          {/* Feature pills */}
          {!file && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 8 }}>
              {[
                { icon: '◉', label: 'MTCNN Face Detection', desc: 'Precise facial extraction' },
                { icon: '⬡', label: 'EfficientNet-B4', desc: 'Your trained model' },
                { icon: '◈', label: '12 Signal Analysis', desc: 'Forensic fallback engine' },
              ].map(f => (
                <div key={f.label} className="stat-tile" style={{ textAlign: 'center', padding: 16 }}>
                  <div style={{ fontSize: 20, marginBottom: 8, color: '#00f5ff' }}>{f.icon}</div>
                  <div style={{ fontSize: 10, fontFamily: 'Orbitron', color: '#00c8d4', letterSpacing: '0.06em', marginBottom: 4 }}>{f.label}</div>
                  <div style={{ fontSize: 11, color: '#475569' }}>{f.desc}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
