import React from 'react'
import { useStore } from '../store/useStore'

export const ModelStatus: React.FC = () => {
  const ollamaStatus = useStore((s) => s.ollamaStatus)

  if (ollamaStatus.running && ollamaStatus.modelReady) {
    return <span className="tag tag-success">● AI就绪</span>
  }
  if (ollamaStatus.running) {
    return <span className="tag tag-processing">● 服务运行中</span>
  }
  return <span className="tag tag-error">● 未连接</span>
}
