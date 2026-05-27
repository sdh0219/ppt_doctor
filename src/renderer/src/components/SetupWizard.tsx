import React, { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'

interface SetupWizardProps {
  onSetupComplete: () => void
}

export const SetupWizard: React.FC<SetupWizardProps> = ({ onSetupComplete }) => {
  const [currentStep, setCurrentStep] = useState(0)
  const [installProgress, setInstallProgress] = useState(0)
  const [installMessage, setInstallMessage] = useState('')
  const [downloadProgress, setDownloadProgress] = useState(0)
  const [downloadStatus, setDownloadStatus] = useState('')
  const [error, setError] = useState('')
  const setOllamaStatus = useStore((s) => s.setOllamaStatus)

  useEffect(() => {
    const unsubInstall = window.electronAPI.onOllamaInstallProgress((data) => {
      setInstallMessage(data.message)
      if (data.progress !== undefined) setInstallProgress(data.progress)
      if (data.status === 'installed') setCurrentStep(1)
      if (data.status === 'error') setError(data.message)
    })

    const unsubDownload = window.electronAPI.onOllamaDownloadProgress((data) => {
      setDownloadProgress(data.progress)
      setDownloadStatus(data.status)
      if (data.status === 'complete') setCurrentStep(2)
    })

    return () => { unsubInstall(); unsubDownload() }
  }, [])

  const handleInstallOllama = async () => {
    setError('')
    try {
      const result = await window.electronAPI.ollamaInstall()
      if (result) setCurrentStep(1)
    } catch (err) {
      setError(`安装失败：${err}`)
    }
  }

  const handleStartOllama = async () => {
    setError('')
    try {
      const result = await window.electronAPI.ollamaStart()
      if (result) {
        setOllamaStatus({ running: true })
        setCurrentStep(2)
      } else {
        setError('Ollama启动失败，请手动启动Ollama后重试')
      }
    } catch (err) {
      setError(`启动失败：${err}`)
    }
  }

  const handlePullModel = async () => {
    setError('')
    setOllamaStatus({ downloading: true })
    try {
      await window.electronAPI.ollamaPullModel('qwen2.5:7b')
      setOllamaStatus({ downloading: false, modelReady: true })
      setCurrentStep(3)
    } catch (err) {
      setOllamaStatus({ downloading: false })
      setError(`模型下载失败：${err}`)
    }
  }

  const steps = ['安装Ollama', '启动服务', '下载模型', '完成']

  return (
    <div style={{
      width: '100vw', height: '100vh',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #1B3A5C 0%, #2E86AB 100%)'
    }}>
      <div style={{
        background: '#fff', borderRadius: 16, padding: '48px 56px',
        width: 520, boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🏥</div>
          <h2 style={{ marginBottom: 4, color: '#1B3A5C' }}>PPT医生 - 首次配置</h2>
          <p style={{ color: '#999', fontSize: 14 }}>需要安装AI模型引擎才能使用，只需配置一次</p>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 32, justifyContent: 'center' }}>
          {steps.map((step, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              color: i <= currentStep ? '#1B3A5C' : '#ccc',
              fontWeight: i === currentStep ? 'bold' : 'normal',
              fontSize: 13
            }}>
              <span style={{
                width: 22, height: 22, borderRadius: '50%',
                background: i < currentStep ? '#52c41a' : i === currentStep ? '#1B3A5C' : '#e8e8e8',
                color: i <= currentStep ? '#fff' : '#999',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11
              }}>
                {i < currentStep ? '✓' : i + 1}
              </span>
              <span>{step}</span>
              {i < steps.length - 1 && <span style={{ color: '#d9d9d9', margin: '0 4px' }}>—</span>}
            </div>
          ))}
        </div>

        {error && (
          <div style={{
            background: '#fff2f0', border: '1px solid #ffccc7', borderRadius: 6,
            padding: '8px 12px', marginBottom: 16, color: '#ff4d4f', fontSize: 13
          }}>
            ⚠ {error}
          </div>
        )}

        {currentStep === 0 && (
          <div style={{ textAlign: 'center' }}>
            {installMessage ? (
              <div>
                <div className="progress-bar" style={{ marginBottom: 8 }}>
                  <div className="progress-bar-fill" style={{ width: `${installProgress}%` }} />
                </div>
                <p style={{ color: '#666', fontSize: 13 }}>{installMessage}</p>
              </div>
            ) : (
              <div>
                <p style={{ color: '#666', fontSize: 14, marginBottom: 16, lineHeight: 1.6 }}>
                  Ollama是一个开源的本地AI模型运行引擎，<br />安装后可在本地运行AI模型，无需联网。
                </p>
                <button className="btn btn-primary btn-lg" onClick={handleInstallOllama}>
                  📥 自动安装Ollama
                </button>
                <p style={{ color: '#999', fontSize: 12, marginTop: 12 }}>
                  也可以手动安装：访问 ollama.com 下载安装
                </p>
              </div>
            )}
          </div>
        )}

        {currentStep === 1 && (
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: '#666', fontSize: 14, marginBottom: 16 }}>
              Ollama已安装成功，现在需要启动Ollama服务。
            </p>
            <button className="btn btn-primary btn-lg" onClick={handleStartOllama}>
              🚀 启动Ollama服务
            </button>
          </div>
        )}

        {currentStep === 2 && (
          <div style={{ textAlign: 'center' }}>
            {downloadStatus === 'pulling' ? (
              <div>
                <div className="progress-bar" style={{ marginBottom: 8 }}>
                  <div className="progress-bar-fill" style={{ width: `${downloadProgress}%` }} />
                </div>
                <p style={{ color: '#666', fontSize: 13 }}>正在下载AI模型（qwen2.5:7b），约4.7GB，请耐心等待...</p>
              </div>
            ) : (
              <div>
                <p style={{ color: '#666', fontSize: 14, marginBottom: 16, lineHeight: 1.6 }}>
                  现在需要下载AI模型（Qwen2.5-7B），<br />这是一个优秀的中文语言模型，约4.7GB。
                </p>
                <button className="btn btn-primary btn-lg" onClick={handlePullModel}>
                  📥 下载Qwen2.5-7B模型
                </button>
                <p style={{ color: '#999', fontSize: 12, marginTop: 12 }}>
                  模型下载完成后，所有AI功能均在本地运行，无需联网
                </p>
              </div>
            )}
          </div>
        )}

        {currentStep === 3 && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48, color: '#52c41a', marginBottom: 12 }}>✅</div>
            <h3 style={{ marginBottom: 8 }}>配置完成！</h3>
            <p style={{ color: '#666', fontSize: 14, marginBottom: 20 }}>所有组件已就绪，可以开始使用PPT医生了</p>
            <button className="btn btn-primary btn-lg" onClick={onSetupComplete}>
              开始使用
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
