import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store/index.js'
import {
  Card, CardHeader, CardTitle, CardBody,
  Button, Badge, Field, Toggle, ProgressBar, Empty, Spinner,
} from '../components/UI.jsx'

// ── URL type detection (mirrors backend) ─────────────────────
function detectType(url) {
  if (/youtube\.com\/(@|channel\/|c\/|user\/)/.test(url)) return 'channel'
  if (/youtube\.com\/playlist/.test(url))                 return 'playlist'
  if (/youtube\.com\/watch|youtu\.be\//.test(url))        return 'video'
  if (/facebook\.com\/(watch|videos|reel|profile|groups|pages)|fb\.watch/.test(url)) return 'facebook'
  if (/instagram\.com\/(reel|p|tv)\//.test(url))          return 'instagram'
  if (/tiktok\.com\/@.+\/video\//.test(url))              return 'tiktok'
  if (/twitter\.com|x\.com/.test(url))                    return 'twitter'
  if (/vimeo\.com\/\d+/.test(url))                        return 'vimeo'
  if (/drive\.google|dropbox\.com|mega\.nz|mediafire\.com|4shared|gofile\.io|pixeldrain|sendspace|wetransfer/.test(url)) return 'file'
  if (/\.(zip|rar|7z|apk|exe|pdf|epub|mp3|flac|wav)($|\?)/i.test(url)) return 'file'
  if (url.startsWith('http')) return 'other'
  return ''
}

const TYPE_BADGES = {
  channel:  { color: 'blue',   label: '📺 Channel'   },
  playlist: { color: 'purple', label: '📋 Playlist'  },
  video:    { color: 'green',  label: '🎬 Video'     },
  facebook: { color: 'blue',   label: '📘 Facebook'  },
  instagram:{ color: 'pink',   label: '📷 Instagram' },
  tiktok:   { color: 'cyan',   label: '🎵 TikTok'   },
  twitter:  { color: 'cyan',   label: '🐦 Twitter'  },
  vimeo:    { color: 'blue',   label: '🎬 Vimeo'    },
  file:     { color: 'yellow', label: '📄 File Host' },
  other:    { color: 'gray',   label: '🌐 Other'    },
}

const QUALITIES = [
  { id: 'best', label: '◈ Best',   group: 'video' },
  { id: '2160', label: '4K',       group: 'video' },
  { id: '1080', label: '1080p',    group: 'video' },
  { id: '720',  label: '720p',     group: 'video' },
  { id: '480',  label: '480p',     group: 'video' },
  { id: '360',  label: '360p',     group: 'video' },
  { id: 'mp3',  label: '♫ MP3',   group: 'audio' },
  { id: 'm4a',  label: '♫ M4A',   group: 'audio' },
  { id: 'flac', label: '♫ FLAC',  group: 'audio' },
]

const CHANNEL_MODES = [
  { id: 'uploads',           label: '📺 Uploads'       },
  { id: 'playlists',         label: '📋 Playlists'     },
  { id: 'all',               label: '🔀 All + Dedup'   },
  { id: 'all_uncategorized', label: '✦ + Uncat'        },
  { id: 'latest',            label: '🕐 Latest'        },
  { id: 'custom_playlist',   label: '🔗 Custom PL'     },
]

function fmt(bytes) {
  if (!bytes) return ''
  const b = parseInt(bytes)
  if (b > 1e9) return (b/1e9).toFixed(1) + ' GB'
  if (b > 1e6) return (b/1e6).toFixed(1) + ' MB'
  if (b > 1e3) return (b/1e3).toFixed(0) + ' KB'
  return b + ' B'
}

// ── Per-URL probe card ────────────────────────────────────────
function ProbeCard({ info, quality, onQualityChange }) {
  if (!info) return null
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      style={{
        marginTop: 10,
        padding: '12px 14px',
        background: 'var(--surface2)',
        border: '1px solid var(--border2)',
        borderRadius: 'var(--r-sm)',
      }}
    >
      <div style={{ display: 'flex', gap: 12 }}>
        {info.thumbnail && (
          <img
            src={info.thumbnail} alt=""
            style={{ width: 80, height: 52, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
            onError={e => e.target.style.display = 'none'}
          />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '.85rem', color: 'var(--text)', marginBottom: 4 }}
               className="truncate">
            {info.title || '—'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: '.72rem', color: 'var(--text3)' }}>
            {info.uploader  && <span>👤 {info.uploader}</span>}
            {info.duration  && <span>⏱ {info.duration}</span>}
            {info.upload_date && <span>📅 {info.upload_date}</span>}
            {info.view_count && <span>👁 {info.view_count?.toLocaleString()}</span>}
          </div>
        </div>
      </div>

      {/* Available formats */}
      {info.formats?.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: '.65rem', fontWeight: 800, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 6 }}>
            Available Qualities
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {info.formats.map(f => {
              const label = f.height ? `${f.height}p` : f.id
              const sel = quality === String(f.height) || quality === f.id
              return (
                <button
                  key={f.id}
                  onClick={() => onQualityChange(String(f.height) || f.id)}
                  style={{
                    padding: '3px 10px', borderRadius: 20, fontSize: '.7rem', fontWeight: 700,
                    cursor: 'pointer', fontFamily: 'var(--sans)',
                    background: sel ? 'rgba(59,130,246,.2)' : 'var(--surface3)',
                    border: sel ? '1px solid var(--accent)' : '1px solid var(--border)',
                    color: sel ? 'var(--accent2)' : 'var(--text3)',
                    transition: 'all .15s',
                  }}
                >
                  {label}
                  {f.filesize && <span style={{ color: 'var(--text3)', marginLeft: 4 }}>({fmt(f.filesize)})</span>}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </motion.div>
  )
}

// ── Bulk URL list ─────────────────────────────────────────────
function BulkList({ urls, onRemove, onToggle, selected }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8 }}>
      {urls.map((url, i) => {
        const type = detectType(url)
        const badge = TYPE_BADGES[type]
        const isSelected = selected.has(i)
        return (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '7px 10px',
            background: isSelected ? 'rgba(59,130,246,.08)' : 'var(--surface2)',
            border: `1px solid ${isSelected ? 'rgba(59,130,246,.3)' : 'var(--border)'}`,
            borderRadius: 6, transition: 'all .15s',
          }}>
            <input
              type="checkbox" checked={isSelected}
              onChange={() => onToggle(i)}
              style={{ width: 'auto', cursor: 'pointer' }}
            />
            {badge && <Badge color={badge.color}>{badge.label}</Badge>}
            <span style={{ flex: 1, fontSize: '.78rem', color: 'var(--text2)' }} className="truncate">{url}</span>
            <button onClick={() => onRemove(i)}
              style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer',
                       padding: '2px 4px', fontSize: '.75rem', fontFamily: 'var(--sans)' }}>✕</button>
          </div>
        )
      })}
    </div>
  )
}

