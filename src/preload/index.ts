import { contextBridge, ipcRenderer } from 'electron'

export interface ElectronAPI {
  ollamaCheckStatus: () => Promise<{
    installed: boolean
    running: boolean
    modelReady: boolean
    modelName: string
  }>
  ollamaInstall: () => Promise<boolean>
  ollamaPullModel: (modelName: string) => Promise<void>
  ollamaStart: () => Promise<boolean>
  aiGenerateOutline: (topic: string) => Promise<string>
  aiExpandContent: (slideTitle: string, bulletPoints: string[]) => Promise<string>
  aiRefineOutline: (outlineJson: string) => Promise<string>
  pptExport: (outline: unknown) => Promise<string | null>
  pptGenerate: (outlineJson: string, templateJson: string) => Promise<unknown>
  pptSave: (outlineJson: string, templateJson: string) => Promise<string | null>
  pptExportPreview: (outlineJson: string, templateJson: string) => Promise<unknown[]>
  onOllamaDownloadProgress: (callback: (data: { status: string; progress: number }) => void) => () => void
  onOllamaInstallProgress: (callback: (data: { status: string; message: string; progress?: number }) => void) => () => void
}

const api: ElectronAPI = {
  ollamaCheckStatus: () => ipcRenderer.invoke('ollama:check-status'),
  ollamaInstall: () => ipcRenderer.invoke('ollama:install'),
  ollamaPullModel: (modelName: string) => ipcRenderer.invoke('ollama:pull-model', modelName),
  ollamaStart: () => ipcRenderer.invoke('ollama:start'),
  aiGenerateOutline: (topic: string) => ipcRenderer.invoke('ai:generate-outline', topic),
  aiExpandContent: (slideTitle: string, bulletPoints: string[]) =>
    ipcRenderer.invoke('ai:expand-content', slideTitle, bulletPoints),
  aiRefineOutline: (outlineJson: string) => ipcRenderer.invoke('ai:refine-outline', outlineJson),
  pptExport: (outline: unknown) => ipcRenderer.invoke('ppt:export', outline),
  pptGenerate: (outlineJson: string, templateJson: string) =>
    ipcRenderer.invoke('ppt:generate', outlineJson, templateJson),
  pptSave: (outlineJson: string, templateJson: string) =>
    ipcRenderer.invoke('ppt:save', outlineJson, templateJson),
  pptExportPreview: (outlineJson: string, templateJson: string) =>
    ipcRenderer.invoke('ppt:export-preview', outlineJson, templateJson),
  onOllamaDownloadProgress: (callback) => {
    const handler = (_event: Electron.IpcRendererEvent, data: { status: string; progress: number }) => callback(data)
    ipcRenderer.on('ollama:download-progress', handler)
    return () => ipcRenderer.removeListener('ollama:download-progress', handler)
  },
  onOllamaInstallProgress: (callback) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      data: { status: string; message: string; progress?: number }
    ) => callback(data)
    ipcRenderer.on('ollama:install-progress', handler)
    return () => ipcRenderer.removeListener('ollama:install-progress', handler)
  }
}

contextBridge.exposeInMainWorld('electronAPI', api)
