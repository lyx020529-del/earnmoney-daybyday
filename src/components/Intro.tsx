// 介绍首页(欢迎页) —— 对话开始前展示
// 居中产品名 + slogan + 三卖点 + 紫色 CTA;纯 CSS 入场动效(stagger 淡入上移),尊重 prefers-reduced-motion。
// 若本地已有作答数据(断点续答),CTA 文案切换为"继续上次"。

import { loadProfile } from '../storage'
import { QUESTIONS } from '../questions'
import type { UserProfile } from '../types'
import Disclaimer from './Disclaimer'

const NA = Number.NaN

/** 判断本地是否已有作答数据(用于"继续上次" vs "开始测评"文案切换)。 */
function hasProgress(raw: UserProfile | null): boolean {
  if (!raw) return false
  for (const q of QUESTIONS) {
    const v = raw[q.field]
    if (q.type === 'multi') {
      if (Array.isArray(v) && v.length > 0) return true
    } else if (typeof v === 'number' && !Number.isNaN(v) && v !== NA) {
      return true
    }
  }
  return false
}

const SELLING_POINTS = [
  { icon: '🗣️', title: '对话式引导', desc: '像朋友聊天,一步步摸清你的财富底盘' },
  { icon: '🔒', title: '数据只存本地', desc: '所有回答留在你的浏览器,不上传不收集' },
  { icon: '🎯', title: '个性化挣钱建议', desc: '结合你的能力资源,匹配本土副业方向' },
]

export default function Intro({ onStart }: { onStart: () => void }) {
  const resume = hasProgress(loadProfile())

  return (
    <div className="flex justify-center bg-bg">
      <div className="relative flex min-h-screen w-full max-w-[480px] flex-col items-center justify-center px-6 py-10 text-center">
        {/* 顶部紫色光晕(装饰) */}
        <div
          aria-hidden
          className="intro-glow pointer-events-none absolute left-1/2 top-24 h-48 w-48 -translate-x-1/2 rounded-full"
        />

        {/* 产品名:紫色渐变大字 */}
        <h1 className="intro-item relative z-10 bg-gradient-to-r from-primaryLight to-primary bg-clip-text text-4xl font-bold tracking-wide text-transparent">
          财富罗盘
        </h1>

        {/* slogan */}
        <p className="intro-item relative z-10 mt-3 text-base leading-relaxed text-text">
          你的私人财富教练,陪你把财富盘子做大
        </p>

        {/* 卖点列表 */}
        <ul className="relative z-10 mt-10 w-full space-y-3 text-left">
          {SELLING_POINTS.map((p) => (
            <li
              key={p.title}
              className="intro-item flex items-start gap-3 rounded-xl border border-border bg-surface/70 px-4 py-3"
            >
              <span className="mt-0.5 text-xl leading-none">{p.icon}</span>
              <div className="min-w-0">
                <div className="text-sm font-medium text-text">{p.title}</div>
                <div className="mt-0.5 text-xs leading-relaxed text-textMuted">
                  {p.desc}
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* CTA:有数据→继续上次;无数据→开始测评 */}
        <button
          type="button"
          onClick={onStart}
          className="intro-item relative z-10 mt-10 w-full rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-white transition-colors duration-200 hover:bg-primaryLight focus:outline-none focus-visible:ring-2 focus-visible:ring-primaryLight focus-visible:ring-offset-2 focus-visible:ring-offset-bg active:scale-[0.99]"
        >
          {resume ? '继续上次' : '开始测评'}
        </button>

        {/* 底部免责 */}
        <div className="intro-item relative z-10 mt-8 w-full">
          <Disclaimer />
        </div>
      </div>
    </div>
  )
}
