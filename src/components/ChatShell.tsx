// 对话式主壳 —— 移动端优先,居中卡片,深色 Obsidian 风
// 本轮仅做交互骨架(气泡 + 进度条 + 输入区占位),问答逻辑留待后续轮次
import type { ReactNode } from 'react'

export interface ChatMessage {
  role: 'bot' | 'user'
  content: ReactNode
}

interface ChatShellProps {
  /** 对话推进进度 0-100,驱动顶部紫色细进度条 */
  progress?: number
  /** 消息流(演示用占位假数据由上层传入) */
  messages?: ChatMessage[]
}

export default function ChatShell({
  progress = 0,
  messages = [],
}: ChatShellProps) {
  const clamped = Math.max(0, Math.min(100, progress))

  return (
    <div className="flex justify-center bg-bg">
      {/* 居中卡片:移动端铺满,桌面端最大 480px;自然文档流,免责声明在首屏底部可见 */}
      <div className="relative flex w-full max-w-[480px] flex-col bg-bg">
        {/* 顶部细进度条(紫色) */}
        <div className="absolute inset-x-0 top-0 z-10 h-[3px] bg-border/40">
          <div
            className="h-full bg-primary transition-all duration-500 ease-out"
            style={{ width: `${clamped}%` }}
          />
        </div>

        {/* 消息流区域 */}
        <main className="px-4 pt-6 pb-4 space-y-3">
          {messages.map((msg, i) => (
            <Bubble key={i} role={msg.role}>
              {msg.content}
            </Bubble>
          ))}
        </main>

        {/* 底部输入区占位 */}
        <footer className="border-t border-border bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 rounded-xl border border-border bg-bg px-4 py-2.5 text-sm text-textMuted">
              在这里输入你的回答…
            </div>
            <button
              type="button"
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-primaryLight active:scale-[0.98]"
            >
              发送
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

// 气泡:机器人靠左(surface 背景),用户靠右(primary 背景)
function Bubble({
  role,
  children,
}: {
  role: 'bot' | 'user'
  children: ReactNode
}) {
  const isBot = role === 'bot'
  return (
    <div className={`flex ${isBot ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed transition-colors duration-200 ${
          isBot
            ? 'bg-surface text-text rounded-tl-sm'
            : 'bg-primary text-white rounded-tr-sm'
        }`}
      >
        {children}
      </div>
    </div>
  )
}
