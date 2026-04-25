import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store/index.js'

const NAV = [
  { id: 'download', icon: '⬇', label: 'Download' },
  { id: 'jobs',     icon: '⚡', label: 'Jobs'     },
  { id: 'library',  icon: '📁', label: 'Library'  },
  { id: 'settings', icon: '⚙', label: 'Settings'  },
  { id: 'termux',   icon: '🖥', label: 'Termux'   },
  { id: 'system',   icon: 'ℹ', label: 'System'    },
]

export default function Layout({ page, setPage, children }) {
  const { wsConnected, system, jobs, notifications } = useStore()
  const [mobileOpen, setMobileOpen] = useState(false)

  const activeJobs = jobs.filter(j => j.status === 'running' || j.status === 'queued').length

  return (
    <div style={{
      display: 'flex', minHeight: '100vh', position: 'relative', zIndex: 10,
    }}>
      {/* ── Sidebar ── */}
      <aside style={{
        width: 200,
        background: 'rgba(8,12,20,.85)',
        backdropFilter: 'blur(20px)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 100,
        transition: 'transform .25s',
      }}
        className="sidebar"
      >
        {/* Logo */}
        <div style={{
          padding: '18px 16px 14px',
          borderBottom: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 9,
              background: 'linear-gradient(135deg, var(--accent), var(--purple))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1rem', boxShadow: 'var(--glow-blue)',
            }}>⬇</div>
            <div>
              <div style={{ fontFamily: 'var(--sans)', fontWeight: 800, fontSize: '.95rem', color: '#fff', lineHeight: 1.1 }}>
                AW Downloader
              </div>
              <div style={{ fontSize: '.62rem', color: 'var(--text3)', fontFamily: 'var(--mono)' }}>Pro v5.1 · Win</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV.map(n => {
            const active = page === n.id
            return (
              <button
                key={n.id}
                onClick={() => { setPage(n.id); setMobileOpen(false) }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 10px', borderRadius: 8,
                  background: active ? 'rgba(59,130,246,.15)' : 'transparent',
                  border: active ? '1px solid rgba(59,130,246,.3)' : '1px solid transparent',
                  color: active ? 'var(--accent2)' : 'var(--text3)',
                  fontSize: '.83rem', fontWeight: active ? 700 : 500,
                  cursor: 'pointer', width: '100%', textAlign: 'left',
                  transition: 'all .15s', fontFamily: 'var(--sans)',
                  position: 'relative',
                }}
              >
                <span style={{ fontSize: '1rem', width: 18, textAlign: 'center' }}>{n.icon}</span>
                <span>{n.label}</span>
                {n.id === 'jobs' && activeJobs > 0 && (
                  <span style={{
                    marginLeft: 'auto',
                    background: 'var(--accent)', color: '#fff',
                    borderRadius: 20, padding: '1px 7px',
                    fontSize: '.6rem', fontWeight: 800,
                    boxShadow: 'var(--glow-blue)',
                  }}>{activeJobs}</span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Status bar */}
        <div style={{
          padding: '10px 14px',
          borderTop: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column', gap: 6,
        }}>
          <StatusDot ok={wsConnected} label={wsConnected ? 'Live' : 'Offline'} />
          {system && (
            <div style={{ fontSize: '.65rem', color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
              {system.ip}:{system.settings?.web_port || 8765}
            </div>
          )}
          {system && (
            <div style={{ fontSize: '.65rem', color: 'var(--text3)' }}>
              💾 {system.disk_used}
            </div>
          )}
        </div>
      </aside>

      {/* ── Main content ── */}
      <main style={{
        marginLeft: 200,
        flex: 1,
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Top bar */}
        <header style={{
          height: 50,
          background: 'rgba(8,12,20,.8)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center',
          padding: '0 20px', gap: 12,
          position: 'sticky', top: 0, zIndex: 50,
        }}>
          <span style={{ fontWeight: 700, fontSize: '.9rem', color: 'var(--text2)' }}>
            {NAV.find(n => n.id === page)?.icon}{' '}
            {NAV.find(n => n.id === page)?.label}
          </span>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
            {system && (
              <span style={{ fontSize: '.7rem', color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
                yt-dlp {system.ytdlp}
              </span>
            )}
            <StatusDot ok={wsConnected} label={wsConnected ? 'Connected' : 'Reconnecting…'} />
          </div>
        </header>

        {/* Page content */}
        <div style={{ flex: 1, padding: '20px', maxWidth: 900, width: '100%', margin: '0 auto' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: .2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <style>{`
        @media (max-width: 640px) {
          .sidebar { transform: translateX(-100%); }
          .sidebar.open { transform: none; }
          main { margin-left: 0 !important; }
        }
      `}</style>
    </div>
  )
}

function StatusDot({ ok, label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <span style={{
        width: 7, height: 7, borderRadius: '50%',
        background: ok ? 'var(--green)' : 'var(--red)',
        boxShadow: ok ? '0 0 6px var(--green)' : 'none',
        display: 'inline-block',
      }} />
      <span style={{ fontSize: '.68rem', color: 'var(--text3)' }}>{label}</span>
    </div>
  )
}
