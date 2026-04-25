import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store/index.js'
import { Card, CardHeader, CardTitle, CardBody, Button, Badge, Field, Spinner, Empty } from '../components/UI.jsx'

export default function WindowsPage() {
  const { windowsInfo, windowsTools, loadWindows, installTool, runScript, addNotification } = useStore()
  const [activeTab, setActiveTab]   = useState('tools')
  const [scriptText, setScriptText] = useState('')
  const [scriptLang, setScriptLang] = useState('powershell')
  const [scriptOut, setScriptOut]   = useState(null)
  const [running, setRunning]       = useState({})
  const [pkgList, setPkgList]       = useState(null)
  const [pkgSearch, setPkgSearch]   = useState('')
  const [envData, setEnvData]       = useState(null)
  const [newEnv, setNewEnv]         = useState({ key: '', value: '' })
  const [driveInfo, setDriveInfo]   = useState(null)
  const [startupInfo, setStartupInfo] = useState(null)

  useEffect(() => { loadWindows() }, [])

  useEffect(() => {
    if (activeTab === 'packages' && !pkgList) {
      fetch('/api/windows/packages').then(r => r.json()).then(d => setPkgList(d.packages || []))
    }
    if (activeTab === 'env' && !envData) {
      fetch('/api/windows/env').then(r => r.json()).then(setEnvData)
    }
    if (activeTab === 'storage' && !driveInfo) {
      fetch('/api/windows/storage').then(r => r.json()).then(setDriveInfo)
    }
    if (activeTab === 'startup' && !startupInfo) {
      fetch('/api/windows/startup').then(r => r.json()).then(setStartupInfo)
    }
  }, [activeTab])

  const handleInstallTool = async (tool) => {
    setRunning(r => ({ ...r, [tool]: true }))
    try {
      const res = await installTool(tool)
      addNotification({ type: res.ok ? 'success' : 'error', title: `Install ${tool}`, message: res.stdout?.slice(0, 80) || res.error || '' })
      loadWindows()
    } catch (e) {
      addNotification({ type: 'error', title: `Failed: ${tool}`, message: e.message })
    }
    setRunning(r => ({ ...r, [tool]: false }))
  }

  const handleRunScript = async () => {
    if (!scriptText.trim()) return
    setRunning(r => ({ ...r, script: true }))
    try {
      const res = await runScript(scriptText, scriptLang)
      setScriptOut(res)
    } catch (e) {
      setScriptOut({ ok: false, error: e.message })
    }
    setRunning(r => ({ ...r, script: false }))
  }

  const handleAddEnv = async () => {
    if (!newEnv.key) return
    try {
      await fetch('/api/windows/env', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEnv),
      })
      addNotification({ type: 'success', title: `Added: ${newEnv.key}`, message: 'Restart terminal to apply' })
      setNewEnv({ key: '', value: '' })
      const d = await fetch('/api/windows/env').then(r => r.json())
      setEnvData(d)
    } catch (e) {
      addNotification({ type: 'error', title: 'Failed', message: e.message })
    }
  }

  const REQUIRED_TOOLS = [
    { id: 'yt-dlp',  label: 'yt-dlp',  icon: '📥', desc: 'Download engine (1000+ sites)' },
    { id: 'ffmpeg',  label: 'FFmpeg',   icon: '🎬', desc: 'Video/audio merge & convert' },
    { id: 'git',     label: 'Git',      icon: '🔀', desc: 'Version control' },
    { id: 'aria2c',  label: 'aria2c',   icon: '⚡', desc: 'Fast parallel downloader' },
    { id: 'rclone',  label: 'rclone',   icon: '🔄', desc: 'Cloud storage sync' },
    { id: 'python',  label: 'Python',   icon: '🐍', desc: 'Runtime (already running)' },
  ]

  const TABS = ['tools', 'packages', 'storage', 'environment', 'scripts', 'startup']

  const pkgManager = windowsInfo?.winget ? 'winget' : windowsInfo?.chocolatey ? 'choco' : 'none'
  const pkgManagerLabel = windowsInfo?.winget ? 'winget' : windowsInfo?.chocolatey ? 'Chocolatey' : 'None detected'
  const pkgManagerColor = pkgManager === 'none' ? 'red' : 'green'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Environment info card */}
      {windowsInfo && (
        <Card>
          <CardHeader><CardTitle icon="🪟">Windows Environment</CardTitle></CardHeader>
          <CardBody>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { k: 'Platform',    v: windowsInfo.is_windows ? '✓ Windows' : windowsInfo.platform },
                { k: 'Python',      v: windowsInfo.python_version?.split(' ').slice(0,2).join(' ') || '—' },
                { k: 'Package Mgr', v: pkgManagerLabel },
                { k: 'User',        v: windowsInfo.environment?.USERNAME || '—' },
                { k: 'Profile',     v: windowsInfo.environment?.USERPROFILE || '—' },
                { k: 'Scoop',       v: windowsInfo.scoop ? '✓ Available' : '✗ Not installed' },
              ].map(item => (
                <div key={item.k} style={{
                  background: 'var(--surface2)', border: '1px solid var(--border2)',
                  borderRadius: 6, padding: '8px 12px',
                }}>
                  <div style={{ fontSize: '.62rem', color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '.08em', fontWeight: 800 }}>{item.k}</div>
                  <div style={{ fontSize: '.78rem', color: 'var(--text)', marginTop: 3, fontFamily: 'var(--mono)', wordBreak: 'break-all' }}>{item.v}</div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Tab nav */}
      <div style={{ display: 'flex', gap: 2, borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            padding: '7px 14px', fontSize: '.78rem', fontWeight: 700,
            fontFamily: 'var(--sans)', cursor: 'pointer',
            background: 'transparent', border: 'none',
            borderBottom: activeTab === t ? '2px solid var(--accent)' : '2px solid transparent',
            color: activeTab === t ? 'var(--accent2)' : 'var(--text3)',
            textTransform: 'capitalize', transition: 'all .15s',
          }}>
            {t}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">

        {/* ── Tools tab ── */}
        {activeTab === 'tools' && (
          <motion.div key="tools" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle icon="🔧">Required Tools</CardTitle>
                <Badge color={pkgManagerColor}>{pkgManagerLabel}</Badge>
              </CardHeader>
              <CardBody>
                {REQUIRED_TOOLS.map(tool => {
                  const info = windowsTools?.tools?.[tool.id]
                  const installed = info?.installed
                  return (
                    <div key={tool.id} style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '10px 0', borderBottom: '1px solid var(--border)',
                    }}>
                      <span style={{ fontSize: '1.2rem', width: 28, textAlign: 'center' }}>{tool.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: '.85rem' }}>{tool.label}</div>
                        <div style={{ fontSize: '.72rem', color: 'var(--text3)', marginTop: 2 }}>{tool.desc}</div>
                        {installed && info.path && (
                          <div style={{ fontSize: '.65rem', color: 'var(--text3)', fontFamily: 'var(--mono)', marginTop: 2 }}>{info.path}</div>
                        )}
                      </div>
                      <Badge color={installed ? 'green' : 'red'}>{installed ? '✓ Installed' : '✗ Missing'}</Badge>
                      {!installed && tool.id !== 'python' && (
                        <Button size="xs" variant="primary" loading={running[tool.id]}
                          onClick={() => handleInstallTool(tool.id)}>
                          Install
                        </Button>
                      )}
                    </div>
                  )
                })}
              </CardBody>
            </Card>

            <Card style={{ marginTop: 10 }}>
              <CardHeader><CardTitle icon="⬆">Updates</CardTitle></CardHeader>
              <CardBody>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Update yt-dlp (pip)', action: () => handleInstallTool('yt-dlp') },
                    { label: 'winget upgrade all', action: async () => {
                      setRunning(r => ({ ...r, wingetupdate: true }))
                      const r = await fetch('/api/windows/packages/update', { method: 'POST' }).then(x => x.json())
                      addNotification({ type: r.ok ? 'success' : 'error', title: 'Package update', message: r.stdout?.slice(0, 60) || '' })
                      setRunning(r => ({ ...r, wingetupdate: false }))
                    }},
                  ].map(btn => (
                    <Button key={btn.label} size="sm" variant="secondary"
                      loading={running[btn.label]} onClick={btn.action}>
                      {btn.label}
                    </Button>
                  ))}
                </div>
              </CardBody>
            </Card>
          </motion.div>
        )}

        {/* ── Packages tab ── */}
        {activeTab === 'packages' && (
          <motion.div key="packages" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle icon="📦">Installed Packages ({pkgList?.length || 0})</CardTitle>
                <Badge color={pkgManagerColor}>{pkgManagerLabel}</Badge>
              </CardHeader>
              <CardBody>
                {pkgManager === 'none' && (
                  <div style={{ color: 'var(--yellow2)', fontSize: '.78rem', marginBottom: 12, padding: '8px 12px', background: 'rgba(245,158,11,.08)', borderRadius: 6, border: '1px solid rgba(245,158,11,.2)' }}>
                    ⚠ No package manager found. Install <a href="https://aka.ms/getwinget" target="_blank" rel="noreferrer" style={{ color: 'var(--accent2)' }}>winget</a> or <a href="https://chocolatey.org/install" target="_blank" rel="noreferrer" style={{ color: 'var(--accent2)' }}>Chocolatey</a> for one-click tool installs.
                  </div>
                )}
                <input type="text" placeholder="Search packages…"
                  value={pkgSearch} onChange={e => setPkgSearch(e.target.value)}
                  style={{ marginBottom: 12 }} />
                {!pkgList
                  ? <div style={{ textAlign: 'center', padding: 24 }}><Spinner /></div>
                  : (
                    <div style={{ maxHeight: 360, overflowY: 'auto', fontFamily: 'var(--mono)', fontSize: '.75rem' }}>
                      {pkgList
                        .filter(p => !pkgSearch || p.name.toLowerCase().includes(pkgSearch.toLowerCase()))
                        .map((p, i) => (
                          <div key={i} style={{
                            display: 'flex', justifyContent: 'space-between',
                            padding: '5px 8px', borderBottom: '1px solid var(--border)44',
                          }}>
                            <span style={{ color: 'var(--accent2)' }}>{p.name}</span>
                            <span style={{ color: 'var(--text3)' }}>{p.version}</span>
                          </div>
                        ))
                      }
                    </div>
                  )
                }
                <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                  <input type="text" placeholder="Package ID to install (e.g. 7zip.7zip)…"
                    id="pkg-install-input" style={{ flex: 1 }} />
                  <Button size="sm" variant="primary" onClick={async () => {
                    const pkg = document.getElementById('pkg-install-input').value.trim()
                    if (!pkg) return
                    const r = await fetch('/api/windows/packages/install', {
                      method: 'POST', headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ package: pkg })
                    }).then(x => x.json())
                    addNotification({ type: r.ok ? 'success' : 'error', title: `Install ${pkg}`, message: r.stdout?.slice(0, 60) || r.error || '' })
                  }}>Install</Button>
                </div>
              </CardBody>
            </Card>
          </motion.div>
        )}

        {/* ── Storage tab ── */}
        {activeTab === 'storage' && (
          <motion.div key="storage" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card>
              <CardHeader><CardTitle icon="💾">Drives & Storage</CardTitle></CardHeader>
              <CardBody>
                {!driveInfo
                  ? <Spinner />
                  : driveInfo.drives?.length === 0
                    ? <Empty>No drives found</Empty>
                    : driveInfo.drives.map(d => (
                      <div key={d.path} style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '10px 12px', marginBottom: 6,
                        background: 'var(--surface2)', border: '1px solid var(--border2)',
                        borderRadius: 6,
                      }}>
                        <span style={{
                          width: 8, height: 8, borderRadius: '50%',
                          background: d.accessible ? 'var(--green)' : 'var(--red)',
                          boxShadow: d.accessible ? '0 0 6px var(--green)' : 'none',
                          flexShrink: 0,
                        }} />
                        <span style={{ fontFamily: 'var(--mono)', fontSize: '.85rem', flex: 1, fontWeight: 700 }}>{d.path}</span>
                        {d.accessible && (
                          <>
                            <div style={{ fontSize: '.72rem', color: 'var(--text3)', textAlign: 'right' }}>
                              <div style={{ color: 'var(--green2)' }}>{d.free_gb} GB free</div>
                              <div>{d.total_gb} GB total</div>
                            </div>
                            {/* Mini bar */}
                            <div style={{ width: 80, height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden', flexShrink: 0 }}>
                              <div style={{
                                height: '100%', borderRadius: 3,
                                width: `${Math.round(((d.total_gb - d.free_gb) / d.total_gb) * 100)}%`,
                                background: 'linear-gradient(90deg, var(--accent), var(--purple))',
                              }} />
                            </div>
                          </>
                        )}
                      </div>
                    ))
                }
              </CardBody>
            </Card>
          </motion.div>
        )}

        {/* ── Environment tab ── */}
        {activeTab === 'environment' && (
          <motion.div key="env" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card>
              <CardHeader><CardTitle icon="🔑">Environment Variables</CardTitle></CardHeader>
              <CardBody>
                <div style={{ fontSize: '.72rem', color: 'var(--yellow2)', marginBottom: 10, padding: '6px 10px', background: 'rgba(245,158,11,.08)', borderRadius: 6, border: '1px solid rgba(245,158,11,.2)' }}>
                  Changes are persisted via <code>setx</code> — restart your terminal to apply.
                </div>
                {!envData
                  ? <Spinner />
                  : (
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '.75rem', marginBottom: 14 }}>
                      {Object.entries(envData).map(([k, v]) => (
                        <div key={k} style={{ display: 'flex', gap: 12, padding: '5px 0', borderBottom: '1px solid var(--border)44' }}>
                          <span style={{ color: 'var(--purple2)', minWidth: 200, flexShrink: 0 }}>{k}</span>
                          <span style={{ color: 'var(--text2)', wordBreak: 'break-all' }}>{v || '—'}</span>
                        </div>
                      ))}
                    </div>
                  )
                }
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <input type="text" placeholder="KEY" value={newEnv.key} onChange={e => setNewEnv(n => ({ ...n, key: e.target.value }))} style={{ flex: .6 }} />
                  <input type="text" placeholder="VALUE" value={newEnv.value} onChange={e => setNewEnv(n => ({ ...n, value: e.target.value }))} style={{ flex: 1 }} />
                  <Button size="sm" variant="primary" onClick={handleAddEnv}>Set</Button>
                </div>
              </CardBody>
            </Card>
          </motion.div>
        )}

        {/* ── Scripts tab ── */}
        {activeTab === 'scripts' && (
          <motion.div key="scripts" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card>
              <CardHeader><CardTitle icon="📜">Script Runner</CardTitle></CardHeader>
              <CardBody>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  {['powershell', 'cmd'].map(l => (
                    <button key={l} onClick={() => setScriptLang(l)} style={{
                      padding: '4px 14px', borderRadius: 20, fontSize: '.75rem', fontWeight: 700,
                      background: scriptLang === l ? 'var(--accent)' : 'var(--surface2)',
                      color: scriptLang === l ? '#fff' : 'var(--text3)',
                      border: scriptLang === l ? 'none' : '1px solid var(--border)',
                      cursor: 'pointer', fontFamily: 'var(--sans)',
                    }}>{l === 'powershell' ? '🔵 PowerShell' : '⬛ CMD'}</button>
                  ))}
                </div>
                <textarea
                  value={scriptText}
                  onChange={e => setScriptText(e.target.value)}
                  placeholder={scriptLang === 'powershell'
                    ? 'Get-Command yt-dlp\nyt-dlp --version\n$env:PATH'
                    : 'where yt-dlp\nyt-dlp --version\necho %PATH%'}
                  rows={6}
                  style={{ fontFamily: 'var(--mono)', fontSize: '.8rem', marginBottom: 10 }}
                />
                <Button variant="primary" loading={running.script} onClick={handleRunScript} icon="▶">
                  Run
                </Button>
                {scriptOut && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginTop: 10 }}>
                    <div style={{
                      background: 'var(--bg2)', border: '1px solid var(--border)',
                      borderRadius: 6, padding: 10,
                      fontFamily: 'var(--mono)', fontSize: '.72rem',
                      maxHeight: 220, overflowY: 'auto',
                      color: scriptOut.ok ? 'var(--green2)' : 'var(--red2)',
                    }}>
                      {scriptOut.stdout || scriptOut.stderr || scriptOut.error || '(no output)'}
                    </div>
                  </motion.div>
                )}
              </CardBody>
            </Card>
          </motion.div>
        )}

        {/* ── Startup tab ── */}
        {activeTab === 'startup' && (
          <motion.div key="startup" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card>
              <CardHeader><CardTitle icon="🚀">Windows Autostart</CardTitle></CardHeader>
              <CardBody>
                {!startupInfo
                  ? <Spinner />
                  : (
                    <>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '10px 14px', background: 'var(--surface2)',
                        border: '1px solid var(--border2)', borderRadius: 6, marginBottom: 14,
                      }}>
                        <span style={{
                          width: 10, height: 10, borderRadius: '50%',
                          background: startupInfo.autostart_enabled ? 'var(--green)' : 'var(--red)',
                          boxShadow: startupInfo.autostart_enabled ? '0 0 6px var(--green)' : 'none',
                        }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: '.85rem' }}>Autostart on Login</div>
                          <div style={{ fontSize: '.72rem', color: 'var(--text3)', fontFamily: 'var(--mono)', marginTop: 3 }}>
                            {startupInfo.startup_dir}
                          </div>
                        </div>
                        <Badge color={startupInfo.autostart_enabled ? 'green' : 'red'}>
                          {startupInfo.autostart_enabled ? '✓ Enabled' : '✗ Disabled'}
                        </Badge>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Button size="sm" variant="primary"
                          onClick={async () => {
                            const r = await fetch('/api/windows/startup/enable', {
                              method: 'POST', headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ script_dir: window.location.origin }),
                            }).then(x => x.json())
                            addNotification({ type: r.enabled ? 'success' : 'error', title: 'Autostart enabled', message: r.path || r.error || '' })
                            const si = await fetch('/api/windows/startup').then(x => x.json())
                            setStartupInfo(si)
                          }}>
                          🚀 Enable Autostart
                        </Button>
                        {startupInfo.autostart_enabled && (
                          <Button size="sm" variant="secondary"
                            onClick={async () => {
                              await fetch('/api/windows/startup/disable', { method: 'POST' })
                              addNotification({ type: 'info', title: 'Autostart disabled' })
                              const si = await fetch('/api/windows/startup').then(x => x.json())
                              setStartupInfo(si)
                            }}>
                            Disable
                          </Button>
                        )}
                      </div>
                      <div style={{ marginTop: 14, fontSize: '.72rem', color: 'var(--text3)', lineHeight: 1.7 }}>
                        Places a <code style={{ color: 'var(--accent2)', background: 'var(--surface2)', padding: '1px 5px', borderRadius: 3 }}>awdl-start.bat</code> in your Windows Startup folder.
                        AW Downloader Pro will launch automatically when you log in.
                      </div>
                    </>
                  )
                }
              </CardBody>
            </Card>

            {/* Manual run instructions */}
            <Card style={{ marginTop: 10 }}>
              <CardHeader><CardTitle icon="📋">Manual Launch</CardTitle></CardHeader>
              <CardBody>
                <div style={{ fontSize: '.78rem', color: 'var(--text2)', lineHeight: 1.8 }}>
                  Run in <strong>PowerShell</strong> or <strong>CMD</strong> from the project root:
                </div>
                <pre style={{
                  background: 'var(--bg2)', border: '1px solid var(--border)',
                  borderRadius: 6, padding: '10px 14px', marginTop: 8,
                  fontFamily: 'var(--mono)', fontSize: '.78rem',
                  color: 'var(--green2)', overflowX: 'auto',
                }}>
{`# PowerShell
.\\run.ps1

# CMD
run.bat

# Manual
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8765`}
                </pre>
              </CardBody>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
