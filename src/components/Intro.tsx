// 介绍首页(欢迎页) —— 对话开始前展示
// 居中产品名(衬线黄铜)+ slogan + 三卖点 + 黄铜 CTA;小号静态罗盘作视觉引子(大罗盘在结果页)。
// 纯 CSS 入场动效(stagger 淡入上移),尊重 prefers-reduced-motion。
// 若本地已有作答数据(断点续答),CTA 文案切换为"继续上次"。

import { loadProfile } from '../storage'
import { QUESTIONS } from '../questions'
import type { UserProfile } from '../types'
import Compass from './Compass'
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
  { icon: '🧭', title: '对话式引导', desc: '像领航员陪你聊天,一步步摸清财富底盘' },
  { icon: '🔒', title: '数据只存本地', desc: '所有回答留在你的浏览器,不上传不收集' },
  { icon: '🎯', title: '个性化的赚钱方向', desc: '结合你的能力资源,匹配本土副业方向' },
]

export default function Intro({ onStart }: { onStart: () => void }) {
  const resume = hasProgress(loadProfile())

  return (
    <div className="flex justify-center bg-ink">
      <div className="relative flex min-h-screen w-full max-w-[480px] flex-col items-center justify-center px-6 py-10 text-center">
        {/* 主视觉:silk-card 包中号写实罗盘作引子(真正的大罗盘在结果页) */}
        <div className="silk-card intro-item relative z-10 mb-2 flex flex-col items-center gap-3 px-8 py-7">
          <Compass healthScore={72} riskType="平衡" size={170} />
        </div>

        {/* 产品名:衬线香槟金大字 */}
        <h1 className="intro-item relative z-10 bg-gradient-to-r from-brassLight to-brass bg-clip-text text-4xl font-serif font-semibold tracking-wide text-transparent">
          财富罗盘
        </h1>

        {/* slogan(领航员口吻,不喊口号) */}
        <p className="intro-item relative z-10 mt-3 text-base leading-relaxed text-parchment">
          摸清你的钱、风险与能力,罗盘为你定一个方位
        </p>

        {/* 卖点列表:金描边小卡 + 内高光(silk-card-soft 轻量风) */}
        <ul className="relative z-10 mt-9 w-full space-y-3 text-left">
          {SELLING_POINTS.map((p) => (
            <li
              key={p.title}
              className="silk-card-soft intro-item relative flex items-start gap-3 px-4 py-3"
            >
              <span aria-hidden="true" className="mt-0.5 text-xl leading-none">{p.icon}</span>
              <div className="min-w-0">
                <div className="text-sm font-medium text-parchment">{p.title}</div>
                <div className="mt-0.5 text-xs leading-relaxed text-parchmentMuted">
                  {p.desc}
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* CTA:香槟金质感按钮(金渐变 + 内高光 + 投影,hover 更亮) */}
        <button
          type="button"
          onClick={onStart}
          className="btn-brass intro-item relative z-10 mt-9 min-h-[48px] w-full rounded-xl px-6 py-3.5 text-base font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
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
