// 首屏:ChatShell(真实引导式对话流)+ 底部免责声明
import ChatShell from './components/ChatShell'
import Disclaimer from './components/Disclaimer'

export default function App() {
  return (
    <div className="min-h-screen bg-bg font-sans text-text">
      {/* 居中卡片外壳,与 Disclaimer 同宽对齐 */}
      <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col">
        <div className="flex-1">
          <ChatShell />
        </div>
        {/* 免责声明常驻首屏底部 */}
        <Disclaimer />
      </div>
    </div>
  )
}
