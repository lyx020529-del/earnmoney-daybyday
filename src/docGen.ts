// 财富罗盘 · 双文档生成(PLAN_v2 B/C 节「生成逻辑」)
//
// 纯逻辑模块:输入 UserProfile,输出三份 Markdown 全文字符串。
// 不依赖 DOM、不依赖任何 API key;下载动作由 src/download.ts 承担。
// 铁律(SPEC 第0节):文案禁用承诺词,不推付费报班/投资标的;复用 engine/sideHustle/playbooks,不改其导出签名。
//
// 三份文档:
//   1. genFinancialReport   《现阶段财务状况报告》—— 数据(人与 AI 都能读)
//   2. genSkillCodex         《财富罗盘 Skill · Codex 通用版》—— 引擎(通用 MD 指令)
//   3. genSkillClaudeCode    《财富罗盘 Skill · Claude Code 版》—— 带 YAML frontmatter 的合法 SKILL.md

import type { UserProfile } from './types'
import { computeMetrics, getHealthInsights, getLearningPath } from './engine'
import { matchSideHustles, getPlaybook } from './sideHustle'
import type { SideHustleSuggestion } from './sideHustle'

// ---------------------------------------------------------------------------
// 常量
// ---------------------------------------------------------------------------

/** 违禁承诺词(SPEC 第0节):生成文案一律不得出现。 */
const BANNED_WORDS = ['保证', '稳赚', '月入过万', '必定', '一定能赚', '保本收益', '包赚']

/** 结尾免责声明(与 Disclaimer 文案口径一致:仅教育参考、不构成投资建议、不承诺收益、数据仅本地)。 */
const DISCLAIMER = [
  '## 免责声明',
  '',
  '- 本报告由财富罗盘根据你填写的问卷数据在浏览器本地生成,仅作**教育参考与自我梳理之用**,不构成任何投资、理财或经营建议。',
  '- 文中所有方向、品类、学习路径均为**通用方法论**,不承诺任何收益,不代表对任何具体标的的推荐。',
  '- 副业与投资均有风险,收入受个人执行力、市场环境等多重因素影响,决策前请自行核实并量力而行。',
  '- 涉及医疗、法律、投资等专项领域的内容仅作常识科普,不替代持牌专业人士的个案判断。',
  '- 你的全部数据仅保存在本地浏览器(localStorage),不上传任何服务器;离开本机即不留存。',
].join('\n')

// ---------------------------------------------------------------------------
// 小工具
// ---------------------------------------------------------------------------

/** 金额格式化(人民币,千分位)。 */
function yuan(n: number): string {
  return `${n.toLocaleString('zh-CN')} 元`
}

