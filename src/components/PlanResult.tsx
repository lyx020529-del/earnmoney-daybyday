// 最终方案页 —— 财富罗盘的核心交付(DESIGN_v2 §4 信息架构,主秀)
// 顺序:罗盘主秀(健康分+定针)→ 财务健康快照(玉绿/陶土评级)→ 学习路径 → 赚钱小妙招(副业匹配)
//       → 取走你的罗盘(双文档下载区)→ 免责 + 重新开始。
// 全程黄铜罗盘·深墨底:inkSurface 卡 + hairline 细边 + 黄铜发丝顶边 + 衬线标题/等宽数据。

import type { UserProfile } from '../types'
import {
  computeMetrics,
  getHealthInsights,
  getLearningPath,
} from '../engine'
import { matchSideHustles } from '../sideHustle'
import Compass from './Compass'
import Disclaimer from './Disclaimer'
import { downloadMarkdown, downloadAllDocs } from '../download'
import {
  genFinancialReport,
  genSkillCodex,
  genSkillClaudeCode,
} from '../docGen'

interface PlanResultProps {
  profile: UserProfile
  /** 重新开始:清空画像并回到首题 */
  onRestart: () => void
}

/** 评级 → 颜色类(DESIGN_v2 §4:优秀=jade、良好=brassLight、起步=parchment、需关注=clay) */
function ratingColor(rating: string): string {
  switch (rating) {
    case '优秀':
      return 'text-jade'
    case '良好':
      return 'text-brassLight'
    case '起步':
      return 'text-parchment'
    default: // 需关注
      return 'text-clay'
  }
}

/** 按健康档给出领航员口吻总结(去掉旧词,讲学习路径与赚钱方向) */
function summaryFor(stage: string, riskType: string): string {
  const base: Record<string, string> = {
    起步期: '你已经迈出了最重要的一步——开始正视自己的财务。起步期不可怕,方向对了就会越来越快。',
    稳健期: '你的财务底盘是稳的,这份从容很珍贵。接下来就是把闲钱和能力都调动起来,按部就班往前走。',
    成长期: '你已经走在成长的快车道上,基础扎实、势头很好。下一步是学习路径与赚钱方向两条腿一起跑。',
    自由进阶期: '你的财务健康度很出色,自律与规划都写在了数字里。现在可以更从容地追求你真正想要的生活。',
  }
  return `${base[stage] ?? '你的财富画像已经清晰啦。'} 结合你偏「${riskType}」的风险偏好,罗盘为你定了一个方位,下面是陪你落地的方向。`
}

