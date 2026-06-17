// 问题输入组件 —— 依据问题类型渲染金额输入框或纵向选项按钮
// 风格遵循 Obsidian 设计系统:深色面板、紫色聚焦/高亮、圆角柔和。
// 金额题:数字输入框 + 发送按钮(非负校验,无效则禁用发送)。
// 单选题:点击即推进,无需二次确认。
// 多选题:可多选的选项按钮(选中高亮 primary),底部"确定"按钮提交。

import { useState } from 'react'
import type { Question } from '../questions'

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
          className="flex-1 rounded-xl border border-border bg-bg px-4 py-2.5 text-sm text-text placeholder:text-textMuted outline-none transition-colors duration-200 focus:border-primary focus:ring-1 focus:ring-primary"
        />
        <button
          type="button"
          disabled={!valid}
          onClick={submit}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-primaryLight active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary"
        >
          发送
        </button>
      </div>
      <p className="px-1 text-xs text-textMuted">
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
          className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-left text-sm text-text transition-all duration-200 hover:border-primaryLight hover:bg-surfaceHover active:scale-[0.99]"
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

// ───────── 多选题(兴趣/特长标签) ─────────
function MultiInput({ question, onSubmit }: QuestionInputProps) {
  const [selected, setSelected] = useState<string[]>([])

  const toggle = (tag: string) => {
    setSelected((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    )
  }

  const canSubmit = selected.length > 0

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {question.multiOptions?.map((opt) => {
          const active = selected.includes(opt.tag)
          return (
            <button
              key={opt.tag}
              type="button"
              onClick={() => toggle(opt.tag)}
              className={`rounded-full border px-4 py-2 text-sm transition-all duration-200 active:scale-[0.97] ${
                active
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-surface text-text hover:border-primaryLight hover:bg-surfaceHover'
              }`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
      <div className="flex items-center justify-between">
        <p className="px-1 text-xs text-textMuted">
          已选 {selected.length} 项,可以多选。
        </p>
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => onSubmit(selected)}
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-primaryLight active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary"
        >
          确定
        </button>
      </div>
    </div>
  )
}
