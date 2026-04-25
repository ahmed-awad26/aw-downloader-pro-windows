import { create } from 'zustand'

const API = '/api'
let ws = null
let wsReconnectTimer = null

async function apiFetch(path, opts = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || err.error || res.statusText)
  }
  return res.json()
}

export const useStore = create((set, get) => ({

  // ── System ──────────────────────────────────────────────
  system: null,
  loadSystem: async () => {
    try {
      const data = await apiFetch('/system')
      set({ system: data })
    } catch {}
  },

  // ── Settings ────────────────────────────────────────────
  settings: null,
  loadSettings: async () => {
    try {
      const data = await apiFetch('/settings')
      set({ settings: data })
    } catch {}
  },
  saveSettings: async (patch) => {
    const data = await apiFetch('/settings', {
      method: 'POST',
      body: JSON.stringify(patch),
    })
    set({ settings: data.settings })
    return data
  },
  resetSettings: async () => {
    const data = await apiFetch('/settings/reset', { method: 'POST' })
    set({ settings: data.settings })
    return data
  },

  // ── Jobs ────────────────────────────────────────────────
  jobs: [],
  loadJobs: async () => {
    try {
      const data = await apiFetch('/downloads/jobs')
      set({ jobs: data })
    } catch {}
  },
  startDownload: async (payload) => {
    return apiFetch('/downloads/start', { method: 'POST', body: JSON.stringify(payload) })
  },
  bulkDownload: async (payload) => {
    return apiFetch('/downloads/bulk', { method: 'POST', body: JSON.stringify(payload) })
  },
  cancelJob: async (id) => {
    return apiFetch(`/downloads/jobs/${id}/cancel`, { method: 'POST' })
  },
  getJobLog: async (id) => {
    const data = await apiFetch(`/downloads/jobs/${id}/log`)
    return data.log
  },
  probeUrl: async (url) => {
    return apiFetch('/downloads/probe', { method: 'POST', body: JSON.stringify({ url }) })
  },

  _upsertJob: (job) => {
    set((s) => {
      const idx = s.jobs.findIndex(j => j.id === job.id)
      if (idx === -1) return { jobs: [job, ...s.jobs] }
      const next = [...s.jobs]
      next[idx] = { ...next[idx], ...job }
      return { jobs: next }
    })
  },

  // ── Library ─────────────────────────────────────────────
  library: [],
  loadLibrary: async () => {
    try {
      const data = await apiFetch('/library')
      set({ library: data })
    } catch {}
  },
  deleteFolder: async (path) => {
    await apiFetch(`/library/folder/${encodeURIComponent(path)}`, { method: 'DELETE' })
    get().loadLibrary()
  },

  // ── Archive ─────────────────────────────────────────────
  archiveCount: 0,
  loadArchiveCount: async () => {
    try {
      const d = await apiFetch('/archive/count')
      set({ archiveCount: d.count })
    } catch {}
  },
  clearArchive: async () => {
    await apiFetch('/archive/clear', { method: 'DELETE' })
    set({ archiveCount: 0 })
  },

  // ── Windows System (replaces Termux) ────────────────────
  windowsInfo: null,
  windowsTools: null,
  loadWindows: async () => {
    try {
      const [info, tools] = await Promise.all([
        apiFetch('/windows/info'),
        apiFetch('/windows/tools'),
      ])
      set({ windowsInfo: info, windowsTools: tools })
    } catch {}
  },
  installTool: async (tool) => {
    return apiFetch('/windows/tools/install', { method: 'POST', body: JSON.stringify({ tool }) })
  },
  runScript: async (script, lang = 'powershell') => {
    return apiFetch('/windows/run-script', { method: 'POST', body: JSON.stringify({ script, lang }) })
  },

  // ── Notifications ────────────────────────────────────────
  notifications: [],
  addNotification: (n) => {
    const id = Date.now()
    set(s => ({ notifications: [{ id, ...n }, ...s.notifications].slice(0, 20) }))
    setTimeout(() => {
      set(s => ({ notifications: s.notifications.filter(x => x.id !== id) }))
    }, n.duration || 4000)
  },

  // ── WebSocket ────────────────────────────────────────────
  wsConnected: false,
  initWS: () => {
    if (ws && ws.readyState === WebSocket.OPEN) return
    const proto = location.protocol === 'https:' ? 'wss' : 'ws'
    ws = new WebSocket(`${proto}://${location.host}/ws`)

    ws.onopen = () => {
      set({ wsConnected: true })
      clearTimeout(wsReconnectTimer)
    }

    ws.onclose = () => {
      set({ wsConnected: false })
      wsReconnectTimer = setTimeout(() => get().initWS(), 3000)
    }

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)
        const { _upsertJob, addNotification, loadArchiveCount } = get()
        switch (msg.type) {
          case 'job_added':
          case 'job_update':
          case 'job_progress':
            _upsertJob(msg.job)
            break
          case 'job_done':
            _upsertJob(msg.job)
            addNotification({
              type: msg.job.status === 'done' ? 'success' : 'error',
              title: msg.job.status === 'done' ? 'Download Complete' : 'Download Failed',
              message: msg.job.current_file || msg.job.url.slice(0, 50),
            })
            loadArchiveCount()
            break
          case 'classifier_progress':
            addNotification({ type: 'info', title: 'Classifier', message: msg.message, duration: 2000 })
            break
          case 'classifier_done':
            addNotification({ type: 'success', title: 'Classification Done', message: `${msg.results?.length || 0} files organized` })
            break
        }
      } catch {}
    }
  },
}))
