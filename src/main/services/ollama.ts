import { BrowserWindow } from 'electron'
import ollama from 'ollama'

const DEFAULT_MODEL = 'qwen2.5:7b'

export class OllamaService {
  private modelName: string

  constructor() {
    this.modelName = DEFAULT_MODEL
  }

  async checkStatus(): Promise<{
    installed: boolean
    running: boolean
    modelReady: boolean
    modelName: string
  }> {
    let running = false
    let modelReady = false

    try {
      await ollama.list()
      running = true
    } catch {
      running = false
    }

    if (running) {
      try {
        const models = await ollama.list()
        modelReady = models.models.some((m: { name: string }) =>
          m.name.includes(this.modelName.split(':')[0])
        )
      } catch {
        modelReady = false
      }
    }

    return {
      installed: running,
      running,
      modelReady,
      modelName: this.modelName
    }
  }

  async pullModel(modelName: string, mainWindow: BrowserWindow): Promise<void> {
    this.modelName = modelName
    const stream = await ollama.pull({ model: modelName, stream: true })

    for await (const chunk of stream) {
      if (chunk.status === 'pulling') {
        const progress = chunk.total ? Math.round((chunk.completed / chunk.total) * 100) : 0
        mainWindow.webContents.send('ollama:download-progress', {
          status: chunk.status,
          progress
        })
      } else {
        mainWindow.webContents.send('ollama:download-progress', {
          status: chunk.status,
          progress: 0
        })
      }
    }

    mainWindow.webContents.send('ollama:download-progress', {
      status: 'complete',
      progress: 100
    })
  }

  async generateOutline(topic: string): Promise<string> {
    const prompt = `你是一位专业的医学PPT制作助手。请根据以下主题，生成一份专业的医学PPT大纲。

要求：
1. 生成8-12页幻灯片的大纲
2. 第一页为标题页
3. 最后一页为总结页
4. 每页幻灯片包含标题和3-5个要点
5. 内容要专业、准确、有逻辑性
6. 严格按照JSON格式输出，不要输出其他内容

输出格式如下：
{
  "title": "PPT主标题",
  "subtitle": "副标题",
  "slides": [
    {
      "title": "幻灯片标题",
      "bulletPoints": ["要点1", "要点2", "要点3"],
      "notes": "演讲者备注",
      "layout": "title"
    }
  ]
}

layout字段可选值：title（标题页）、content（内容页）、two-column（双栏页）、image（图片页）
第一页layout必须为"title"，其余页一般为"content"。

主题：${topic}`

    const response = await ollama.chat({
      model: this.modelName,
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      format: 'json'
    })

    return response.message.content
  }

  async expandContent(slideTitle: string, bulletPoints: string[]): Promise<string> {
    const prompt = `你是一位专业的医学PPT制作助手。请为以下幻灯片扩展内容。

幻灯片标题：${slideTitle}
当前要点：${bulletPoints.join('、')}

请为每个要点扩展2-3句详细的演讲者备注，使内容更加丰富和专业。
严格按照JSON格式输出：
{
  "expandedNotes": "扩展后的演讲者备注，可以包含多个段落",
  "additionalPoints": ["补充要点1", "补充要点2"]
}`

    const response = await ollama.chat({
      model: this.modelName,
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      format: 'json'
    })

    return response.message.content
  }

  async refineOutline(outlineJson: string): Promise<string> {
    const prompt = `你是一位专业的医学PPT制作助手。请优化以下PPT大纲，使其更加专业、逻辑清晰、内容完整。

当前大纲：
${outlineJson}

请优化大纲，可以：
1. 调整幻灯片顺序使逻辑更清晰
2. 补充遗漏的重要内容
3. 精简冗余内容
4. 优化标题和要点的表述

严格按照相同的JSON格式输出，不要输出其他内容。`

    const response = await ollama.chat({
      model: this.modelName,
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      format: 'json'
    })

    return response.message.content
  }
}
