// 首屏:介绍首页(Intro)→ 点击开始 → 对话流(ChatShell)。
// 用 useState 控制 'intro' | 'chat' 两个视图切换。
import { useState } from 'react'
import ChatShell from './components/ChatShell'
import Intro from './components/Intro'

type View = 'intro' | 'chat'

export default function App() {
  const [view, setView] = useState<View>('intro')

  return (
    <div className="min-h-screen bg-ink font-sans text-parchment">
      {view === 'intro' ? (
        <Intro onStart={() => setView('chat')} />
      ) : (
        <ChatShell />
      )}
    </div>
  )
}
