// 财富罗盘 · 浏览器下载工具
//
// 仅这里接触 DOM;docGen 是纯函数、不依赖 DOM。
// SSR / 无 document 环境下安全 no-op。

import type { UserProfile } from './types'
import { genFinancialReport, genSkillCodex, genSkillClaudeCode } from './docGen'

/**
 * 把 Markdown 文本作为 .md 文件下载到本地(纯前端,Blob + createObjectURL + 临时 <a>)。
 * SSR 或无 document 时安全 no-op。
 */
export function downloadMarkdown(filename: string, content: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return
  }
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * 依次下载三份文档(主要给 UI 一键调用):
 *   财富罗盘-财务状况报告.md / 财富罗盘-Skill-Codex版.md / 财富罗盘-Skill-ClaudeCode版.SKILL.md
 */
export function downloadAllDocs(profile: UserProfile): void {
  downloadMarkdown('财富罗盘-财务状况报告.md', genFinancialReport(profile))
  downloadMarkdown('财富罗盘-Skill-Codex版.md', genSkillCodex(profile))
  downloadMarkdown('财富罗盘-Skill-ClaudeCode版.SKILL.md', genSkillClaudeCode(profile))
}