export default function PlanResult({ profile, onRestart }: PlanResultProps) {
  const metrics = computeMetrics(profile)
  const insights = getHealthInsights(metrics)
  const learningPath = getLearningPath(profile)
  const suggestions = matchSideHustles(profile).slice(0, 3)

  return (
    <div className="flex flex-col gap-6 px-4 pb-6 pt-5">
      {/* ───── 1. 罗盘主秀(参考图卡):silk-card 包大罗盘 + 衬线标题 + 双状态胶囊 + 领航员总结 ───── */}
      <header className="silk-card relative flex flex-col items-center gap-5 px-6 py-8">
        {/* 居中大号写实罗盘(占卡片主体) */}
        <Compass healthScore={metrics.healthScore} riskType={metrics.riskType} size={300} />

        {/* 居中 serif 大标题:象牙白微暖,字距略宽 */}
        <h1 className="text-center font-serif text-[30px] font-semibold leading-tight tracking-[0.06em] text-parchment">
          罗盘已定针
        </h1>

        {/* 一行两个状态胶囊并排居中 */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <span className="pill-brass rounded-full px-4 py-1.5 text-xs font-medium">
            {metrics.healthStage}
          </span>
          <span className="pill-glass rounded-full px-4 py-1.5 font-mono text-xs">
            风险型 · {metrics.riskType}
          </span>
        </div>

        {/* 居中正文总结:象牙白、行距松、左右留白,一屏只讲一件事 */}
        <p className="mx-auto max-w-[36ch] text-center text-sm leading-loose text-parchment">
          {summaryFor(metrics.healthStage, metrics.riskType)}
        </p>
      </header>

      {/* ───── 2. 财务健康快照 ───── */}
      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between px-1">
          <h2 className="font-serif text-lg font-semibold text-parchment">财务健康快照</h2>
          <div className="flex items-baseline gap-1">
            <span className="font-mono text-3xl font-semibold leading-none text-brassLight">
              {metrics.healthScore}
            </span>
            <span className="font-mono text-xs text-parchmentMuted">/ 100 健康分</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {insights.map((ins) => (
            <div
              key={ins.label}
              className="silk-card-soft flex flex-col gap-1.5 px-4 py-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-parchmentMuted">{ins.label}</span>
                <span className={`text-xs font-medium ${ratingColor(ins.rating)}`}>
                  {ins.rating}
                </span>
              </div>
              <span className="font-mono text-lg font-semibold text-parchment">{ins.value}</span>
              <p className="text-xs leading-relaxed text-parchmentMuted">{ins.reading}</p>
              <p className="text-xs leading-relaxed text-jade/90">
                下一步:{ins.nextStep}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ───── 3. 学习路径(理财/投资学习;PLAN A2:钱生钱从推标的转向推学习路径)───── */}
      <section className="flex flex-col gap-3">
        <div className="px-1">
          <h2 className="font-serif text-lg font-semibold text-parchment">学习路径</h2>
          <p className="mt-0.5 text-xs text-parchmentMuted">
            按你的风险偏好,学会管钱与让钱生钱 —— 只讲学什么、怎么免费自学,不推具体标的
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {learningPath.length === 0 ? (
            <div className="silk-card-soft px-4 py-3.5 text-xs leading-relaxed text-parchmentMuted">
              暂无匹配的学习路径,可先从梳理现金流与应急金做起。
            </div>
          ) : (
            learningPath.map((t, i) => (
              <div
                key={t.主题}
                className="silk-card-soft flex flex-col gap-2 px-4 py-3.5"
              >
                <span className="text-sm font-semibold text-parchment">
                  <span className="font-mono text-brassLight">{i + 1}. </span>
                  {t.主题}
                </span>
                <p className="text-xs leading-relaxed text-parchment">
                  <span className="text-brassLight">为什么先学 · </span>
                  {t.为什么先学这个}
                </p>
                <p className="text-xs leading-relaxed text-parchmentMuted">
                  <span className="text-brassLight">免费自学 · </span>
                  {t.免费自学怎么做}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* ───── 4. 赚钱小妙招(副业匹配,移除占位施工卡)───── */}
      <section className="flex flex-col gap-3">
        <div className="px-1">
          <h2 className="font-serif text-lg font-semibold text-parchment">赚钱小妙招</h2>
          <p className="mt-0.5 text-xs text-parchmentMuted">
            用你的能力与现有资源挣更多的钱 —— 这是罗盘的灵魂
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {suggestions.length === 0 ? (
            <div className="silk-card-soft px-4 py-3.5 text-xs leading-relaxed text-parchmentMuted">
              暂无匹配方向,可先从零成本、轻启动的方向(如闲鱼二手、写作投稿)试水。
            </div>
          ) : (
            suggestions.map((s) => (
              <div
                key={s.方向}
                className="silk-card-soft flex flex-col gap-2 px-4 py-3.5"
              >
                <span className="text-sm font-semibold text-parchment">{s.方向}</span>
                <p className="text-xs leading-relaxed text-parchment">{s.为什么适合你}</p>
                <div className="flex flex-wrap gap-2">
                  <span className="glass-field rounded-md px-2 py-1 font-mono text-[11px] text-parchmentMuted">
                    <span aria-hidden="true">⏱ </span>{s.大致投入.时间}
                  </span>
                  <span className="glass-field rounded-md px-2 py-1 font-mono text-[11px] text-parchmentMuted">
                    <span aria-hidden="true">💰 </span>{s.大致投入.资金}
                  </span>
                  <span className="glass-field rounded-md px-2 py-1 font-mono text-[11px] text-parchmentMuted">
                    难度 · {s.大致投入.难度}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-jade/90">
                  起步第一步:{s.起步第一步}
                </p>
                <p className="text-xs leading-relaxed text-clay/90">
                  <span aria-hidden="true">⚠ </span>{s.风险提示}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* ───── 5. 取走你的罗盘(双文档下载区)───── */}
      <section className="flex flex-col gap-3">
        <div className="px-1">
          <h2 className="font-serif text-lg font-semibold text-parchment">取走你的罗盘</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-parchmentMuted">
            把报告与 Skill 丢进你自己的 Codex / Claude Code,让 AI 照着陪你把每条建议拆到能落地。
          </p>
        </div>

        {/* 卡片一:财务状况报告 */}
        <div className="silk-card-soft flex flex-col gap-3 px-4 py-4">
          <div>
            <div className="text-sm font-semibold text-parchment">《现阶段财务状况报告》</div>
            <p className="mt-1 text-xs leading-relaxed text-parchmentMuted">
              你刚填的数据 + 引擎解读,生成一份 Markdown 报告,人与 AI 都能读。
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadMarkdown('财富罗盘-财务状况报告.md', genFinancialReport(profile))
            }
            className="btn-brass min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            下载报告 .md
          </button>
        </div>

        {/* 卡片二:财富罗盘 Skill(两版) */}
        <div className="silk-card-soft flex flex-col gap-3 px-4 py-4">
          <div>
            <div className="text-sm font-semibold text-parchment">《财富罗盘 Skill》</div>
            <p className="mt-1 text-xs leading-relaxed text-parchmentMuted">
              内嵌你的 Top 3 分天 Playbook。选一个对应你 AI 工具的版本下载:
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() =>
                downloadMarkdown('财富罗盘-Skill-Codex版.md', genSkillCodex(profile))
              }
              className="min-h-[44px] rounded-xl border border-brass/60 bg-ink px-4 py-2.5 text-sm font-medium text-brassLight transition-all duration-200 hover:bg-inkSurfaceHover active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight"
            >
              Codex 通用版 .md
            </button>
            <button
              type="button"
              onClick={() =>
                downloadMarkdown(
                  '财富罗盘-Skill-ClaudeCode版.SKILL.md',
                  genSkillClaudeCode(profile),
                )
              }
              className="min-h-[44px] rounded-xl border border-brass/60 bg-ink px-4 py-2.5 text-sm font-medium text-brassLight transition-all duration-200 hover:bg-inkSurfaceHover active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight"
            >
              Claude Code 版 .SKILL.md
            </button>
          </div>
        </div>

        {/* 一键下载全部 */}
        <button
          type="button"
          onClick={() => downloadAllDocs(profile)}
          className="btn-brass min-h-[44px] w-full rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          一键下载全部(报告 + 双版本 Skill)
        </button>
      </section>

      {/* ───── 6. 底部:免责 + 重新开始 ───── */}
      <div className="silk-card-soft px-4 py-3">
        <Disclaimer />
      </div>
      <button
        type="button"
        onClick={onRestart}
        className="min-h-[44px] w-full rounded-xl border border-hairline bg-inkSurface px-4 py-3 text-sm font-medium text-parchment transition-all duration-200 hover:border-brassLight hover:bg-inkSurfaceHover active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight"
      >
        重新开始
      </button>
    </div>
  )
}
