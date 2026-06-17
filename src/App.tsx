// 首屏:ChatShell(真实引导式对话流)
// 首屏免责提示由 ChatShell 在对话阶段底部渲染,确保开屏即可见。
import ChatShell from './components/ChatShell'

export default function App() {
  return (
    <div className="min-h-screen bg-bg font-sans text-text">
      <ChatShell />
    </div>
  )
}
