import { ipcMain, dialog, BrowserWindow } from 'electron'
import { OllamaService } from '../services/ollama'
import { PptGenerator } from '../services/pptGenerator'
import { OllamaInstaller } from '../services/ollamaInstaller'

const ollamaService = new OllamaService()
const pptGenerator = new PptGenerator()
const ollamaInstaller = new OllamaInstaller()

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  ipcMain.handle('ollama:check-status', async () => {
    return ollamaService.checkStatus()
  })

  ipcMain.handle('ollama:install', async () => {
    return ollamaInstaller.install(mainWindow)
  })

  ipcMain.handle('ollama:pull-model', async (_event, modelName: string) => {
    return ollamaService.pullModel(modelName, mainWindow)
  })

  ipcMain.handle('ollama:start', async () => {
    return ollamaInstaller.startOllama()
  })

  ipcMain.handle('ai:generate-outline', async (_event, topic: string) => {
    return ollamaService.generateOutline(topic)
  })

  ipcMain.handle('ai:expand-content', async (_event, slideTitle: string, bulletPoints: string[]) => {
    return ollamaService.expandContent(slideTitle, bulletPoints)
  })

  ipcMain.handle('ai:refine-outline', async (_event, outlineJson: string) => {
    return ollamaService.refineOutline(outlineJson)
  })

  ipcMain.handle('ppt:export', async (_event, outline: unknown) => {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: '导出PPT',
      defaultPath: '医学演示文稿.pptx',
      filters: [{ name: 'PowerPoint', extensions: ['pptx'] }]
    })
    if (canceled || !filePath) return null
    const template = {
      name: '专业蓝',
      primaryColor: '1B3A5C',
      secondaryColor: '2E86AB',
      accentColor: 'A23B72',
      fontTitle: 'Microsoft YaHei',
      fontBody: 'Microsoft YaHei',
      backgroundColor: 'FFFFFF'
    }
    return pptGenerator.saveToFile(outline as any, template, filePath)
  })

  ipcMain.handle('ppt:generate', async (_event, outlineJson: string, templateJson: string) => {
    const outline = JSON.parse(outlineJson)
    const template = JSON.parse(templateJson)
    const result = await pptGenerator.generate(outline, template)
    return result
  })

  ipcMain.handle('ppt:save', async (_event, outlineJson: string, templateJson: string) => {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: '保存PPT',
      defaultPath: '医学演示文稿.pptx',
      filters: [{ name: 'PowerPoint', extensions: ['pptx'] }]
    })
    if (canceled || !filePath) return null
    const outline = JSON.parse(outlineJson)
    const template = JSON.parse(templateJson)
    return pptGenerator.saveToFile(outline, template, filePath)
  })

  ipcMain.handle('ppt:export-preview', async (_event, outlineJson: string, templateJson: string) => {
    const outline = JSON.parse(outlineJson)
    const template = JSON.parse(templateJson)
    return pptGenerator.generatePreviewData(outline, template)
  })
}
