import { useState, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useStore } from './store/index.js'
import AnimatedBackground from './components/AnimatedBackground.jsx'
import Layout from './components/Layout.jsx'
import { NotificationToast } from './components/UI.jsx'
import DownloadPage from './pages/DownloadPage.jsx'
import JobsPage     from './pages/JobsPage.jsx'
import LibraryPage  from './pages/LibraryPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import WindowsPage  from './pages/WindowsPage.jsx'
import SystemPage   from './pages/SystemPage.jsx'

const PAGES = {
  download: DownloadPage,
  jobs:     JobsPage,
  library:  LibraryPage,
  settings: SettingsPage,
  windows:  WindowsPage,
  system:   SystemPage,
}

export default function App() {
  const [page, setPage] = useState('download')
  const { initWS, loadSystem, loadSettings, loadJobs, loadArchiveCount, notifications } = useStore()

  useEffect(() => {
    initWS()
    loadSystem()
    loadSettings()
    loadJobs()
    loadArchiveCount()
    const iv = setInterval(() => { loadSystem(); loadJobs() }, 5000)
    return () => clearInterval(iv)
  }, [])

  const PageComponent = PAGES[page] || DownloadPage

  return (
    <>
      <AnimatedBackground />
      <Layout page={page} setPage={setPage}>
        <PageComponent />
      </Layout>
      <AnimatePresence>
        <NotificationToast notifications={notifications} />
      </AnimatePresence>
    </>
  )
}