// ── Main Download Page ────────────────────────────────────────
export default function DownloadPage() {
  const { startDownload, bulkDownload, probeUrl, addNotification } = useStore()

  const [urlInput, setUrlInput]       = useState('')
  const [quality, setQuality]         = useState('1080')
  const [dlMode, setDlMode]           = useState('uploads')
  const [customPl, setCustomPl]       = useState('')
  const [bulkMode, setBulkMode]       = useState(false)
  const [bulkUrls, setBulkUrls]       = useState([])
  const [selectedBulk, setSelectedBulk] = useState(new Set())
  const [showAdv, setShowAdv]         = useState(false)
  const [probing, setProbing]         = useState(false)
  const [probeInfo, setProbeInfo]     = useState(null)
  const [loading, setLoading]         = useState(false)

  // Advanced options state
  const [adv, setAdv] = useState({
    rate_limit: '', concurrent_frags: '', playlist_start: '', playlist_end: '',
    date_after: '', date_before: '', cookies_file: '', proxy: '',
    output_template: '', embed_thumbnail: false, sponsorblock: false,
    embed_subs: false, no_playlist: false, geo_bypass: false,
  })

  const urlType = detectType(urlInput.trim())
  const badge   = TYPE_BADGES[urlType]
  const isChannel = urlType === 'channel'
  const isFile  = urlType === 'file'

  // ── Probe ────────────────────────────────────────────────
  const handleProbe = useCallback(async () => {
    const url = urlInput.trim()
    if (!url) return
    setProbing(true)
    setProbeInfo(null)
    try {
      const data = await probeUrl(url)
      if (data.ok) {
        setProbeInfo(data)
        // Auto-set quality from first format
        if (data.formats?.length > 0 && data.formats[0].height) {
          setQuality(String(data.formats[0].height))
        }
      } else {
        addNotification({ type: 'error', title: 'Probe failed', message: data.error || 'No info available' })
      }
    } catch(e) {
      addNotification({ type: 'error', title: 'Probe error', message: e.message })
    }
    setProbing(false)
  }, [urlInput])

  // ── Add to bulk list ──────────────────────────────────────
  const addToBulk = () => {
    const lines = urlInput.split('\n').map(l => l.trim()).filter(Boolean)
    if (!lines.length) return
    setBulkUrls(prev => {
      const next = [...prev]
      lines.forEach(u => { if (!next.includes(u)) next.push(u) })
      return next
    })
    setSelectedBulk(prev => {
      const s = new Set(prev)
      bulkUrls.forEach((_, i) => s.add(i))
      lines.forEach((_, i) => s.add(bulkUrls.length + i))
      return s
    })
    setUrlInput('')
  }

  // ── Start ────────────────────────────────────────────────
  const handleStart = async () => {
    setLoading(true)
    try {
      const opts = Object.fromEntries(
        Object.entries(adv)
          .filter(([_, v]) => v !== '' && v !== false)
          .map(([k, v]) => [k, typeof v === 'boolean' ? (v ? '1' : '0') : v])
      )

      if (bulkMode && bulkUrls.length > 0) {
        const urls = bulkUrls.filter((_, i) => selectedBulk.has(i))
        if (!urls.length) { addNotification({ type: 'warning', title: 'No URLs selected' }); return }
        await bulkDownload({ urls, quality, dl_mode: dlMode, options: opts })
        addNotification({ type: 'success', title: `${urls.length} jobs queued` })
        setBulkUrls([]); setSelectedBulk(new Set())
      } else {
        const url = urlInput.trim()
        if (!url) { addNotification({ type: 'error', title: 'Enter a URL' }); return }
        await startDownload({ url, quality, dl_mode: dlMode, custom_pl_url: customPl, options: opts })
        addNotification({ type: 'success', title: 'Download started!' })
        setUrlInput(''); setProbeInfo(null)
      }
    } catch(e) {
      addNotification({ type: 'error', title: 'Failed', message: e.message })
    }
    setLoading(false)
  }

  // ── Bulk toggle ───────────────────────────────────────────
  const toggleBulkItem = (i) => {
    setSelectedBulk(prev => {
      const s = new Set(prev)
      if (s.has(i)) s.delete(i); else s.add(i)
      return s
    })
  }
  const selectAllBulk = () => {
    if (selectedBulk.size === bulkUrls.length) setSelectedBulk(new Set())
    else setSelectedBulk(new Set(bulkUrls.map((_, i) => i)))
  }

  // ── Drag & Drop ───────────────────────────────────────────
  const onDrop = (e) => {
    e.preventDefault()
    const text = e.dataTransfer.getData('text')
    if (text) setUrlInput(prev => prev ? prev + '\n' + text : text)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* ── URL Input card ── */}
      <Card>
        <CardHeader action={
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {badge && <Badge color={badge.color}>{badge.label}</Badge>}
            <Button size="xs" variant="ghost"
              onClick={() => setBulkMode(!bulkMode)}>
              {bulkMode ? '1️⃣ Single' : '📋 Bulk'}
            </Button>
          </div>
        }>
          <CardTitle icon="🔗">URL</CardTitle>
        </CardHeader>
        <CardBody>
          {/* URL textarea with drag & drop */}
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={onDrop}
            style={{ position: 'relative' }}
          >
            <textarea
              value={urlInput}
              onChange={e => { setUrlInput(e.target.value); setProbeInfo(null) }}
              placeholder={bulkMode
                ? 'Paste multiple URLs (one per line)\nYouTube · Facebook · Instagram · Drive · Mega…'
                : 'Paste URL — YouTube · Facebook · Instagram · TikTok · Drive · Mega · direct link…'}
              rows={bulkMode ? 4 : 2}
              style={{ paddingRight: 110 }}
            />
            <div style={{
              position: 'absolute', right: 8, top: 8,
              display: 'flex', flexDirection: 'column', gap: 4,
            }}>
              <Button size="xs" variant="ghost" loading={probing} onClick={handleProbe}
                disabled={!urlInput.trim()}>
                🔍 Probe
              </Button>
              {bulkMode && (
                <Button size="xs" variant="secondary" onClick={addToBulk}
                  disabled={!urlInput.trim()}>
                  + Add
                </Button>
              )}
            </div>
          </div>

          {/* Probe result */}
          <AnimatePresence>
            {probeInfo && (
              <ProbeCard info={probeInfo} quality={quality} onQualityChange={setQuality} />
            )}
          </AnimatePresence>

          {/* Bulk list */}
          <AnimatePresence>
            {bulkMode && bulkUrls.length > 0 && (
              <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, marginBottom: 4 }}>
                  <span style={{ fontSize: '.75rem', color: 'var(--text3)' }}>
                    {selectedBulk.size}/{bulkUrls.length} selected
                  </span>
                  <Button size="xs" variant="ghost" onClick={selectAllBulk}>
                    {selectedBulk.size === bulkUrls.length ? 'Deselect all' : 'Select all'}
                  </Button>
                  <Button size="xs" variant="danger" onClick={() => { setBulkUrls([]); setSelectedBulk(new Set()) }}>
                    Clear
                  </Button>
                </div>
                <BulkList
                  urls={bulkUrls}
                  selected={selectedBulk}
                  onToggle={toggleBulkItem}
                  onRemove={i => {
                    setBulkUrls(prev => prev.filter((_, idx) => idx !== i))
                    setSelectedBulk(prev => {
                      const s = new Set(); prev.forEach(n => { if (n !== i) s.add(n > i ? n-1 : n) }); return s
                    })
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </CardBody>
      </Card>

      {/* ── Quality ── */}
      {!isFile && (
        <Card>
          <CardHeader><CardTitle icon="🎬">Quality</CardTitle></CardHeader>
          <CardBody>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {QUALITIES.map(q => {
                const active = quality === q.id
                const isAudio = q.group === 'audio'
                return (
                  <button key={q.id} onClick={() => setQuality(q.id)} style={{
                    padding: '6px 13px', borderRadius: 20,
                    fontSize: '.75rem', fontWeight: 700, cursor: 'pointer',
                    fontFamily: 'var(--sans)', transition: 'all .15s',
                    background: active
                      ? (isAudio ? 'rgba(139,92,246,.2)' : 'rgba(59,130,246,.2)')
                      : 'var(--surface2)',
                    border: active
                      ? (isAudio ? '1px solid var(--purple)' : '1px solid var(--accent)')
                      : '1px solid var(--border2)',
                    color: active
                      ? (isAudio ? 'var(--purple2)' : 'var(--accent2)')
                      : 'var(--text3)',
                    boxShadow: active ? (isAudio ? 'var(--glow-purple)' : 'var(--glow-blue)') : 'none',
                  }}>
                    {q.label}
                  </button>
                )
              })}
            </div>
          </CardBody>
        </Card>
      )}

      {/* ── Channel Mode ── */}
      <AnimatePresence>
        {isChannel && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }} exit={{ opacity:0, height:0 }}>
            <Card>
              <CardHeader><CardTitle icon="📡">Channel Mode</CardTitle></CardHeader>
              <CardBody>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {CHANNEL_MODES.map(m => {
                    const active = dlMode === m.id
                    return (
                      <button key={m.id} onClick={() => setDlMode(m.id)} style={{
                        padding: '6px 13px', borderRadius: 20,
                        fontSize: '.75rem', fontWeight: 700, cursor: 'pointer',
                        fontFamily: 'var(--sans)', transition: 'all .15s',
                        background: active ? 'rgba(59,130,246,.15)' : 'var(--surface2)',
                        border: active ? '1px solid var(--accent)' : '1px solid var(--border2)',
                        color: active ? 'var(--accent2)' : 'var(--text3)',
                      }}>
                        {m.label}
                      </button>
                    )
                  })}
                </div>
                {dlMode === 'custom_playlist' && (
                  <Field label="Custom Playlist URL">
                    <input type="url" value={customPl} onChange={e => setCustomPl(e.target.value)}
                      placeholder="https://www.youtube.com/playlist?list=…" />
                  </Field>
                )}
                {dlMode === 'latest' && (
                  <Field label="Download after date (YYYYMMDD)">
                    <input type="text" value={adv.date_after}
                      onChange={e => setAdv(a => ({ ...a, date_after: e.target.value }))}
                      placeholder="20240101" />
                  </Field>
                )}
              </CardBody>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Advanced Options ── */}
      <Card>
        <div
          onClick={() => setShowAdv(!showAdv)}
          style={{
            padding: '12px 16px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 8,
            borderBottom: showAdv ? '1px solid var(--border)' : 'none',
          }}
        >
          <CardTitle icon="⚙">Advanced Options</CardTitle>
          <span style={{ marginLeft: 'auto', fontSize: '.72rem', color: 'var(--text3)' }}>
            {showAdv ? '▲ collapse' : '▼ expand'}
          </span>
        </div>
        <AnimatePresence>
          {showAdv && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
              <CardBody>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <Field label="Rate Limit">
                    <input type="text" value={adv.rate_limit}
                      onChange={e => setAdv(a => ({ ...a, rate_limit: e.target.value }))}
                      placeholder="2M  500K" />
                  </Field>
                  <Field label="Concurrent Fragments">
                    <input type="number" value={adv.concurrent_frags}
                      onChange={e => setAdv(a => ({ ...a, concurrent_frags: e.target.value }))}
                      placeholder="default: 4" min="1" max="16" />
                  </Field>
                  <Field label="Playlist Start">
                    <input type="number" value={adv.playlist_start}
                      onChange={e => setAdv(a => ({ ...a, playlist_start: e.target.value }))}
                      placeholder="1" min="1" />
                  </Field>
                  <Field label="Playlist End">
                    <input type="number" value={adv.playlist_end}
                      onChange={e => setAdv(a => ({ ...a, playlist_end: e.target.value }))}
                      placeholder="50" min="1" />
                  </Field>
                  <Field label="Date After (YYYYMMDD)">
                    <input type="text" value={adv.date_after}
                      onChange={e => setAdv(a => ({ ...a, date_after: e.target.value }))}
                      placeholder="20240101" />
                  </Field>
                  <Field label="Date Before (YYYYMMDD)">
                    <input type="text" value={adv.date_before}
                      onChange={e => setAdv(a => ({ ...a, date_before: e.target.value }))}
                      placeholder="20241231" />
                  </Field>
                  <Field label="Cookies File">
                    <input type="text" value={adv.cookies_file}
                      onChange={e => setAdv(a => ({ ...a, cookies_file: e.target.value }))}
                      placeholder="/sdcard/cookies.txt" />
                  </Field>
                  <Field label="Proxy">
                    <input type="text" value={adv.proxy}
                      onChange={e => setAdv(a => ({ ...a, proxy: e.target.value }))}
                      placeholder="socks5://127.0.0.1:1080" />
                  </Field>
                  <Field label="Output Template" style={{ gridColumn: '1/-1' }}>
                    <input type="text" value={adv.output_template}
                      onChange={e => setAdv(a => ({ ...a, output_template: e.target.value }))}
                      placeholder="%(title)s [%(id)s].%(ext)s" />
                  </Field>
                </div>
                {/* Checkboxes */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
                  {[
                    ['embed_thumbnail',  'Embed thumbnail'],
                    ['sponsorblock',     'SponsorBlock'],
                    ['embed_subs',       'Embed subtitles'],
                    ['no_playlist',      'Single video only'],
                    ['geo_bypass',       'Geo bypass'],
                  ].map(([key, label]) => (
                    <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '.8rem', cursor: 'pointer', color: 'var(--text2)' }}>
                      <input type="checkbox" checked={adv[key]}
                        onChange={e => setAdv(a => ({ ...a, [key]: e.target.checked }))}
                        style={{ width: 'auto', cursor: 'pointer' }} />
                      {label}
                    </label>
                  ))}
                </div>
              </CardBody>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* ── Start Button ── */}
      <Button variant="primary" size="lg" block loading={loading} onClick={handleStart}
        icon="⬇" style={{ borderRadius: 'var(--r)', fontSize: '1rem', fontWeight: 800,
          boxShadow: 'var(--glow-blue)', letterSpacing: '.02em' }}>
        {bulkMode && bulkUrls.length > 0
          ? `Download ${selectedBulk.size} URLs`
          : 'Start Download'}
      </Button>
    </div>
  )
}
