import { BrowserWindow } from 'electron'
import { exec, spawn } from 'child_process'
import { promisify } from 'util'
import { existsSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import { request } from 'https'
import { createWriteStream } from 'fs'

const execAsync = promisify(exec)

export class OllamaInstaller {
  private getOllamaPath(): string {
    const programFiles = process.env['ProgramFiles'] || 'C:\\Program Files'
    return join(programFiles, 'Ollama', 'ollama.exe')
  }

  async isOllamaInstalled(): Promise<boolean> {
    try {
      const { stdout } = await execAsync('where ollama', { windowsHide: true })
      return stdout.trim().length > 0
    } catch {
      return existsSync(this.getOllamaPath())
    }
  }

  async install(mainWindow: BrowserWindow): Promise<boolean> {
    const isInstalled = await this.isOllamaInstalled()
    if (isInstalled) {
      return true
    }

    const tempDir = app.getPath('temp')
    const installerPath = join(tempDir, 'OllamaSetup.exe')

    mainWindow.webContents.send('ollama:install-progress', {
      status: 'downloading',
      message: '正在下载Ollama安装程序...'
    })

    try {
      await this.downloadOllama(installerPath, mainWindow)

      mainWindow.webContents.send('ollama:install-progress', {
        status: 'installing',
        message: '正在安装Ollama，请等待...'
      })

      await execAsync(`"${installerPath}" /S`, { windowsHide: true })

      mainWindow.webContents.send('ollama:install-progress', {
        status: 'installed',
        message: 'Ollama安装完成'
      })

      return true
    } catch (error) {
      mainWindow.webContents.send('ollama:install-progress', {
        status: 'error',
        message: `安装失败：${error}`
      })
      return false
    }
  }

  private downloadOllama(destPath: string, mainWindow: BrowserWindow): Promise<void> {
    return new Promise((resolve, reject) => {
      const url = 'https://ollama.com/download/OllamaSetup.exe'

      const followRedirect = (currentUrl: string) => {
        request(currentUrl, (response) => {
          if (response.statusCode === 301 || response.statusCode === 302) {
            const redirectUrl = response.headers.location
            if (redirectUrl) {
              followRedirect(redirectUrl)
              return
            }
          }

          if (response.statusCode !== 200) {
            reject(new Error(`Download failed with status ${response.statusCode}`))
            return
          }

          const totalSize = parseInt(response.headers['content-length'] || '0', 10)
          let downloadedSize = 0
          const file = createWriteStream(destPath)

          response.on('data', (chunk: Buffer) => {
            downloadedSize += chunk.length
            const progress = totalSize ? Math.round((downloadedSize / totalSize) * 100) : 0
            mainWindow.webContents.send('ollama:install-progress', {
              status: 'downloading',
              message: `正在下载Ollama... ${progress}%`,
              progress
            })
          })

          response.pipe(file)

          file.on('finish', () => {
            file.close()
            resolve()
          })

          file.on('error', (err) => {
            reject(err)
          })
        }).on('error', (err) => {
          reject(err)
        }).end()
      }

      followRedirect(url)
    })
  }

  async startOllama(): Promise<boolean> {
    try {
      const isInstalled = await this.isOllamaInstalled()
      if (!isInstalled) {
        return false
      }

      const ollamaPath = await this.getOllamaExePath()

      return new Promise((resolve) => {
        const proc = spawn(ollamaPath, ['serve'], {
          detached: true,
          stdio: 'ignore',
          windowsHide: true
        })
        proc.unref()

        setTimeout(async () => {
          try {
            const { stdout } = await execAsync('ollama list', { windowsHide: true })
            resolve(stdout !== undefined)
          } catch {
            resolve(false)
          }
        }, 3000)
      })
    } catch {
      return false
    }
  }

  private async getOllamaExePath(): Promise<string> {
    try {
      const { stdout } = await execAsync('where ollama', { windowsHide: true })
      return stdout.trim().split('\n')[0].trim()
    } catch {
      return this.getOllamaPath()
    }
  }
}
