import React, { useEffect, useState } from 'react'
import { useStore } from './store/useStore'
import { SetupWizard } from './components/SetupWizard'
import { MainLayout } from './components/MainLayout'
import './styles/global.css'

const App: React.FC = () => {
  const [checking, setChecking] = useState(true)
  const ollamaStatus = useStore((s) => s.ollamaStatus)
  const setOllamaStatus = useStore((s) => s.setOllamaStatus)

  useEffect(() => {
    checkOllamaStatus()
  }, [])

  const checkOllamaStatus = async () => {
    try {
      const status = await window.electronAPI.ollamaCheckStatus()
      setOllamaStatus({
        installed: status.installed,
        running: status.running,
        modelReady: status.modelReady,
        modelName: status.modelName
      })
    } catch {
      setOllamaStatus({ installed: false, running: false, modelReady: false })
    } finally {
      setChecking(false)
    }
  }

  if (checking) {
    return (
      <div style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1B3A5C 0%, #2E86AB 100%)'
      }}>
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🏥</div>
          <div style={{ fontSize: 24, fontWeight: 'bold' }}>PPT医生</div>
          <div style={{ fontSize: 14, marginTop: 8, opacity: 0.8 }}>正在初始化...</div>
        </div>
      </div>
    )
  }

  if (ollamaStatus.running && ollamaStatus.modelReady) {
    return <MainLayout />
  }

  return <SetupWizard onSetupComplete={checkOllamaStatus} />
}

export default App
