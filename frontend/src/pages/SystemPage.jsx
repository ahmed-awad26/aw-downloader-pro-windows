import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../store/index.js'
import { Card, CardHeader, CardTitle, CardBody, Button, Badge, Spinner } from '../components/UI.jsx'

function InfoTile({ label, value, color, span }) {
  return (
    <div style={{
      background: 'var(--surface2)', border: '1px solid var(--border2)',
      borderRadius: 8, padding: '10px 14px',
      gridColumn: span ? '1/-1' : undefined,
    }}>
      <div style={{ fontSize: '.6rem', fontWeight: 800, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '.09em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: '.82rem', color: color || 'var(--text)', fontFamily: 'var(--mono)', wordBreak: 'break-all', lineHeight: 1.4 }}>{value || '—'}</div>
    </div>
  )
}

export default function SystemPage() {
  const { system, loadSystem, addNotification } = useStore()
  const [classifying, setClassifying] = useState(false)
  const [classResults, setClassResults] = useState(null)

  useEffect(() => {
    loadSystem()
    const iv = setInterval(loadSystem, 15000)
    return () => clearInterval(iv)
  }, [])

  const handleClassify = async (apply = false) => {
    setClassifying(true)
    setClassResults(null)
    try {
      await fetch(`/api/classifier/scan?apply=${apply}`, { method: 'POST' })
      addNotification({ type: 'info', title: 'Classifier started', message: 'Scanning files in background…', duration: 3000 })
    } catch(e) {
      addNotification({ type: 'error', title: 'Classifier failed', message: e.message })
    }
    setClassifying(false)
  }

  if (!system) return <div style={{ textAlign: 'center', padding: 48 }}><Spinner /></div>

  const s = system

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Web URL banner */}
      <motion.div
        initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
        style={{
          background: 'linear-gradient(135deg, rgba(59,130,246,.15), rgba(139,92,246,.15))',
          border: '1px solid rgba(59,130,246,.3)',
          borderRadius: 'var(--r)', padding: '16px 20px',
          display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: '1.4rem' }}>🌐</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '.72rem', color: 'var(--text3)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 4 }}>
            Open Web UI from any device on the same WiFi
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent2)', fontFamily: 'var(--mono)' }}>
            {s.web_url}
          </div>
        </div>
        <Button variant="primary" size="sm"
          onClick={() => { navigator.clipboard.writeText(s.web_url); addNotification({ type: 'success', title: 'Copied!' }) }}>
          📋 Copy
        </Button>
      </motion.div>

      {/* System Info */}
      <Card>
        <CardHeader>
          <CardTitle icon="ℹ">System Info</CardTitle>
          <Button size="xs" variant="ghost" onClick={loadSystem} style={{ marginLeft: 'auto' }}>↻</Button>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <InfoTile label="yt-dlp" value={s.ytdlp} color={s.ytdlp !== 'not found' ? 'var(--green2)' : 'var(--red2)'} />
            <InfoTile label="ffmpeg" value={s.ffmpeg?.split('\n')[0]?.split(' ').slice(0,3).join(' ')}
                      color={s.ffmpeg !== 'not found' ? 'var(--green2)' : 'var(--red2)'} />
            <InfoTile label="Python" value={s.python} color={s.python !== 'not found' ? 'var(--green2)' : 'var(--red2)'} />
            <InfoTile label="Local IP" value={s.ip} color="var(--cyan2)" />
            <InfoTile label="Web Port" value={s.settings?.web_port || 8765} color="var(--accent2)" />
            <InfoTile label="Disk Used" value={s.disk_used} color="var(--yellow2)" />
            <InfoTile label="Active Jobs" value={s.active_jobs} color="var(--accent2)" />
            <InfoTile label="Total Jobs" value={s.total_jobs} />
            <InfoTile label="Download Root" value={s.download_root} color="var(--text2)" span />
          </div>
        </CardBody>
      </Card>

      {/* AI Classifier */}
      <Card>
        <CardHeader><CardTitle icon="🧠">AI File Classifier</CardTitle></CardHeader>
        <CardBody>
          <div style={{ fontSize: '.82rem', color: 'var(--text2)', lineHeight: 1.6, marginBottom: 14 }}>
            Scans downloaded files that are not yet organized into platform folders (YouTube/Facebook/etc.)
            and identifies the original video, channel and playlist using yt-dlp search.
            Files are then moved into the correct folder structure automatically.
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button variant="purple" size="sm" loading={classifying}
              onClick={() => handleClassify(false)} icon="🔍">
              Scan Only (Preview)
            </Button>
            <Button variant="primary" size="sm" loading={classifying}
              onClick={() => handleClassify(true)} icon="🧠">
              Scan & Auto-Organize
            </Button>
          </div>

          {classifying && (
            <motion.div initial={{opacity:0}} animate={{opacity:1}}
              style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10, fontSize: '.8rem', color: 'var(--text3)' }}>
              <Spinner size={14} />
              Analyzing files… this may take a while
            </motion.div>
          )}

          {classResults?.length > 0 && (
            <motion.div initial={{opacity:0}} animate={{opacity:1}}
              style={{ marginTop: 14 }}>
              <div style={{ fontWeight: 700, marginBottom: 8, fontSize: '.82rem' }}>
                {classResults.length} files identified:
              </div>
              {classResults.map((r, i) => (
                <div key={i} style={{
                  padding: '8px 10px', marginBottom: 6,
                  background: 'var(--surface2)', border: '1px solid var(--border2)',
                  borderRadius: 6, fontSize: '.75rem',
                }}>
                  <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>{r.file}</div>
                  <div style={{ color: 'var(--accent2)' }}>→ {r.to}</div>
                  {r.channel && <div style={{ color: 'var(--text3)', marginTop: 2 }}>📺 {r.channel} {r.playlist ? `/ 📋 ${r.playlist}` : ''}</div>}
                </div>
              ))}
            </motion.div>
          )}
        </CardBody>
      </Card>

    </div>
  )
}
