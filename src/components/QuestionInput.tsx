// 问题输入组件 —— 依据问题类型渲染金额输入框 / 纵向选项按钮 / 分组多选标签
// 风格遵循 DESIGN_v2「黄铜罗盘·深墨底」:深墨面板、黄铜聚焦/高亮、圆角柔和。
// 金额题:数字输入框 + 发送按钮(非负校验,无效则禁用发送)。
// 单选题:点击即推进,无需二次确认。
// 多选题:按 option.group 分组展示 chips,底部"确定"常驻提交。

import { useMemo, useState } from 'react'
import type { Question } from '../questions'
import type { MultiOption } from '../questions'

interface QuestionInputProps {
  question: Question
  /** 提交回答(value 写入对应 UserProfile 字段;多选为标签数组) */
  onSubmit: (value: number | string[]) => void
}

export default function QuestionInput({ question, onSubmit }: QuestionInputProps) {
  if (question.type === 'number') {
    return <NumberInput question={question} onSubmit={onSubmit} />
  }
  if (question.type === 'multi') {
    return <MultiInput question={question} onSubmit={onSubmit} />
  }
  return <ChoiceInput question={question} onSubmit={onSubmit} />
}

// ───────── 金额输入 ─────────
function NumberInput({ question, onSubmit }: QuestionInputProps) {
  const [raw, setRaw] = useState('')

  // 解析为数值;空串或非法视为未输入。允许 0(负债可填 0)。
  const parsed = raw.trim() === '' ? NaN : Number(raw)
  const valid = !Number.isNaN(parsed) && Number.isFinite(parsed) && parsed >= 0

  const submit = () => {
    if (!valid) return
    onSubmit(parsed)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          step="any"
          autoFocus
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && valid) submit()
          }}
          placeholder={question.placeholder ?? '请输入金额'}
          className="glass-field flex-1 rounded-xl px-4 py-2.5 text-sm text-parchment placeholder:text-parchmentMuted outline-none transition-all duration-200 focus:border-brassLight focus:ring-1 focus:ring-brassLight"
        />
        <button
          type="button"
          disabled={!valid}
          onClick={submit}
          className="btn-brass min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          发送
        </button>
      </div>
      <p className="px-1 text-xs text-parchmentMuted">
        单位:元。没有就填 0,粗略一个数就好。
      </p>
    </div>
  )
}

// ───────── 选择题(情景单选) ─────────
function ChoiceInput({ question, onSubmit }: QuestionInputProps) {
  return (
    <div className="flex flex-col gap-2">
      {question.options?.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onSubmit(opt.value)}
          className="glass-field min-h-[44px] w-full rounded-xl px-4 py-3 text-left text-sm text-parchment transition-all duration-200 hover:border-brassLight focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight active:scale-[0.99]"
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

// ───────── 多选题(兴趣/特长标签,按 group 分组) ─────────
function MultiInput({ question, onSubmit }: QuestionInputProps) {
  const [selected, setSelected] = useState<string[]>([])

  const toggle = (tag: string) => {
    setSelected((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    )
  }

  const canSubmit = selected.length > 0

  // 按 group 聚合,保持原选项顺序
  const groups = useMemo(() => {
    const order: string[] = []
    const map = new Map<string, MultiOption[]>()
    for (const opt of question.multiOptions ?? []) {
      if (!map.has(opt.group)) {
        map.set(opt.group, [])
        order.push(opt.group)
      }
      map.get(opt.group)!.push(opt)
    }
    return order.map((g) => ({ group: g, options: map.get(g)! }))
  }, [question])

  return (
    <div className="flex flex-col gap-3">
      <p className="px-1 font-mono text-xs text-parchmentMuted">
        已选 {selected.length} 项 · 可以多选
      </p>

      {/* 分组标签:纵向可滚动,底部确定常驻 */}
      <div className="max-h-[34vh] overflow-y-auto pr-1">
        <div className="flex flex-col gap-3">
          {groups.map((g) => (
            <div key={g.group} className="flex flex-col gap-1.5">
              <h3 className="font-mono text-[11px] uppercase tracking-wide text-brassDark">
                {g.group}
              </h3>
              <div className="flex flex-wrap gap-2">
                {g.options.map((opt) => {
                  const active = selected.includes(opt.tag)
                  return (
                    <button
                      key={opt.tag}
                      type="button"
                      onClick={() => toggle(opt.tag)}
                      className={`flex min-h-[44px] items-center rounded-full border px-3.5 py-2 text-sm transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight active:scale-[0.97] ${
                        active
                          ? 'border-brass/70 text-[#1a1407]'
                          : 'glass-field border-transparent hover:border-brassLight'
                      }`}
                      style={
                        active
                          ? {
                              backgroundImage:
                                'linear-gradient(160deg, #F0D998 0%, #C9A24B 55%, #A9853C 100%)',
                              boxShadow:
                                'inset 0 1px 0 0 rgba(255,250,235,0.5), inset 0 -1px 2px 0 rgba(0,0,0,0.3), 0 4px 10px -4px rgba(201,162,75,0.4)',
                            }
                          : undefined
                      }
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        disabled={!canSubmit}
        onClick={() => onSubmit(selected)}
        className="btn-brass min-h-[44px] w-full rounded-xl px-5 py-2.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brassLight focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
      >
        确定
      </button>
    </div>
  )
}
