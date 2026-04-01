// src/pages/HistoryPage.js
import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { getHistory } from '../services/api';

function Row({ item }) {
  const isFake = item.label === 'FAKE';
  const col = isFake ? '#ff2d55' : '#00ff88';
  return (
    <tr style={{ borderBottom: '1px solid rgba(0,245,255,0.05)', transition: 'background 0.15s' }}
      onMouseEnter={e => e.currentTarget.style.background='rgba(0,245,255,0.025)'}
      onMouseLeave={e => e.currentTarget.style.background='transparent'}
    >
      <td style={{ padding: '12px 16px' }}>
        <div style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 500, maxWidth: 180, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
          {item.filename}
        </div>
        <div style={{ fontSize: 10, color: '#334155', fontFamily:'JetBrains Mono', marginTop: 2 }}>
          {item.uid.slice(0,8).toUpperCase()}
        </div>
      </td>
      <td style={{ padding: '12px 16px' }}>
        <span className="hud-badge" style={{
          background: isFake ? 'rgba(255,45,85,0.1)' : 'rgba(0,255,136,0.1)',
          color: col, border: `1px solid ${col}40`, fontSize: 10,
        }}>
          {isFake ? '⛔' : '✅'} {item.label}
        </span>
      </td>
      <td style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 60, height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${item.confidence}%`, background: col, borderRadius:99 }} />
          </div>
          <span style={{ fontSize: 11, fontFamily:'Orbitron', color: col }}>{item.confidence.toFixed(1)}%</span>
        </div>
      </td>
      <td style={{ padding:'12px 16px' }}>
        <span className="hud-badge hud-badge-cyan" style={{ fontSize: 9 }}>{item.file_type}</span>
      </td>
      <td style={{ padding:'12px 16px', fontSize:11, color:'#475569', fontFamily:'JetBrains Mono' }}>
        {item.frames_analyzed}
      </td>
      <td style={{ padding:'12px 16px', fontSize:11, color:'#475569', fontFamily:'JetBrains Mono' }}>
        {item.processing_ms.toFixed(0)}ms
      </td>
      <td style={{ padding:'12px 16px', fontSize:11, color:'#334155' }}>
        {format(new Date(item.created_at), 'dd MMM HH:mm')}
      </td>
    </tr>
  );
}

export default function HistoryPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage]       = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [label, setLabel]     = useState('');
  const [ftype, setFtype]     = useState('');
  const LIMIT = 20;

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (label) params.label = label;
      if (ftype) params.file_type = ftype;
      const { data } = await getHistory(params);
      setRecords(data); setHasMore(data.length === LIMIT);
    } catch { toast.error('Failed to load history'); }
    finally { setLoading(false); }
  }, [page, label, ftype]);

  useEffect(() => { fetch(); }, [fetch]);

  const fakeCount = records.filter(r=>r.label==='FAKE').length;

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 20px' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom: 32, flexWrap:'wrap', gap: 16 }}>
        <div>
          <div className="hud-badge hud-badge-cyan" style={{ marginBottom: 8, fontSize: 9 }}>◈ DETECTION LOG</div>
          <h1 className="font-orb" style={{ fontSize: 24, color:'#e2e8f0', letterSpacing:'0.06em' }}>SCAN HISTORY</h1>
        </div>
        <a href="/" className="btn btn-cyan btn-sm">+ NEW SCAN</a>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:10, marginBottom:20, flexWrap:'wrap', alignItems:'center' }}>
        {[
          { val:label, set:v=>{setLabel(v);setPage(1);}, opts:[['','All Results'],['FAKE','Fake'],['REAL','Real']] },
          { val:ftype, set:v=>{setFtype(v);setPage(1);}, opts:[['','All Types'],['image','Images'],['video','Videos']] },
        ].map((f,i) => (
          <select key={i} value={f.val} onChange={e=>f.set(e.target.value)} className="input" style={{ width:'auto', paddingRight:12 }}>
            {f.opts.map(([v,l])=><option key={v} value={v}>{l}</option>)}
          </select>
        ))}
        <button onClick={fetch} className="btn btn-ghost btn-sm">↺ REFRESH</button>
        {records.length > 0 && (
          <div style={{ marginLeft:'auto', display:'flex', gap:10 }}>
            <span className="hud-badge hud-badge-fake" style={{ fontSize:9 }}>{fakeCount} FAKE</span>
            <span className="hud-badge" style={{ fontSize:9,background:'rgba(0,255,136,0.1)',color:'#00ff88',border:'1px solid rgba(0,255,136,0.3)' }}>{records.length-fakeCount} REAL</span>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="glass-bright" style={{ borderRadius:16, overflow:'hidden' }}>
        {loading ? (
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:60 }}>
            <div style={{ width:40,height:40,borderRadius:'50%',border:'2px solid rgba(0,245,255,0.1)',borderTopColor:'#00f5ff',animation:'spin 0.8s linear infinite' }} />
          </div>
        ) : records.length === 0 ? (
          <div style={{ textAlign:'center', padding:'60px 20px' }}>
            <div style={{ fontSize:48, marginBottom:16 }}>◈</div>
            <div className="font-orb" style={{ fontSize:14, color:'#475569', letterSpacing:'0.08em' }}>NO RECORDS FOUND</div>
            <a href="/" className="btn btn-primary btn-sm" style={{ marginTop:16, display:'inline-flex' }}>START SCANNING</a>
          </div>
        ) : (
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead>
                <tr style={{ borderBottom:'1px solid rgba(0,245,255,0.08)' }}>
                  {['FILE','RESULT','CONFIDENCE','TYPE','FRAMES','TIME','DATE'].map(h => (
                    <th key={h} style={{ padding:'10px 16px', textAlign:'left', fontSize:9, fontFamily:'Orbitron', color:'#334155', letterSpacing:'0.1em', fontWeight:600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>{records.map(r=><Row key={r.id} item={r} />)}</tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && records.length > 0 && (
          <div style={{ padding:'12px 16px', borderTop:'1px solid rgba(0,245,255,0.06)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontSize:10, color:'#334155', fontFamily:'Orbitron' }}>PAGE {page}</span>
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn btn-ghost btn-sm" style={{ fontSize:10, fontFamily:'Orbitron' }}>← PREV</button>
              <button onClick={()=>setPage(p=>p+1)} disabled={!hasMore} className="btn btn-ghost btn-sm" style={{ fontSize:10, fontFamily:'Orbitron' }}>NEXT →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
