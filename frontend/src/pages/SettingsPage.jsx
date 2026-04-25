import { useState, useEffect } from 'react'
import { useStore } from '../store/index.js'
import {
  Card, CardHeader, CardTitle, CardBody,
  Button, Toggle, Field, SectionTitle,
} from '../components/UI.jsx'

function FieldGroup({ children }) {
  return (
    <div style={{
      background: 'var(--surface2)', border: '1px solid var(--border2)',
      borderRadius: 'var(--r)', overflow: 'hidden', marginBottom: 12,
    }}>
      {children}
    </div>
  )
}

function FieldRow({ children, cols = 2, style }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gap: 12, padding: '12px 14px',
      borderBottom: '1px solid var(--border)',
      ...style,
    }}>
      {children}
    </div>
  )
}

export default function SettingsPage() {
  const { settings, loadSettings, saveSettings, resetSettings, addNotification, archiveCount, loadArchiveCount, clearArchive } = useStore()

  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadSettings()
    loadArchiveCount()
  }, [])

  useEffect(() => {
    if (settings && !form) setForm({ ...settings })
  }, [settings])

  if (!form) return <div style={{ color: 'var(--text3)', padding: 24 }}>Loading settings…</div>

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const v   = (k) => form[k] ?? ''
  const b   = (k) => Boolean(form[k])

  const handleSave = async () => {
    setSaving(true)
    try {
      await saveSettings(form)
      addNotification({ type: 'success', title: '✓ Settings saved' })
    } catch(e) {
      addNotification({ type: 'error', title: 'Save failed', message: e.message })
    }
    setSaving(false)
  }

  const handleReset = async () => {
    if (!confirm('Reset all settings to defaults?')) return
    await resetSettings()
    addNotification({ type: 'info', title: 'Settings reset to defaults' })
  }

  const handleClearArc = async () => {
    if (!confirm('Clear master archive? All videos can be re-downloaded.')) return
    await clearArchive()
    addNotification({ type: 'success', title: 'Archive cleared' })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* ── General ── */}
      <Card>
        <CardHeader><CardTitle icon="⚙">General</CardTitle></CardHeader>
        <CardBody>
          <SectionTitle>Paths</SectionTitle>
          <FieldGroup>
            <FieldRow cols={1}>
              <Field label="Download Root Folder" hint="Where all files are saved on device">
                <input type="text" value={v('download_root')} onChange={e => set('download_root', e.target.value)}
                  placeholder="/sdcard/Download/AW-DL" />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Web UI Port" hint="Restart required after change">
                <input type="number" value={v('web_port')} onChange={e => set('web_port', e.target.value)}
                  placeholder="8765" min="1024" max="65535" />
              </Field>
              <Field label="Output Filename Template" hint="yt-dlp %(title)s %(id)s tokens">
                <input type="text" value={v('output_template')} onChange={e => set('output_template', e.target.value)}
                  placeholder="%(title)s [%(id)s].%(ext)s" />
              </Field>
            </FieldRow>
          </FieldGroup>

          <SectionTitle>Web UI</SectionTitle>
          <FieldGroup>
            <div style={{ padding: '4px 14px' }}>
              <Toggle
                checked={b('web_autostart')}
                onChange={v => set('web_autostart', v)}
                label="Auto-start Web UI with TUI"
                description="Web server launches automatically when running awdl in Termux"
              />
            </div>
          </FieldGroup>
        </CardBody>
      </Card>

      {/* ── Download Engine ── */}
      <Card>
        <CardHeader><CardTitle icon="⬇">Download Engine</CardTitle></CardHeader>
        <CardBody>
          <SectionTitle>Performance</SectionTitle>
          <FieldGroup>
            <FieldRow cols={3}>
              <Field label="Concurrent Fragments" hint="Parallel download parts">
                <input type="number" value={v('concurrent_frags')} onChange={e => set('concurrent_frags', e.target.value)}
                  min="1" max="16" />
              </Field>
              <Field label="Retries">
                <input type="number" value={v('retries')} onChange={e => set('retries', e.target.value)}
                  min="1" max="50" />
              </Field>
              <Field label="Fragment Retries">
                <input type="number" value={v('fragment_retries')} onChange={e => set('fragment_retries', e.target.value)}
                  min="1" max="50" />
              </Field>
            </FieldRow>
            <FieldRow cols={3}>
              <Field label="Retry Sleep (s)">
                <input type="number" value={v('retry_sleep')} onChange={e => set('retry_sleep', e.target.value)}
                  min="1" max="60" />
              </Field>
              <Field label="Sleep Between DL (s)">
                <input type="text" value={v('sleep_interval')} onChange={e => set('sleep_interval', e.target.value)}
                  placeholder="e.g. 2" />
              </Field>
              <Field label="Max Sleep (s)">
                <input type="text" value={v('max_sleep_interval')} onChange={e => set('max_sleep_interval', e.target.value)}
                  placeholder="e.g. 5" />
              </Field>
            </FieldRow>
            <FieldRow cols={3}>
              <Field label="Max Concurrent Jobs">
                <input type="number" value={v('max_concurrent_jobs')} onChange={e => set('max_concurrent_jobs', e.target.value)}
                  min="1" max="10" />
              </Field>
              <Field label="Rate Limit">
                <input type="text" value={v('rate_limit')} onChange={e => set('rate_limit', e.target.value)}
                  placeholder="2M  500K  empty=unlimited" />
              </Field>
              <Field label="Merge Format">
                <select value={v('merge_format')} onChange={e => set('merge_format', e.target.value)}>
                  <option value="mp4">mp4</option>
                  <option value="mkv">mkv</option>
                  <option value="webm">webm</option>
                  <option value="">auto</option>
                </select>
              </Field>
            </FieldRow>
          </FieldGroup>

          <SectionTitle>Metadata & Embedding</SectionTitle>
          <FieldGroup>
            <div style={{ padding: '4px 14px' }}>
              <Toggle checked={b('embed_metadata')} onChange={v => set('embed_metadata', v)}
                label="Embed metadata" description="--add-metadata: title, artist, date…" />
              <Toggle checked={b('embed_thumbnail')} onChange={v => set('embed_thumbnail', v)}
                label="Embed thumbnail" description="--embed-thumbnail (video files)" />
              <Toggle checked={b('write_thumbnail')} onChange={v => set('write_thumbnail', v)}
                label="Write thumbnail file" description="Save cover art as separate image" />
              <Toggle checked={b('embed_subs')} onChange={v => set('embed_subs', v)}
                label="Embed subtitles" description="--write-subs --embed-subs" />
              <Toggle checked={b('write_description')} onChange={v => set('write_description', v)}
                label="Write description" description="Save video description as .description file" />
            </div>
            <FieldRow cols={1} style={{ borderTop: '1px solid var(--border)' }}>
              <Field label="Subtitle Languages">
                <input type="text" value={v('sub_langs')} onChange={e => set('sub_langs', e.target.value)}
                  placeholder="en,ar" />
              </Field>
            </FieldRow>
          </FieldGroup>

          <SectionTitle>Default Filters</SectionTitle>
          <FieldGroup>
            <FieldRow>
              <Field label="Date After (YYYYMMDD)">
                <input type="text" value={v('date_after')} onChange={e => set('date_after', e.target.value)}
                  placeholder="20240101" />
              </Field>
              <Field label="Date Before (YYYYMMDD)">
                <input type="text" value={v('date_before')} onChange={e => set('date_before', e.target.value)}
                  placeholder="20241231" />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Default Playlist Start">
                <input type="number" value={v('playlist_start')} onChange={e => set('playlist_start', e.target.value)}
                  placeholder="1" />
              </Field>
              <Field label="Default Playlist End">
                <input type="number" value={v('playlist_end')} onChange={e => set('playlist_end', e.target.value)}
                  placeholder="e.g. 100" />
              </Field>
            </FieldRow>
          </FieldGroup>
        </CardBody>
      </Card>

      {/* ── Network ── */}
      <Card>
        <CardHeader><CardTitle icon="🌐">Network</CardTitle></CardHeader>
        <CardBody>
          <FieldGroup>
            <FieldRow>
              <Field label="Proxy">
                <input type="text" value={v('proxy')} onChange={e => set('proxy', e.target.value)}
                  placeholder="socks5://127.0.0.1:1080" />
              </Field>
              <Field label="Cookies File">
                <input type="text" value={v('cookies_file')} onChange={e => set('cookies_file', e.target.value)}
                  placeholder="/sdcard/cookies.txt" />
              </Field>
            </FieldRow>
            <FieldRow cols={1}>
              <Field label="Cookies from Browser" hint="Extract cookies from installed browser">
                <select value={v('cookies_browser')} onChange={e => set('cookies_browser', e.target.value)}>
                  <option value="">None</option>
                  <option value="chrome">Chrome</option>
                  <option value="firefox">Firefox</option>
                  <option value="chromium">Chromium</option>
                </select>
              </Field>
            </FieldRow>
          </FieldGroup>
        </CardBody>
      </Card>

      {/* ── Extra Features ── */}
      <Card>
        <CardHeader><CardTitle icon="✨">Extra Features</CardTitle></CardHeader>
        <CardBody>
          <FieldGroup>
            <div style={{ padding: '4px 14px' }}>
              <Toggle checked={b('sponsorblock')} onChange={v => set('sponsorblock', v)}
                label="SponsorBlock" description="Remove sponsor, intro, outro, self-promo segments" />
              <Toggle checked={b('geo_bypass')} onChange={v => set('geo_bypass', v)}
                label="Geo Bypass" description="--geo-bypass: bypass geographic restrictions" />
              <Toggle checked={b('prefer_free_fmts')} onChange={v => set('prefer_free_fmts', v)}
                label="Prefer Free Formats" description="Prefer webm/opus over mp4/aac when equal quality" />
              <Toggle checked={b('keep_video')} onChange={v => set('keep_video', v)}
                label="Keep Video After Audio Extract" description="--keep-video after MP3/M4A extract" />
              <Toggle checked={b('clean_junk')} onChange={v => set('clean_junk', v)}
                label="Clean Junk Files" description="Auto-delete .webp .json .description .part after download" />
              <Toggle checked={b('notifications')} onChange={v => set('notifications', v)}
                label="Termux Notifications" description="Show notification on download complete (needs termux-api)" />
            </div>
          </FieldGroup>
        </CardBody>
      </Card>

      {/* ── Archive ── */}
      <Card>
        <CardHeader><CardTitle icon="🗃">Archive</CardTitle></CardHeader>
        <CardBody>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: 12, padding: '8px 0', flexWrap: 'wrap',
          }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '.85rem' }}>Master Archive</div>
              <div style={{ fontSize: '.73rem', color: 'var(--text3)', marginTop: 3 }}>
                <span style={{ color: 'var(--accent2)', fontWeight: 700 }}>{archiveCount.toLocaleString()}</span>
                {' '}entries — prevents re-downloading already saved videos
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <a href="/api/archive/export" download>
                <Button size="sm" variant="ghost">⬇ Export</Button>
              </a>
              <Button size="sm" variant="danger" onClick={handleClearArc}>🗑 Clear Archive</Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* ── Actions ── */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Button variant="primary" size="md" loading={saving} onClick={handleSave}
          style={{ flex: 1 }} icon="💾">
          Save Settings
        </Button>
        <Button variant="ghost" size="md" onClick={handleReset} icon="↺">
          Reset Defaults
        </Button>
      </div>

    </div>
  )
}
