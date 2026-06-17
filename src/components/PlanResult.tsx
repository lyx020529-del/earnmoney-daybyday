// 最终方案页 —— 财富罗盘的核心交付
// 依据 ENGINE_SPEC 第6节(最终方案页结构)与第0/2/4/7节实现。
// 顶部鼓励总结 → 板块1财务健康快照 → 板块2钱生钱框架 → 板块3挑钱行动建议 → 底部免责+重新开始。
// 全程 Obsidian 深色紫风:surface 卡片、圆角、留白、紫色强调。

import type { UserProfile } from '../types'
import {
  computeMetrics,
  getHealthInsights,
  getInvestmentFramework,
} from '../engine'
import { matchSideHustles } from '../sideHustle'
import Disclaimer from './Disclaimer'

interface PlanResultProps {
  profile: UserProfile
  /** 重新开始:清空画像并回到首题 */
  onRestart: () => void
}

/** 评级 → 颜色类(紫色系为主,需关注用偏暖灰提醒,保持克制) */
function ratingColor(rating: string): string {
  switch (rating) {
    case '优秀':
      return 'text-primaryLight'
    case '良好':
      return 'text-primary'
    case '起步':
      return 'text-text'
    default:
      return 'text-textMuted'
  }
}

/** 按健康档给出鼓励性总结 */
function summaryFor(stage: string, riskType: string): string {
  const base: Record<string, string> = {
    起步期: '你已经迈出了最重要的一步——开始正视自己的财务。起步期不可怕,方向对了就会越来越快。',
    稳健期: '你的财务底盘是稳的,这份从容很珍贵。接下来就是把闲钱和能力都调动起来,让它为你工作。',
    成长期: '你已经走在成长的快车道上,基础扎实、势头很好。下一步是让钱生钱和挑钱两条腿一起跑。',
    自由进阶期: '你的财务健康度很出色,自律与规划都写在了数字里。现在可以更从容地追求你真正想要的生活。',
  }
  return `${base[stage] ?? '你的财富画像已经清晰啦。'} 结合你偏「${riskType}」的风险偏好,下面是一份为你量身定制的方向。`
}

export default function PlanResult({ profile, onRestart }: PlanResultProps) {
  const metrics = computeMetrics(profile)
  const insights = getHealthInsights(metrics)
  const framework = getInvestmentFramework(metrics.riskType)
  const suggestions = matchSideHustles(profile)

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-5">
      {/* ───── 顶部:鼓励总结 + 健康档徽章 ───── */}
      <header className="rounded-2xl border border-border bg-surface px-5 py-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primary/20 px-3 py-1 text-xs font-medium text-primaryLight">
            财务健康档位
          </span>
          <span className="rounded-full border border-primary/50 bg-primary/10 px-3 py-1 text-sm font-semibold text-primaryLight">
            {metrics.healthStage}
          </span>
          <span className="rounded-full border border-border bg-bg px-3 py-1 text-xs text-textMuted">
            风险型 · {metrics.riskType}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-text">
          {summaryFor(metrics.healthStage, metrics.riskType)}
        </p>
      </header>

      {/* ───── 板块1 财务健康快照 ───── */}
      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between px-1">
          <h2 className="text-base font-semibold text-text">财务健康快照</h2>
          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-bold leading-none text-primaryLight">
              {metrics.healthScore}
            </span>
            <span className="text-sm text-textMuted">/ 100 健康分</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {insights.map((ins) => (
            <div
              key={ins.label}
              className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface px-4 py-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-textMuted">{ins.label}</span>
                <span className={`text-xs font-medium ${ratingColor(ins.rating)}`}>
                  {ins.rating}
                </span>
              </div>
              <span className="text-lg font-semibold text-text">{ins.value}</span>
              <p className="text-xs leading-relaxed text-textMuted">{ins.reading}</p>
              <p className="text-xs leading-relaxed text-primaryLight/90">
                下一步:{ins.nextStep}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ───── 板块2 钱生钱框架 ───── */}
      <section className="flex flex-col gap-3">
        <div className="px-1">
          <h2 className="text-base font-semibold text-text">钱生钱框架</h2>
          <p className="mt-0.5 text-xs text-textMuted">
            境内合法品类 · 仅供学习,不构成投资建议
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {framework.map((item) => (
            <div
              key={item.品类}
              className="flex flex-col gap-2 rounded-xl border border-border bg-surface px-4 py-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-words text-sm font-semibold text-text">
                  {item.品类}
                </span>
                <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primaryLight">
                  {item.比例区间}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-text">{item.为什么适合你}</p>
              <p className="text-xs leading-relaxed text-textMuted">
                ⚠ {item.风险提示}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ───── 板块3 挑钱行动建议(本轮占位) ───── */}
      <section className="flex flex-col gap-3">
        <div className="px-1">
          <h2 className="text-base font-semibold text-text">挑钱行动建议</h2>
          <p className="mt-0.5 text-xs text-textMuted">
            用你的能力和现有资源,挣更多的钱 —— 这是罗盘的灵魂
          </p>
        </div>

        {/* 占位说明卡:真实副业匹配留给下一轮(建知识库后替换 matchSideHustles) */}
        <div className="rounded-xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3.5">
          <p className="text-xs leading-relaxed text-primaryLight">
            🚧 根据你的兴趣特长,正在匹配适合你的副业方向……
          </p>
          <p className="mt-1 text-xs leading-relaxed text-textMuted">
            下方为先期占位建议;下一轮接入本土副业知识库后,将给出结合你能力的精准匹配。
          </p>
        </div>

        {/* 占位建议(来自 matchSideHustles 桩函数) */}
        <div className="flex flex-col gap-3">
          {suggestions.map((s) => (
            <div
              key={s.方向}
              className="flex flex-col gap-2 rounded-xl border border-border bg-surface px-4 py-3.5"
            >
              <span className="text-sm font-semibold text-text">{s.方向}</span>
              <p className="text-xs leading-relaxed text-text">{s.为什么适合你}</p>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-md bg-bg px-2 py-1 text-xs text-textMuted">
                  ⏱ {s.大致投入.时间}
                </span>
                <span className="rounded-md bg-bg px-2 py-1 text-xs text-textMuted">
                  💰 {s.大致投入.资金}
                </span>
                <span className="rounded-md bg-bg px-2 py-1 text-xs text-textMuted">
                  难度 · {s.大致投入.难度}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-primaryLight/90">
                起步第一步:{s.起步第一步}
              </p>
              <p className="text-xs leading-relaxed text-textMuted">
                ⚠ {s.风险提示}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ───── 底部:免责 + 重新开始 ───── */}
      <div className="rounded-xl border border-border bg-surface px-4 py-3">
        <Disclaimer />
      </div>
      <button
        type="button"
        onClick={onRestart}
        className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-text transition-all duration-200 hover:border-primaryLight hover:bg-surfaceHover active:scale-[0.99]"
      >
        重新开始
      </button>
    </div>
  )
}
