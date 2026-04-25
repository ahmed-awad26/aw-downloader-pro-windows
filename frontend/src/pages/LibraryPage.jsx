import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store/index.js'
import { Card, CardHeader, CardTitle, CardBody, Button, Badge, Empty, Spinner } from '../components/UI.jsx'

const VIDEO_EXTS = new Set(['mp4','mkv','webm','avi','mov','m4v'])
const AUDIO_EXTS = new Set(['mp3','m4a','flac','wav','ogg','aac','opus'])
const IMAGE_EXTS = new Set(['jpg','jpeg','png','webp','gif'])

function fileType(ext) {
  if (VIDEO_EXTS.has(ext)) return 'video'
  if (AUDIO_EXTS.has(ext)) return 'audio'
  if (IMAGE_EXTS.has(ext)) return 'image'
  return 'other'
}

const EXT_COLORS = {
  video: ['rgba(59,130,246,.2)',  'var(--accent2)'],
  audio: ['rgba(16,185,129,.2)', 'var(--green2)'],
  image: ['rgba(139,92,246,.2)', 'var(--purple2)'],
  other: ['rgba(245,158,11,.2)', 'var(--yellow2)'],
}

// ── Media Player ──────────────────────────────────────────────
function MediaPlayer({ file, onClose }) {
  const type = fileType(file.ext)
  const url  = `/api/library/stream/${file.path}`

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 500,
        background: 'rgba(0,0,0,.9)',
        backdropFilter: 'blur(8px)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: 20,
      }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      {/* Header */}
      <div style={{
        width: '100%', maxWidth: 860, display: 'flex',
        alignItems: 'center', gap: 10, marginBottom: 12,
      }}>
        <span style={{ fontWeight: 700, fontSize: '.9rem', color: 'var(--text)', flex: 1 }}
              className="truncate">{file.name}</span>
        <span style={{ fontSize: '.75rem', color: 'var(--text3)' }}>{file.size_h}</span>
        <Button size="xs" variant="ghost" onClick={onClose}>✕ Close</Button>
      </div>

      {/* Player */}
      <div style={{ width: '100%', maxWidth: 860 }}>
        {type === 'video' && (
          <video
            controls autoPlay
            style={{ width: '100%', borderRadius: 'var(--r)', background: '#000',
                     maxHeight: '70vh', outline: 'none' }}
            src={url}
          />
        )}
        {type === 'audio' && (
          <div style={{
            padding: '40px 24px', background: 'var(--surface)',
            borderRadius: 'var(--r)', textAlign: 'center',
          }}>
            <div style={{ fontSize: '3rem', marginBottom: 12 }}>🎵</div>
            <div style={{ fontWeight: 700, marginBottom: 16, color: 'var(--text)' }}>{file.name}</div>
            <audio controls autoPlay style={{ width: '100%' }} src={url} />
          </div>
        )}
        {type === 'image' && (
          <img src={url} alt={file.name}
            style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: 'var(--r)',
                     display: 'block', margin: '0 auto' }}
          />
        )}
        {type === 'other' && (
          <div style={{
            padding: 32, background: 'var(--surface)', borderRadius: 'var(--r)',
            textAlign: 'center', color: 'var(--text3)',
          }}>
            <div style={{ fontSize: '2rem', marginBottom: 8 }}>📄</div>
            <div>Preview not available for this file type</div>
            <a href={url} download={file.name} style={{ color: 'var(--accent2)', display: 'block', marginTop: 10 }}>
              ⬇ Download
            </a>
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ── File row ──────────────────────────────────────────────────
function FileRow({ file, onClick }) {
  const type = fileType(file.ext)
  const [bg, color] = EXT_COLORS[type]
  const canPlay = type === 'video' || type === 'audio' || type === 'image'

  return (
    <div
      onClick={canPlay ? onClick : undefined}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '8px 14px',
        borderBottom: '1px solid rgba(30,45,69,.5)',
        cursor: canPlay ? 'pointer' : 'default',
        transition: 'background .12s',
      }}
      onMouseEnter={e => { if (canPlay) e.currentTarget.style.background = 'rgba(255,255,255,.03)' }}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      <div style={{
        width: 32, height: 22, borderRadius: 4,
        background: bg, color, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        fontSize: '.58rem', fontWeight: 800, flexShrink: 0,
      }}>
        {file.ext.toUpperCase() || '?'}
      </div>
      <span style={{
        flex: 1, fontSize: '.78rem', color: 'var(--text2)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>{file.name}</span>
      <span style={{ fontSize: '.68rem', color: 'var(--text3)', flexShrink: 0 }}>{file.size_h}</span>
      {canPlay && <span style={{ fontSize: '.7rem', color: 'var(--accent)', flexShrink: 0 }}>▶</span>}
    </div>
  )
}

// ── Folder card ───────────────────────────────────────────────
function FolderCard({ folder, onDelete, onPlay }) {
  const [open, setOpen] = useState(false)

  return (
    <motion.div layout style={{
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 'var(--r)', overflow: 'hidden', marginBottom: 8,
    }}>
      {/* Header */}
      <div
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '11px 14px', cursor: 'pointer',
          transition: 'background .12s',
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.03)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        <span style={{
          fontSize: '.65rem', color: 'var(--text3)', transition: 'transform .2s',
          transform: open ? 'rotate(90deg)' : 'none', display: 'inline-block',
        }}>▶</span>
        <span style={{ fontWeight: 700, fontSize: '.85rem', flex: 1 }}
              className="truncate">
          📁 {folder.name}
        </span>
        <span style={{ fontSize: '.7rem', color: 'var(--text3)', flexShrink: 0 }}>
          {folder.file_count} files · {folder.total_size_h}
        </span>
        <Button size="xs" variant="danger"
          onClick={e => { e.stopPropagation(); onDelete(folder.name) }}>
          🗑
        </Button>
      </div>

      {/* Files */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
            style={{ overflow: 'hidden', borderTop: '1px solid var(--border)' }}
          >
            {/* Sub-folders */}
            {folder.children?.map(sub => (
              <FolderCard key={sub.name} folder={sub} onDelete={onDelete} onPlay={onPlay} />
            ))}
            {/* Files */}
            {folder.files?.length > 0
              ? folder.files.map(f => (
                  <FileRow key={f.path} file={f} onClick={() => onPlay(f)} />
                ))
              : <div style={{ padding: '12px 14px', fontSize: '.75rem', color: 'var(--text3)' }}>
                  Empty folder
                </div>
            }
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ── Library page ──────────────────────────────────────────────
export default function LibraryPage() {
  const { library, loadLibrary, deleteFolder, addNotification } = useStore()
  const [playingFile, setPlayingFile] = useState(null)
  const [loading, setLoading]         = useState(false)
  const [search, setSearch]           = useState('')

  useEffect(() => {
    setLoading(true)
    loadLibrary().finally(() => setLoading(false))
  }, [])

  const handleDelete = async (name) => {
    if (!confirm(`Delete "${name}" and all its files?`)) return
    await deleteFolder(name)
    addNotification({ type: 'success', title: 'Folder deleted' })
  }

  const filtered = search
    ? library.filter(f => f.name.toLowerCase().includes(search.toLowerCase()))
    : library

  const totalSize = library.reduce((s, f) => s + (f.total_size || 0), 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Stats */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {[
          { label: 'Folders', value: library.length,            color: 'var(--accent2)' },
          { label: 'Files',   value: library.reduce((s,f) => s + (f.file_count||0), 0), color: 'var(--green2)' },
        ].map(s => (
          <div key={s.label} style={{
            flex: 1, minWidth: 100,
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--r)', padding: '10px 14px',
          }}>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '.7rem', color: 'var(--text3)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <Card>
        <CardHeader action={
          <div style={{ display: 'flex', gap: 6 }}>
            <Button size="xs" variant="ghost" onClick={() => { setLoading(true); loadLibrary().finally(() => setLoading(false)) }}>
              ↻ Refresh
            </Button>
            <a href="/api/archive/download-zip" download>
              <Button size="xs" variant="purple">⬇ Export ZIP</Button>
            </a>
          </div>
        }>
          <CardTitle icon="📁">File Library</CardTitle>
        </CardHeader>
        <CardBody>
          <input
            type="text" placeholder="Search folders…"
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ marginBottom: 14 }}
          />
          {loading
            ? <div style={{ textAlign: 'center', padding: 32 }}><Spinner /></div>
            : filtered.length === 0
            ? <Empty icon="📭" title="No downloads yet" subtitle="Start a download to see files here" />
            : filtered.map(folder => (
                <FolderCard
                  key={folder.name}
                  folder={folder}
                  onDelete={handleDelete}
                  onPlay={setPlayingFile}
                />
              ))
          }
        </CardBody>
      </Card>

      {/* Media player overlay */}
      <AnimatePresence>
        {playingFile && (
          <MediaPlayer file={playingFile} onClose={() => setPlayingFile(null)} />
        )}
      </AnimatePresence>
    </div>
  )
}