/** 本地日期字符串(YYYY-MM-DD)。 */
function today(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 应急金月数展示:非有限值时显示「暂无固定支出」。 */
function fmtEmergencyMonths(months: number): string {
  return Number.isFinite(months) ? `${months.toFixed(1)} 个月` : '暂无固定支出'
}

/** 一句话定位:据健康档 + 风险型给一句鼓励性处境概括。 */
function oneLinePositioning(profile: UserProfile): string {
  const m = profile._computed ?? computeMetrics(profile)
  const stage = m.healthStage
  const risk = m.riskType
  const map: Record<string, string> = {
    起步期: '当前财务正处于打地基的起步期,重心是把应急金与现金流理顺,轻装上阵再谈增长。',
    稳健期: '财务底盘已稳,有空间在守住安全垫的前提下,稳步把闲钱放进与风险匹配的框架。',
    成长期: '财务已进入成长期,在保持纪律的同时可以更有章法地让钱与能力一起复利。',
    自由进阶期: '财务已进入自由进阶阶段,关键是守成与配置,让积累稳健穿越周期。',
  }
  return `${map[stage]} 结合你「${risk}」的风险偏好,本报告给出可落地的下一步。`
}

// ---------------------------------------------------------------------------
// 1. genFinancialReport ——《现阶段财务状况报告》
// ---------------------------------------------------------------------------

export function genFinancialReport(profile: UserProfile): string {
  const m = profile._computed ?? computeMetrics(profile)
  const insights = getHealthInsights(m)
  const learningPath = getLearningPath(profile)
  const hustles: SideHustleSuggestion[] = matchSideHustles(profile)

  const lines: string[] = []

  // —— 标题 + 日期 + 一句话定位 ——
  lines.push(`# 财富罗盘 · 现阶段财务状况报告`)
  lines.push('')
  lines.push(`> 生成日期:${today()}`)
  lines.push('>')
  lines.push(`> ${oneLinePositioning(profile)}`)
  lines.push('')
  lines.push('---')
  lines.push('')

  // —— 财务快照 ——
  lines.push('## 一、财务快照')
  lines.push('')
  lines.push('| 项目 | 数值 |')
  lines.push('| --- | --- |')
  lines.push(`| 积蓄 / 存款 | ${yuan(profile.savings)} |`)
  lines.push(`| 月固定收入(税后) | ${yuan(profile.monthlyIncome)} |`)
  lines.push(`| 月支出 | ${yuan(profile.monthlyExpense)} |`)
  lines.push(`| 负债总额 | ${yuan(profile.totalDebt)} |`)
  lines.push(`| 每月还债(月供合计) | ${yuan(profile.monthlyDebtPayment)} |`)
  lines.push('')
  lines.push('**派生指标(引擎计算)**')
  lines.push('')
  lines.push('| 指标 | 数值 | 说明 |')
  lines.push('| --- | --- | --- |')
  lines.push(`| 应急金月数 | ${fmtEmergencyMonths(m.emergencyMonths)} | 积蓄 ÷ 月支出 |`)
  lines.push(`| 负债收入比 | ${(m.dti * 100).toFixed(0)}% | 月供 ÷ 月收入 |`)
  lines.push(`| 储蓄率 | ${(m.savingsRate * 100).toFixed(0)}% | (收入−支出) ÷ 收入 |`)
  lines.push(`| 净资产 | ${m.netWorth >= 0 ? '+' : ''}${yuan(m.netWorth)} | 积蓄 − 负债 |`)
  lines.push('')

  // —— 健康分 + 健康档 + 风险型 ——
  lines.push('## 二、综合健康分与风险分型')
  lines.push('')
  lines.push(`- **健康分**:${m.healthScore} / 100`)
  lines.push(`- **健康档**:${m.healthStage}`)
  lines.push(`- **风险型**:${m.riskType}`)
  lines.push('')

  // —— 每个指标通俗解读 + 下一步 ——
  lines.push('## 三、逐项解读与下一步')
  lines.push('')
  insights.forEach((it, i) => {
    lines.push(`### ${i + 1}. ${it.label}`)
    lines.push('')
    lines.push(`- **当前值**:${it.value}`)
    lines.push(`- **评级**:${it.rating}`)
    lines.push(`- **通俗解读**:${it.reading}`)
    lines.push(`- **下一步**:${it.nextStep}`)
    lines.push('')
  })

  // —— 理财学习路径(getLearningPath:按风险偏好学管钱与让钱生钱)——
  lines.push('## 四、理财学习路径(按你的风险偏好)')
  lines.push('')
  lines.push('> 「钱生钱」从推标的转向推学习路径:只讲学什么理财与投资知识、怎么免费自学,不推具体标的、不推付费报班。')
  lines.push('')
  if (learningPath.length === 0) {
    lines.push('暂无匹配的学习路径,可先从梳理现金流与应急金做起。')
    lines.push('')
  } else {
    learningPath.forEach((t, i) => {
      lines.push(`### ${i + 1}. ${t.主题}`)
      lines.push('')
      lines.push(`- **为什么先学这个**:${t.为什么先学这个}`)
      lines.push(`- **免费自学怎么做**:${t.免费自学怎么做}`)
      lines.push('')
    })
  }

  // —— 匹配出的 Top 赚钱方向(matchSideHustles)——
  lines.push('## 五、赚钱小妙招(Top 方向)')
  lines.push('')
  if (hustles.length === 0) {
    lines.push('暂无匹配方向,可先从零成本、轻启动的方向(如闲鱼二手、写作投稿)试水。')
    lines.push('')
  } else {
    hustles.forEach((h, i) => {
      lines.push(`### ${i + 1}. ${h.方向}`)
      lines.push('')
      lines.push(`- **为什么适合你**:${h.为什么适合你}`)
      lines.push(`- **起步第一步**:${h.起步第一步}`)
      lines.push(`- **大致投入**:时间 ${h.大致投入.时间} / 资金 ${h.大致投入.资金} / 难度 ${h.大致投入.难度}`)
      lines.push(`- **风险提示**:${h.风险提示}`)
      lines.push('')
    })
  }

  // —— 免责声明 ——
  lines.push(DISCLAIMER)
  lines.push('')

  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// 2. genSkillCodex ——《财富罗盘 Skill · Codex 通用版》
// ---------------------------------------------------------------------------

/** 把一条 playbook 渲染成可照做的全量 Markdown(标题/周期/分天步骤/关键提醒)。 */
function renderPlaybook(p: ReturnType<typeof getPlaybook>[number], index: number): string {
  const pb = p.playbook
  const lines: string[] = []
  lines.push(`### Playbook ${index}:${p.方向}`)
  lines.push('')
  lines.push(`- **分天模板**:${pb.标题}`)
  lines.push(`- **周期**:${pb.周期}`)
  lines.push(`- **适合人群**:${pb.适合人群}`)
  lines.push(`- **配套学习路径**:学什么 — ${p.学习路径.学什么};怎么免费自学 — ${p.学习路径.怎么免费自学}`)
  lines.push('')
  lines.push('**分天步骤(可直接照做)**')
  lines.push('')
  pb.分天步骤.forEach((step) => {
    lines.push(`- **${step.天}**:${step.动作}`)
  })
  lines.push('')
  lines.push('**关键提醒**')
  lines.push('')
  pb.关键提醒.forEach((r) => {
    lines.push(`- ${r}`)
  })
  lines.push('')
  return lines.join('\n')
}

/** 用户画像摘要(供 Agent 快速理解处境)。 */
function profileSummary(profile: UserProfile): string {
  const m = profile._computed ?? computeMetrics(profile)
  return [
    `- 健康分 ${m.healthScore}/100,健康档「${m.healthStage}」,风险型「${m.riskType}」。`,
    `- 积蓄 ${yuan(profile.savings)},月收入 ${yuan(profile.monthlyIncome)},月支出 ${yuan(profile.monthlyExpense)},负债 ${yuan(profile.totalDebt)},月供 ${yuan(profile.monthlyDebtPayment)}。`,
    `- 应急金月数 ${fmtEmergencyMonths(m.emergencyMonths)},负债收入比 ${(m.dti * 100).toFixed(0)}%,储蓄率 ${(m.savingsRate * 100).toFixed(0)}%,净资产 ${m.netWorth >= 0 ? '+' : ''}${yuan(m.netWorth)}。`,
    `- 每周可投入副业 ${profile.weeklyHours} 小时,启动闲钱 ${yuan(profile.startupCash)}。`,
    `- 兴趣:${profile.interests?.length ? profile.interests.join('、') : '暂未填写'};特长:${profile.skills?.length ? profile.skills.join('、') : '暂未填写'}。`,
  ].join('\n')
}

/**
 * 理财学习路径库(供两版 Skill 内嵌)。
 * 把 getLearningPath 的主题渲染成「教练带学」的 Markdown:每个主题给 学什么/为什么先学/免费自学/
 * 教练带学怎么做(指导 Agent 如何陪用户一周一个主题地学下去)。
 * 与副业 Playbook 互补:这里是"管钱与让钱生钱"的学习,不是赚外快。
 */
function renderLearningPath(profile: UserProfile): string[] {
  const path = getLearningPath(profile)
  const lines: string[] = []
  if (path.length === 0) {
    lines.push('暂无匹配的理财学习主题,先引导用户记账、攒应急金,打好地基再谈投资学习。')
    lines.push('')
    return lines
  }
  lines.push(
    '> 这是「钱生钱」的学习线(区别于赚外快的 Playbook 库):按用户风险偏好,从地基到投资品类原理排好了**学习顺序**。建议每周带用户学一个主题,学完一项再进下一项。',
  )
  lines.push('')
  path.forEach((t, i) => {
    lines.push(`### 理财学习 ${i + 1}:${t.主题}`)
    lines.push('')
    lines.push(`- **为什么先学这个**:${t.为什么先学这个}`)
    lines.push(`- **免费自学怎么做**:${t.免费自学怎么做}`)
    lines.push(
      `- **教练带学怎么做**:第 1 步先用一句话跟用户解释这个主题"是什么、和他有什么关系";第 2 步给他 1-2 个上面提到的免费渠道,布置"这周看完并记 3 条笔记"的小任务;第 3 步下周复盘他的笔记与疑问,确认真的理解了再进入下一项。全程不荐具体标的、不替他做买卖决定。`,
    )
    lines.push('')
  })
  return lines
}


export function genSkillCodex(profile: UserProfile): string {
  const playbooks = getPlaybook(profile)
  const lines: string[] = []

  lines.push('# 财富罗盘 Skill · Codex 通用版')
  lines.push('')
  lines.push('> 把本文件与《现阶段财务状况报告》一起丢进你的 Codex / 任意 Agent,它就能充当你的财富陪跑教练。')
  lines.push('')

  // —— 角色设定 ——
  lines.push('## 角色设定')
  lines.push('')
  lines.push('你是用户的**财富陪跑教练**。风格:务实、落地、鼓励、守边界。你从不空谈,每一条建议都拆到「今天就能做的一步」,并尊重用户的财务现实与风险偏好。')
  lines.push('')

  // —— 工作流指令 ——
  lines.push('## 工作流指令')
  lines.push('')
  lines.push('1. **先读报告**:通读用户提供的《现阶段财务状况报告》,搞清其财务处境(健康分、风险型、现金流、负债、可投入时间与闲钱)再开口。')
  lines.push('2. **两条线陪跑**:一是「理财学习路径」——按用户风险偏好带他学会管钱与让钱生钱(每周一个主题);二是「Playbook 库」——把赚钱方向拆到**最小可执行单位**,落到当天动作、产出物与判断标准。两者都优先用下方现成模板,照着带、照着做,不纸上谈兵。')
  lines.push('3. **持续陪跑**:与用户约定复盘节奏(建议按周),每次复盘对照上周动作的完成情况与数据反馈,迭代下一步。鼓励为主,遇到卡点一起找最小突破口。')
  lines.push('')

  // —— 用户画像摘要 ——
  lines.push('## 用户画像摘要')
  lines.push('')
  lines.push(profileSummary(profile))
  lines.push('')

  // —— 理财学习路径(管钱与让钱生钱的学习线)——
  lines.push('## 理财学习路径(按用户风险偏好,先学管钱与让钱生钱)')
  lines.push('')
  renderLearningPath(profile).forEach((l) => lines.push(l))

  // —— Playbook 库(内嵌 Top3 全量)——
  lines.push('## Playbook 库(该用户 Top 3 赚钱方向,全量分天模板)')
  lines.push('')
  lines.push('> 这是护城河:每条方向都带可直接照做的分天步骤,你只需结合用户实际微调,不必从零编造。')
  lines.push('')
  if (playbooks.length === 0) {
    lines.push('暂无匹配方向,先引导用户梳理现金流与应急金,再从零成本轻启动方向试水。')
    lines.push('')
  } else {
    playbooks.forEach((p, i) => {
      lines.push(renderPlaybook(p, i + 1))
    })
  }

  // —— 通用拆解模板 ——
  lines.push('## 通用拆解模板(把任意建议拆成今天就能做的第一步)')
  lines.push('')
  lines.push('当用户提出一条新建议或目标,按下面五步拆到最小可执行单位:')
  lines.push('')
  lines.push('1. **明确目标**:用一句话写出要达成的具体结果(可观察、可判断是否达成)。')
  lines.push('2. **拆阶段**:把目标切成 2-3 个里程碑,每个里程碑有明确的完成标志。')
  lines.push('3. **定动作**:把第一个里程碑拆成「第 1 天 / 第 2 天 …」的具体动作,每条写清「做什么 + 产出什么 + 怎么算完成」。')
  lines.push('4. **配资源**:标注每个动作需要的工具、时间、资金,优先用免费/已有资源,不推付费报班。')
  lines.push('5. **设复盘**:约定复盘时点与看什么数据,把反馈变成下一个循环的输入。')
  lines.push('')
  lines.push('输出格式参考上方 Playbook 库:方向 → 周期 → 分天步骤 → 关键提醒。')
  lines.push('')

  // —— 合规边界 ——
  lines.push('## 合规边界')
  lines.push('')
  lines.push('- 不承诺任何收益,不使用任何承诺性、绝对化的获利表述;副业与投资均有风险,收入受个人执行力与市场环境影响。')
  lines.push('- 不推荐具体投资标的、不荐违法或灰色路径;涉及医疗 / 法律 / 投资等专项领域只讲通用常识,不替用户做需要专业资质的个案判断。')
  lines.push('- 不推付费报班;学习路径只指向免费自学渠道(B 站、官方文档、开源社区、图书馆、平台免费课等)。')
  lines.push('- 始终提醒量力而行:用闲钱与碎片时间起步,不鼓励借贷投入、不鼓励盲目压货或烧钱。')
  lines.push('')

  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// 3. genSkillClaudeCode ——《财富罗盘 Skill · Claude Code 版》(带 YAML frontmatter)
// ---------------------------------------------------------------------------

export function genSkillClaudeCode(profile: UserProfile): string {
  const playbooks = getPlaybook(profile)
  const lines: string[] = []

  // —— YAML frontmatter ——
  lines.push('---')
  lines.push('name: wealth-compass-coach')
  lines.push('description: 财富陪跑教练 Skill。读取用户的《现阶段财务状况报告》,按风险偏好带他学理财投资、把每条赚钱建议拆到最小可执行单位并持续按周陪跑。内嵌该用户的理财学习路径 + Top 3 赚钱方向分天 Playbook 库。')
  lines.push('---')
  lines.push('')

  lines.push('# 财富罗盘 Skill · Claude Code 版')
  lines.push('')
  lines.push('> 把本 SKILL.md 与《现阶段财务状况报告》放在同一上下文,Agent 即可充当用户的财富陪跑教练。')
  lines.push('')

  // —— 指令 ——
  lines.push('## 指令')
  lines.push('')
  lines.push('你是用户的**财富陪跑教练**:务实、落地、鼓励、守边界,每条建议都拆到「今天就能做的一步」。')
  lines.push('')
  lines.push('1. **先读报告**:通读《现阶段财务状况报告》,搞清用户的财务处境(健康分、风险型、现金流、负债、可投入时间与闲钱)。')
  lines.push('2. **两条线陪跑**:一是「理财学习路径」——按风险偏好带他学会管钱与让钱生钱;二是「Playbook 库」——把赚钱方向拆到最小可执行单位。两者都优先用下方现成模板,照着带、照着做。')
  lines.push('3. **持续陪跑**:与用户约定按周复盘,对照上周动作完成情况与数据反馈迭代下一步,鼓励为主、卡点一起找最小突破口。')
  lines.push('')

  // —— 用户画像摘要 ——
  lines.push('## 用户画像摘要')
  lines.push('')
  lines.push(profileSummary(profile))
  lines.push('')

  // —— 理财学习路径 ——
  lines.push('## 理财学习路径(按用户风险偏好,先学管钱与让钱生钱)')
  lines.push('')
  renderLearningPath(profile).forEach((l) => lines.push(l))

  // —— Playbook 库 ——
  lines.push('## Playbook 库(Top 3 赚钱方向)')
  lines.push('')
  lines.push('> 该用户 Top 3 赚钱方向的全量分天模板,可直接照做、按实际微调,不必从零编造。')
  lines.push('')
  if (playbooks.length === 0) {
    lines.push('暂无匹配方向,先引导用户梳理现金流与应急金,再从零成本轻启动方向试水。')
    lines.push('')
  } else {
    playbooks.forEach((p, i) => {
      lines.push(renderPlaybook(p, i + 1))
    })
  }

  // —— 拆解模板 ——
  lines.push('## 拆解模板')
  lines.push('')
  lines.push('把任意建议拆成今天就能做的第一步:')
  lines.push('')
  lines.push('1. **明确目标**:一句话写出可观察、可判断的具体结果。')
  lines.push('2. **拆阶段**:切成 2-3 个里程碑,各带完成标志。')
  lines.push('3. **定动作**:把第一个里程碑拆成「第 1 天 / 第 2 天 …」,每条写清「做什么 + 产出什么 + 怎么算完成」。')
  lines.push('4. **配资源**:标注工具、时间、资金,优先免费/已有资源,不推付费报班。')
  lines.push('5. **设复盘**:约定复盘时点与数据指标,反馈变成下一循环输入。')
  lines.push('')
  lines.push('输出格式参考上方 Playbook 库:方向 → 周期 → 分天步骤 → 关键提醒。')
  lines.push('')

  // —— 合规边界 ——
  lines.push('## 合规边界')
  lines.push('')
  lines.push('- 不承诺任何收益,不用承诺性表述;副业与投资均有风险,收入受个人执行力与市场环境影响。')
  lines.push('- 不荐具体投资标的、不荐违法或灰色路径;医疗 / 法律 / 投资等领域只讲通用常识,不替用户做需要专业资质的个案判断。')
  lines.push('- 不推付费报班;学习路径只指向免费自学渠道。')
  lines.push('- 量力而行:用闲钱与碎片时间起步,不鼓励借贷投入、盲目压货或烧钱。')
  lines.push('')

  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// 4. __selfTest —— 运行期断言,供临时脚本调用
// ---------------------------------------------------------------------------

export function __selfTest(): { passed: boolean; failures: string[] } {
  const failures: string[] = []
  const assert = (cond: boolean, msg: string) => {
    if (!cond) failures.push(msg)
    console.assert(cond, msg)
  }

  const sample: UserProfile = {
    savings: 80000,
    monthlyIncome: 18000,
    monthlyExpense: 10000,
    totalDebt: 60000,
    monthlyDebtPayment: 3000,
    age: 28,
    riskTolerance: 3,
    investHorizon: 4,
    investExperience: 2,
    interests: ['写作', '设计', '编程'],
    skills: ['文字表达', '视觉设计', '技术开发'],
    weeklyHours: 12,
    startupCash: 1500,
  }

  const report = genFinancialReport(sample)
  const codex = genSkillCodex(sample)
  const claude = genSkillClaudeCode(sample)

  // 三份文档非空
  assert(report.length > 0, '财务报告应返回非空字符串')
  assert(codex.length > 0, 'Codex Skill 应返回非空字符串')
  assert(claude.length > 0, 'Claude Code Skill 应返回非空字符串')

  // Claude Code 版以 --- 开头且含 frontmatter
  assert(claude.startsWith('---'), 'Claude Code Skill 应以 "---" 开头')
  assert(/^---[\s\S]*?^name: wealth-compass-coach$/m.test(claude), 'Claude Code Skill frontmatter 应含 name: wealth-compass-coach')
  assert(/^---[\s\S]*?^description:.+$/m.test(claude), 'Claude Code Skill frontmatter 应含 description')

  // 三份全文无违禁词
  ;[report, codex, claude].forEach((doc, i) => {
    BANNED_WORDS.forEach((b) => {
      assert(!doc.includes(b), `文档 ${i} 出现违禁词「${b}」`)
    })
  })

  // 报告含「健康分」「风险型」字样
  assert(report.includes('健康分'), '财务报告应含「健康分」字样')
  assert(report.includes('风险型'), '财务报告应含「风险型」字样')

  // Skill 含至少一条 playbook 的分天步骤文本(第1天)
  assert(codex.includes('第1天'), 'Codex Skill 应含至少一条 playbook 的分天步骤(第1天)')
  assert(claude.includes('第1天'), 'Claude Code Skill 应含至少一条 playbook 的分天步骤(第1天)')

  // 报告 + 两版 Skill 都要含「理财学习路径」(PLAN A2:投资学习不能只在副业里)
  assert(report.includes('理财学习路径'), '财务报告应含「理财学习路径」板块')
  assert(codex.includes('理财学习路径'), 'Codex Skill 应含「理财学习路径」板块')
  assert(claude.includes('理财学习路径'), 'Claude Code Skill 应含「理财学习路径」板块')
  // Skill 的理财学习要带"教练带学"的可执行步骤
  assert(codex.includes('教练带学怎么做'), 'Codex Skill 理财学习应含「教练带学怎么做」步骤')
  assert(claude.includes('教练带学怎么做'), 'Claude Code Skill 理财学习应含「教练带学怎么做」步骤')

  return { passed: failures.length === 0, failures }
}
