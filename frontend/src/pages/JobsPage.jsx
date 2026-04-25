import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store/index.js'
import { Card, CardHeader, CardTitle, CardBody, Button, Badge, ProgressBar, Empty } from '../components/UI.jsx'

const STATUS_META = {
  queued:    { color: 'yellow', label: 'QUEUED',    pulse: true  },
  running:   { color: 'blue',   label: 'RUNNING',   pulse: false },
  done:      { color: 'green',  label: 'DONE',      pulse: false },
  error:     { color: 'red',    label: 'ERROR',      pulse: false },
  cancelled: { color: 'gray',   label: 'CANCELLED', pulse: false },
}

function fmtTime(s) {
  if (!s) return '—'
  const e = Math.round(s)
  if (e < 60) return e + 's'
  if (e < 3600) return `${Math.floor(e/60)}m ${e%60}s`
  return `${Math.floor(e/3600)}h ${Math.floor((e%3600)/60)}m`
}

function JobCard({ job }) {
  const { cancelJob, getJobLog, addNotification } = useStore()
  const [logOpen, setLogOpen]   = useState(false)
  const [logLines, setLogLines] = useState([])
  const [dismissed, setDismissed] = useState(false)

  const meta = STATUS_META[job.status] || STATUS_META.queued
  const isActive = job.status === 'running' || job.status === 'queued'
  const pct = Math.min(100, Math.round(job.progress || 0))
  const barColor = job.status === 'done' ? 'green' : job.status === 'error' ? 'red' : 'blue'

  useEffect(() => {
    let interval
    if (logOpen) {
      const fetch = async () => {
        const lines = await getJobLog(job.id)
        setLogLines(lines)
      }
      fetch()
      if (isActive) interval = setInterval(fetch, 1500)
    }
    return () => clearInterval(interval)
  }, [logOpen, isActive, job.id])

  const handleCancel = async () => {
    await cancelJob(job.id)
    addNotification({ type: 'info', title: 'Job cancelled' })
  }

  if (dismissed) return null

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
      style={{
        background: 'var(--surface)',
        border: `1px solid ${isActive ? 'var(--border2)' : 'var(--border)'}`,
        borderRadius: 'var(--r)',
        padding: 14,
        marginBottom: 10,
        boxShadow: isActive ? 'var(--glow-blue)' : 'none',
        transition: 'box-shadow .3s',
      }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontWeight: 700, fontSize: '.85rem', color: 'var(--text)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            maxWidth: '100%',
          }}>
            {job.title || job.current_file || `${job.url_type} download`}
          </div>
          <div style={{
            fontSize: '.7rem', color: 'var(--text3)', marginTop: 2,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {job.url}
          </div>
        </div>
        <Badge color={meta.color} pulse={meta.pulse}>{meta.label}</Badge>
      </div>

      {/* Progress */}
      <ProgressBar value={pct} color={barColor} height={4} />

      {/* Stats row */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 12,
        fontSize: '.7rem', color: 'var(--text3)', margin: '8px 0',
      }}>
        <span><b style={{ color: 'var(--text)' }}>{pct}%</b></span>
        <span>↓ <b style={{ color: 'var(--green2)' }}>{job.downloaded || 0}</b></span>
        <span>↷ <b style={{ color: 'var(--text2)' }}>{job.skipped || 0}</b></span>
        {job.errors > 0 && <span>✘ <b style={{ color: 'var(--red2)' }}>{job.errors}</b></span>}
        {job.speed && job.speed !== '--' && <span>⚡ <b style={{ color: 'var(--accent2)' }}>{job.speed}</b></span>}
        {job.eta && job.eta !== '--' && <span>ETA <b style={{ color: 'var(--text2)' }}>{job.eta}</b></span>}
        <span>⏱ <b style={{ color: 'var(--text2)' }}>{fmtTime(job.elapsed)}</b></span>
        {job.quality && <span>Q: <b style={{ color: 'var(--purple2)' }}>{job.quality}</b></span>}
      </div>

      {/* Current file */}
      {job.current_file && (
        <div style={{
          fontSize: '.72rem', color: 'var(--text3)', fontFamily: 'var(--mono)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          marginBottom: 8, padding: '4px 8px',
          background: 'var(--surface2)', borderRadius: 4,
        }}>
          📄 {job.current_file}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        {isActive && (
          <Button size="xs" variant="danger" onClick={handleCancel}>✕ Cancel</Button>
        )}
        <Button size="xs" variant="ghost" onClick={() => setLogOpen(!logOpen)}>
          {logOpen ? '▲' : '▼'} Log
        </Button>
        {!isActive && (
          <Button size="xs" variant="ghost" onClick={() => setDismissed(true)}>✕ Dismiss</Button>
        )}
        {job.out_dir && (
          <span style={{ marginLeft: 'auto', fontSize: '.67rem', color: 'var(--text3)' }}
                className="truncate">
            📁 {job.out_dir.split('/').slice(-2).join('/')}
          </span>
        )}
      </div>

      {/* Log box */}
      <AnimatePresence>
        {logOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden', marginTop: 8 }}
          >
            <div style={{
              background: 'rgba(4,5,10,.9)',
              border: '1px solid var(--border)',
              borderRadius: 6, padding: '10px 12px',
              fontFamily: 'var(--mono)', fontSize: '.67rem',
              maxHeight: 180, overflowY: 'auto',
              lineHeight: 1.6, color: 'var(--text3)',
            }}>
              {logLines.length === 0
                ? <span style={{ opacity: .4 }}>(no output yet)</span>
                : logLines.map((l, i) => (
                  <div key={i} style={{
                    color: /^ERROR/i.test(l) ? 'var(--red2)'
                         : /100%|Done|complete/i.test(l) ? 'var(--green2)'
                         : /^\[download\]/.test(l) ? 'var(--accent3)'
                         : /^\[ffmpeg\]|\[Merger\]/.test(l) ? 'var(--yellow2)'
                         : 'var(--text3)',
                  }}>{l}</div>
                ))
              }
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function JobsPage() {
  const { jobs, loadJobs } = useStore()

  useEffect(() => {
    loadJobs()
    const iv = setInterval(loadJobs, 3000)
    return () => clearInterval(iv)
  }, [])

  const active = jobs.filter(j => j.status === 'running' || j.status === 'queued')
  const done   = jobs.filter(j => j.status !== 'running' && j.status !== 'queued')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Stats row */}
      <div style={{
        display: 'flex', gap: 10, flexWrap: 'wrap',
      }}>
        {[
          { label: 'Active',    value: active.length, color: 'var(--accent2)' },
          { label: 'Completed', value: jobs.filter(j=>j.status==='done').length, color: 'var(--green2)' },
          { label: 'Errors',    value: jobs.filter(j=>j.status==='error').length, color: 'var(--red2)' },
          { label: 'Total',     value: jobs.length, color: 'var(--text2)' },
        ].map(s => (
          <div key={s.label} style={{
            flex: 1, minWidth: 90,
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--r)', padding: '10px 14px',
          }}>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '.7rem', color: 'var(--text3)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Active jobs */}
      <Card>
        <CardHeader><CardTitle icon="⚡">Active Downloads</CardTitle></CardHeader>
        <CardBody>
          <AnimatePresence>
            {active.length === 0
              ? <Empty icon="🌀" title="No active downloads" subtitle="Start a download from the Download tab" />
              : active.map(j => <JobCard key={j.id} job={j} />)
            }
          </AnimatePresence>
        </CardBody>
      </Card>

      {/* Completed / recent */}
      {done.length > 0 && (
        <Card>
          <CardHeader><CardTitle icon="✓">Recent</CardTitle></CardHeader>
          <CardBody>
            <AnimatePresence>
              {done.slice(0, 20).map(j => <JobCard key={j.id} job={j} />)}
            </AnimatePresence>
          </CardBody>
        </Card>
      )}
    </div>
  )
}
