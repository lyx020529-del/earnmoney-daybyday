// 对话式主壳 —— 移动端优先,居中卡片,黄铜罗盘·深墨底(DESIGN_v2 §4/§5)
// 接入真实对话流:维护当前问题索引、部分 UserProfile、消息历史;
// 用户回答 → 转用户气泡 → 推进下一题 → 机器人气泡;阶段切换插入方位锚 + 鼓励;
// 进度条(黄铜渐变)按 当前题/总题数 更新;每次回答 saveProfile 持久化(断点续答)。

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { UserProfile } from '../types'
import { loadProfile, saveProfile, clearProfile } from '../storage'
import {
  QUESTIONS,
  TOTAL_QUESTIONS,
  formatAnswer,
  type Question,
} from '../questions'
import QuestionInput from './QuestionInput'
import PlanResult from './PlanResult'
import Disclaimer from './Disclaimer'

export interface ChatMessage {
  role: 'bot' | 'user'
  content: ReactNode
  /** 'anchor'=阶段方位锚(mono 小字,居中结构标记);'bubble'=普通气泡 */
  kind?: 'anchor' | 'bubble'
}

// 阶段 → 罗盘方位锚(产品语言,非 01/02/03 编号)
const STAGE_ANCHOR: Record<string, string> = {
  A: '摸钱 · 攒钱方位',
  B: '摸风险 · 风险方位',
  C: '摸能力 · 赚钱方位',
}

// 未回答字段的哨兵值:NaN。JSON 序列化为 null,加载时再转回 NaN,用于断点续答判断。
const NA = Number.NaN

/** 把加载到的 profile 中 null/非法值还原为哨兵,得到"工作画像"。 */
function toWorkingProfile(raw: UserProfile | null): UserProfile {
  const base: UserProfile = {
    savings: NA,
    monthlyIncome: NA,
    monthlyExpense: NA,
    totalDebt: NA,
    monthlyDebtPayment: NA,
    age: NA,
    riskTolerance: NA,
    investHorizon: NA,
    investExperience: NA,
    interests: [],
    skills: [],
    weeklyHours: NA,
    startupCash: NA,
  }
  if (!raw) return base
  ;(Object.keys(base) as (keyof UserProfile)[]).forEach((k) => {
    const v = raw[k]
    if (typeof v === 'number' && !Number.isNaN(v)) {
      ;(base as unknown as Record<string, unknown>)[k] = v
    } else if (Array.isArray(v)) {
      // 阶段C 多选标签字段(interests/skills):还原已选标签数组
      ;(base as unknown as Record<string, unknown>)[k] = v
    }
  })
  return base
}

/** 某题是否已回答:数值字段非 NaN;多选字段非空数组。 */
function isAnswered(profile: UserProfile, q: Question): boolean {
  const v = profile[q.field]
  if (q.type === 'multi') return Array.isArray(v) && v.length > 0
  return typeof v === 'number' && !Number.isNaN(v)
}

/** 找到第一个尚未回答的问题索引(用于断点续答)。全部答完返回 TOTAL_QUESTIONS。 */
function firstUnanswered(profile: UserProfile): number {
  for (let i = 0; i < QUESTIONS.length; i++) {
    if (!isAnswered(profile, QUESTIONS[i])) return i
  }
  return TOTAL_QUESTIONS
}

