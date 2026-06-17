// 首屏:顶部欢迎语 + ChatShell(占位假数据演示气泡)+ 底部免责声明
import ChatShell, { type ChatMessage } from './components/ChatShell'
import Disclaimer from './components/Disclaimer'

// 演示用占位对话 —— 仅用于验证气泡样式,后续轮次替换为真实问答
const demoMessages: ChatMessage[] = [
  // 首屏顶部欢迎语
  { role: 'bot', content: '你好,我是你的财富罗盘' },
  {
    role: 'bot',
    content: '我们先来摸清你的现金流,不用紧张,一步步来。你目前大概有多少积蓄?',
  },
  { role: 'user', content: '差不多 5 万吧' },
  {
    role: 'bot',
    content: '很好,有积蓄就是好的开始。那你每月固定收入(税后)大概是多少?',
  },
]

export default function App() {
  return (
    <div className="min-h-screen bg-bg font-sans text-text">
      {/* 居中卡片外壳,与 Disclaimer 同宽对齐 */}
      <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col">
        <div className="flex-1">
          <ChatShell progress={30} messages={demoMessages} />
        </div>
        {/* 免责声明常驻首屏底部 */}
        <Disclaimer />
      </div>
    </div>
  )
}