export default function ChatShell() {
  const [profile, setProfile] = useState<UserProfile>(() =>
    toWorkingProfile(loadProfile()),
  )
  const [current, setCurrent] = useState<number>(() =>
    firstUnanswered(toWorkingProfile(loadProfile())),
  )
  const scrollRef = useRef<HTMLDivElement>(null)

  // 已回答题数 = current(全部答完时等于 TOTAL_QUESTIONS)
  const answeredCount = Math.min(current, TOTAL_QUESTIONS)
  const progress = Math.round((answeredCount / TOTAL_QUESTIONS) * 100)
  const isDone = current >= TOTAL_QUESTIONS
  const activeQuestion: Question | undefined = isDone
    ? undefined
    : QUESTIONS[current]

  // 由 profile + current 派生消息流(确定性,天然支持断点续答回看)
  // 关键:机器人提问气泡显示第 0 题..当前题(current 含),用户回答气泡只显示已答的(i < current)。
  // 进入新阶段首题前,先打一个 mono 方位锚(结构即信息),再插过渡鼓励语。
  const messages: ChatMessage[] = useMemo(() => {
    const msgs: ChatMessage[] = []
    let prevStage: string | null = null
    // 当前题索引上界(含)。全部答完时由方案页接管,本列表不渲染,故钳到末题索引即可。
    const upto = Math.min(current, TOTAL_QUESTIONS - 1)
    for (let i = 0; i <= upto; i++) {
      const q = QUESTIONS[i]
      const answered = i < current
      // 进入新阶段:先打方位锚,再放过渡鼓励语
      if (q.stage !== prevStage) {
        msgs.push({ role: 'bot', kind: 'anchor', content: STAGE_ANCHOR[q.stage] })
        if (q.transition) {
          msgs.push({ role: 'bot', kind: 'bubble', content: q.transition })
        }
      }
      prevStage = q.stage
      msgs.push({ role: 'bot', kind: 'bubble', content: q.prompt })
      if (answered) {
        msgs.push({
          role: 'user',
          kind: 'bubble',
          content: formatAnswer(q, profile[q.field]),
        })
      }
    }
    return msgs
  }, [profile, current])

  // 消息变化时滚到底部;进入方案页时回到顶部
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (isDone) {
      el.scrollTop = 0
    } else {
      el.scrollTop = el.scrollHeight
    }
  }, [messages, isDone])

  /** 处理一次回答:写入字段、持久化、推进到下一题 */
  const handleAnswer = (value: number | string[]) => {
    if (!activeQuestion) return
    const next: UserProfile = {
      ...profile,
      [activeQuestion.field]: value,
    }
    setProfile(next)
    saveProfile(next) // 断点续答:每次回答即落盘
    setCurrent((c) => c + 1)
  }

  /** 重新开始:清空本地画像并回到首题 */
  const handleRestart = () => {
    clearProfile()
    const fresh = toWorkingProfile(null)
    setProfile(fresh)
    setCurrent(0)
  }

  return (
    <div className="flex justify-center bg-ink">
      {/* 居中卡片:移动端铺满,桌面端最大 480px */}
      <div className="relative flex h-screen w-full max-w-[480px] flex-col bg-ink">
        {/* 顶部细进度条:黄铜金属渐变(brassDark→brass→brassLight)+ 高光,呼应罗盘刻度 */}
        <div
          className="absolute inset-x-0 top-0 z-10 h-[3px] bg-hairline/40"
          role="progressbar"
          aria-label="测评进度"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="relative h-full transition-all duration-500 ease-out"
            style={{
              width: `${progress}%`,
              backgroundImage:
                'linear-gradient(90deg, #8A6E2F 0%, #C9A24B 45%, #F0D998 100%)',
              boxShadow:
                '0 0 6px rgba(201,162,75,0.55), inset 0 1px 0 rgba(255,250,235,0.5)',
            }}
          />
        </div>

        {/* 消息流 / 最终方案页(可滚动) */}
        <main ref={scrollRef} className="flex-1 overflow-y-auto px-4 pb-4 pt-6 space-y-3">
          {isDone ? (
            <PlanResult profile={profile} onRestart={handleRestart} />
          ) : (
            <>
              {messages.map((msg, i) =>
                msg.kind === 'anchor' ? (
                  <StageAnchor key={`a-${i}`}>{msg.content}</StageAnchor>
                ) : (
                  <Bubble key={i} role={msg.role}>
                    {msg.content}
                  </Bubble>
                ),
              )}
              {/* 首屏免责提示:对话阶段常驻消息流末尾,开屏即可见 */}
              <Disclaimer />
            </>
          )}
        </main>

        {/* 底部输入区:仅对话阶段渲染;方案页自带"重新开始"按钮,故隐藏 */}
        {!isDone && activeQuestion && (
          <footer className="border-t border-hairline bg-inkSurface px-4 py-3">
            <QuestionInput
              key={activeQuestion.id}
              question={activeQuestion}
              onSubmit={handleAnswer}
            />
          </footer>
        )}
      </div>
    </div>
  )
}

// 阶段方位锚:居中 mono 小字 + 黄铜发丝分隔,结构即信息(非 01/02/03 编号)
function StageAnchor({ children }: { children: ReactNode }) {
  return (
    <div className="bubble-enter flex items-center gap-3 py-1">
      <span className="h-px flex-1 bg-hairline" aria-hidden />
      <span className="font-mono text-[11px] tracking-wide text-brass/80">
        {children}
      </span>
      <span className="h-px flex-1 bg-hairline" aria-hidden />
    </div>
  )
}

// 气泡:机器人靠左(暗玻璃 emeraldDeep→inkSurface + 发丝边),用户靠右(香槟金质感)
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
        className={`bubble-enter max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isBot ? 'bubble-bot rounded-tl-sm' : 'bubble-user rounded-tr-sm'
        }`}
      >
        {children}
      </div>
    </div>
  )
}
