// 财富罗盘 · 判断引擎(纯逻辑层)
// 严格依据 ENGINE_SPEC 第0/2/3/4 节实现。
// 本文件不依赖任何 UI/React,全部为纯函数,输入 UserProfile,输出派生结果。

import type {
  UserProfile,
  ComputedMetrics,
  HealthStage,
  RiskType,
} from './types'

// ---------------------------------------------------------------------------
// 工具:把任意值夹在 [lo, hi] 区间
// ---------------------------------------------------------------------------
const clamp = (x: number, lo: number, hi: number): number =>
  Math.min(hi, Math.max(lo, x))

// ---------------------------------------------------------------------------
// 1. computeMetrics —— SPEC 第2节财务健康模型
// ---------------------------------------------------------------------------

/**
 * 应急金月数 = savings / monthlyExpense。
 * monthlyExpense 为 0 时(无支出记录)按"已具备完整应急金"安全处理,返回 Infinity,
 * 由子项打分函数再归一,避免除零。
 */
export function computeEmergencyMonths(profile: UserProfile): number {
  const { savings, monthlyExpense } = profile
  if (monthlyExpense <= 0) return Number.POSITIVE_INFINITY
  return savings / monthlyExpense
}

/**
 * 应急金子项打分(0-1):
 * ≥6 个月优秀(1.0)、3-6 良好、1-3 起步、<1 需优先补。
 */
function scoreEmergencyMonths(months: number): number {
  if (!Number.isFinite(months)) return 1 // 无支出 → 视为不缺应急金,给满分但后续会与其它项平衡
  if (months >= 6) return 1
  if (months >= 3) return 0.6 + (0.4 * (months - 3)) / 3 // 3→0.6, 6→1.0
  if (months >= 1) return 0.25 + (0.35 * (months - 1)) / 2 // 1→0.25, 3→0.6
  return clamp(0.25 * months, 0, 0.25) // 0→0, 1→0.25
}

/**
 * DTI = monthlyDebtPayment / monthlyIncome。
 * monthlyIncome 为 0 时安全返回 0(无收入则无法定义负债比,按无债务压力处理)。
 */
export function computeDTI(profile: UserProfile): number {
  const { monthlyDebtPayment, monthlyIncome } = profile
  if (monthlyIncome <= 0) return 0
  return monthlyDebtPayment / monthlyIncome
}

/**
 * DTI 子项打分(0-1):越低越好。
 * ≤20% 健康(1.0)、20-36% 可控、36-50% 偏重、>50% 警戒。
 */
function scoreDTI(dti: number): number {
  if (dti <= 0.2) return 1
  if (dti <= 0.36) return 1 - (0.4 * (dti - 0.2)) / 0.16 // 0.2→1.0, 0.36→0.6
  if (dti <= 0.5) return 0.6 - (0.3 * (dti - 0.36)) / 0.14 // 0.36→0.6, 0.5→0.3
  return clamp(0.3 - 0.3 * (dti - 0.5), 0, 0.3) // 0.5→0.3, 越高越接近 0
}

/**
 * 储蓄率 = (monthlyIncome - monthlyExpense) / monthlyIncome。
 * monthlyIncome 为 0 时安全返回 0。
 */
export function computeSavingsRate(profile: UserProfile): number {
  const { monthlyIncome, monthlyExpense } = profile
  if (monthlyIncome <= 0) return 0
  return (monthlyIncome - monthlyExpense) / monthlyIncome
}

/**
 * 储蓄率子项打分(0-1):
 * ≥30% 优秀(1.0)、15-30% 良好、0-15% 起步、<0 入不敷出。
 */
function scoreSavingsRate(rate: number): number {
  if (rate >= 0.3) return 1
  if (rate >= 0.15) return 0.6 + (0.4 * (rate - 0.15)) / 0.15 // 0.15→0.6, 0.3→1.0
  if (rate >= 0) return 0.25 + (0.35 * rate) / 0.15 // 0→0.25, 0.15→0.6
  return clamp(0.25 + 0.25 * rate, 0, 0.25) // 负值向下扣,封顶 0.25、封底 0
}

/** 净资产 = savings - totalDebt。 */
export function computeNetWorth(profile: UserProfile): number {
  return profile.savings - profile.totalDebt
}

/**
 * 净资产子项打分(0-1):SPEC 只要求"净资产为正"占 15%。
 * 为正即得满分;为负按负债深度线性扣分,封底 0。
 */
function scoreNetWorth(netWorth: number, savings: number): number {
  if (netWorth >= 0) return 1
  // 负值:以积蓄为参考尺度线性衰减,封底 0,保证不会因巨额负债溢出
  const scale = savings > 0 ? savings : 1
  return clamp(1 + netWorth / scale, 0, 1)
}

/** 综合健康分(0-100):应急金30% + DTI25% + 储蓄率30% + 净资产15%。 */
export function computeHealthScore(profile: UserProfile): number {
  const emergencyMonths = computeEmergencyMonths(profile)
  const dti = computeDTI(profile)
  const savingsRate = computeSavingsRate(profile)
  const netWorth = computeNetWorth(profile)

  const score =
    scoreEmergencyMonths(emergencyMonths) * 0.3 +
    scoreDTI(dti) * 0.25 +
    scoreSavingsRate(savingsRate) * 0.3 +
    scoreNetWorth(netWorth, profile.savings) * 0.15

  return Math.round(clamp(score, 0, 1) * 100)
}

/** 健康分四档映射(SPEC 第2节第6条)。 */
export function stageFromScore(score: number): HealthStage {
  if (score >= 85) return '自由进阶期'
  if (score >= 65) return '成长期'
  if (score >= 40) return '稳健期'
  return '起步期'
}

/**
 * 计算全部派生指标(含风险型,风险型由 computeRiskType 给出)。
 */
export function computeMetrics(profile: UserProfile): ComputedMetrics {
  const healthScore = computeHealthScore(profile)
  return {
    emergencyMonths: computeEmergencyMonths(profile),
    dti: computeDTI(profile),
    savingsRate: computeSavingsRate(profile),
    netWorth: computeNetWorth(profile),
    healthScore,
    healthStage: stageFromScore(healthScore),
    riskType: computeRiskType(profile),
  }
}

// ---------------------------------------------------------------------------
// 2. computeRiskType —— SPEC 第3节风险分型
// ---------------------------------------------------------------------------

/**
 * risk_score = riskTolerance*0.5 + investHorizon*0.3 + investExperience*0.2
 * (investExperience 取值 1-3,先归一到 1-5 尺度),结果本身在 1-5 区间。
 * age 微调:年龄越大略降(每超过 40 岁 10 年,扣 0.2,封底不溢出下界)。
 */
export function computeRiskScore(profile: UserProfile): number {
  const expNorm = 1 + ((profile.investExperience - 1) / 2) * 4 // 1-3 → 1-5
  let score =
    profile.riskTolerance * 0.5 +
    profile.investHorizon * 0.3 +
    expNorm * 0.2

  // 年龄微调:基准 40 岁,每大 10 岁降 0.2
  if (profile.age > 40) {
    score -= 0.2 * Math.floor((profile.age - 40) / 10)
  }
  return clamp(score, 1, 5)
}

/** 风险五型映射(SPEC 第3节)。 */
export function riskTypeFromScore(score: number): RiskType {
  if (score >= 4.2) return '激进'
  if (score >= 3.4) return '进取'
  if (score >= 2.6) return '平衡'
  if (score >= 1.8) return '稳健'
  return '保守'
}

export function computeRiskType(profile: UserProfile): RiskType {
  return riskTypeFromScore(computeRiskScore(profile))
}

// ---------------------------------------------------------------------------
// 3. getHealthInsights —— 每个指标的通俗解读 + 鼓励性下一步(SPEC 铁律:全程鼓励)
// ---------------------------------------------------------------------------

export interface HealthInsight {
  label: string
  value: string
  rating: '优秀' | '良好' | '起步' | '需关注'
  reading: string // 通俗解读
  nextStep: string // 鼓励性下一步
}

type Rating = HealthInsight['rating']

function ratingFromScore(s: number): Rating {
  if (s >= 0.8) return '优秀'
  if (s >= 0.5) return '良好'
  if (s >= 0.2) return '起步'
  return '需关注'
}

export function getHealthInsights(metrics: ComputedMetrics): HealthInsight[] {
  const insights: HealthInsight[] = []

  // 应急金月数
  {
    const months = metrics.emergencyMonths
    const score = scoreEmergencyMonths(months)
    const rating = ratingFromScore(score)
    const value = Number.isFinite(months)
      ? `${months.toFixed(1)} 个月`
      : '暂无固定支出'
    insights.push({
      label: '应急金月数',
      value,
      rating,
      reading:
        rating === '优秀'
          ? '你的"安全垫"很厚实,哪怕临时断收也能从容应对,这份踏实感很珍贵。'
          : rating === '良好'
            ? '应急金已经够用,继续稳稳攒,你会越来越有底气。'
            : rating === '起步'
              ? '已经迈出第一步啦,先攒到 3 个月开销就是一个很棒的小目标。'
              : '别急,我们从"先攒出 1 个月开销"开始,小步快跑很快能看到进展。',
      nextStep:
        rating === '优秀'
          ? '保持当前应急金规模,把超出部分的闲钱逐步转入钱生钱框架。'
          : '每月固定先存一小笔,优先把应急金补到 3 个月开销。',
    })
  }

  // 负债收入比 DTI
  {
    const dti = metrics.dti
    const score = scoreDTI(dti)
    const rating = ratingFromScore(score)
    insights.push({
      label: '负债收入比',
      value: `${(dti * 100).toFixed(0)}%`,
      rating,
      reading:
        rating === '优秀'
          ? '债务负担很轻,你的现金流留给生活和未来的空间很宽裕。'
          : rating === '良好'
            ? '负债在可控范围,继续保持节奏,慢慢就能降得更轻松。'
            : rating === '起步'
              ? '债务有点分量了,别担心,有计划地还就能稳步降下来。'
              : '负债偏高,我们一起来排个优先级,先把高息债务慢慢消化掉。',
      nextStep:
        rating === '优秀'
          ? '维持当前节奏,有余力时优先清掉高息的小额贷款。'
          : '列出各笔债务利率,优先多还利率最高的那一笔。',
    })
  }

  // 储蓄率
  {
    const rate = metrics.savingsRate
    const score = scoreSavingsRate(rate)
    const rating = ratingFromScore(score)
    insights.push({
      label: '储蓄率',
      value: `${(rate * 100).toFixed(0)}%`,
      rating,
      reading:
        rate >= 0.3
          ? '储蓄率很漂亮,你在为未来的自己持续输送弹药,太棒了。'
          : rate >= 0.15
            ? '已经养成储蓄好习惯,稍作优化就能再上一个台阶。'
            : rate >= 0
              ? '有存钱意识就很棒,我们一起找出能再省一点点的地方。'
              : '最近开销有点紧,先做一次温和的支出梳理,不必苛责自己。',
      nextStep:
        rate >= 0.15
          ? '把每月储蓄先自动划转,养成"先存后花"的节奏。'
          : '用 50/30/20 预算给支出分类,先从"想要"里挤出 5% 存起来。',
    })
  }

  // 净资产
  {
    const nw = metrics.netWorth
    const score = scoreNetWorth(nw, 1) // 这里只看正负;正即满分
    const rating = nw >= 0 ? '优秀' : score >= 0.5 ? '良好' : score >= 0.2 ? '起步' : '需关注'
    insights.push({
      label: '净资产',
      value: `${nw >= 0 ? '+' : ''}${nw.toLocaleString('zh-CN')} 元`,
      rating,
      reading:
        nw >= 0
          ? '净资产为正,你已经拥有真正属于自己的财富底盘,值得肯定。'
          : '目前净资产还是负的,这不丢人,只要债务在下降就是在前进。',
      nextStep:
        nw >= 0
          ? '把正净资产里的一部分闲钱,逐步放入与风险型匹配的钱生钱框架。'
          : '专注把高息负债降下来,净资产会自然向正方向转正。',
    })
  }

  return insights
}

// ---------------------------------------------------------------------------
// 4. getInvestmentFramework —— SPEC 第4节,境内合法品类配置框架
// 铁律:严禁出现 美股/纳斯达克/港股/海外/虚拟币/个股。
// 只用境内品类:银行存款/大额存单/国债/国债逆回购/货币基金/债券基金/A股宽基指数基金/行业ETF/黄金积存。
// ---------------------------------------------------------------------------

export interface InvestmentItem {
  品类: string
  比例区间: string
  为什么适合你: string
  风险提示: string
}

const COMMON_DISCLAIMER =
  '品类原理仅供参考,不构成投资建议,不承诺收益;投资有风险,决策需谨慎。'

export function getInvestmentFramework(riskType: RiskType): InvestmentItem[] {
  switch (riskType) {
    case '保守':
      return [
        { 品类: '银行活期/定期存款', 比例区间: '40%-55%', 为什么适合你: '保本、随时可用,给你最稳的安心感,正好契合你偏好确定性的特点。', 风险提示: COMMON_DISCLAIMER + '存款受存款保险制度保护(单家银行50万以内)。' },
        { 品类: '大额存单', 比例区间: '20%-30%', 为什么适合你: '利率高于普通定期、同样保本,适合放一笔中期不动的钱。', 风险提示: COMMON_DISCLAIMER + '提前支取会按活期计息,注意流动性安排。' },
        { 品类: '国债', 比例区间: '15%-25%', 为什么适合你: '国家信用背书、收益确定,是稳健配置的压舱石。', 风险提示: COMMON_DISCLAIMER + '记账式国债价格随市场利率波动。' },
        { 品类: '货币基金', 比例区间: '10%-15%', 为什么适合你: '进出灵活、波动极小,适合放应急金和零钱。', 风险提示: COMMON_DISCLAIMER + '货币基金不保本,极端情况下可能为负。' },
        { 品类: 'A股宽基指数基金(定投,极小比例)', 比例区间: '0%-5%', 为什么适合你: '极少量试水,让你慢慢熟悉权益类波动,不伤筋动骨。', 风险提示: COMMON_DISCLAIMER + '指数基金净值有波动,短期可能浮亏。' },
      ]
    case '稳健':
      return [
        { 品类: '银行定期存款/大额存单', 比例区间: '30%-40%', 为什么适合你: '保本底仓,给整体配置一个稳定的"锚"。', 风险提示: COMMON_DISCLAIMER + '提前支取按活期计息。' },
        { 品类: '国债 + 国债逆回购', 比例区间: '20%-30%', 为什么适合你: '国债做中期稳健,逆回购打理短期闲置资金,都很安全。', 风险提示: COMMON_DISCLAIMER + '逆回购收益随资金面波动。' },
        { 品类: '债券基金', 比例区间: '20%-25%', 为什么适合你: '专业管理、流动性好,比单只债券更分散,稳健中博取略高收益。', 风险提示: COMMON_DISCLAIMER + '债基净值会因利率与信用波动。' },
        { 品类: '货币基金', 比例区间: '10%-15%', 为什么适合你: '放应急金和日常零钱,随用随取。', 风险提示: COMMON_DISCLAIMER + '货币基金不保本。' },
        { 品类: 'A股宽基指数基金(定投)', 比例区间: '5%-15%', 为什么适合你: '小比例定投沪深300/中证500这类宽基,长期分享市场整体成长。', 风险提示: COMMON_DISCLAIMER + '定投需长期坚持,短期可能浮亏。' },
      ]
    case '平衡':
      return [
        { 品类: '银行存款/大额存单 + 货币基金', 比例区间: '25%-35%', 为什么适合你: '保留应急金底仓,确保流动性安全。', 风险提示: COMMON_DISCLAIMER + '存款保本,货基不保本。' },
        { 品类: '债券基金 + 国债', 比例区间: '30%-35%', 为什么适合你: '中低波动打底,平衡组合的稳定性。', 风险提示: COMMON_DISCLAIMER + '债基受利率与信用风险影响。' },
        { 品类: 'A股宽基指数基金(定投)', 比例区间: '25%-30%', 为什么适合你: '宽基覆盖一篮子成分,天然分散单一公司风险,长期定投平滑波动,适合你的承受力。', 风险提示: COMMON_DISCLAIMER + '权益类波动较大,需坚持长期定投。' },
        { 品类: '黄金积存', 比例区间: '5%-10%', 为什么适合你: '与股债相关性低,做分散、抗通胀的小配置。', 风险提示: COMMON_DISCLAIMER + '金价以人民币计价有汇率与波动风险。' },
      ]
    case '进取':
      return [
        { 品类: '银行存款/货币基金(底仓)', 比例区间: '15%-25%', 为什么适合你: '留足应急金,让你敢于坚持长期定投。', 风险提示: COMMON_DISCLAIMER + '货基不保本,存款保本。' },
        { 品类: '债券基金 + 国债', 比例区间: '20%-25%', 为什么适合你: '保留一部分稳健资产,给组合提供缓冲。', 风险提示: COMMON_DISCLAIMER + '债基有利率与信用波动。' },
        { 品类: 'A股宽基指数基金(定投,加码)', 比例区间: '35%-45%', 为什么适合你: '提高宽基定投比例,长期博取市场成长红利。', 风险提示: COMMON_DISCLAIMER + '权益类波动大,短期浮亏可能较深。' },
        { 品类: '行业ETF(定投)', 比例区间: '10%-15%', 为什么适合你: '在宽基之外分散到看好的行业,提升进攻性。', 风险提示: COMMON_DISCLAIMER + '行业ETF波动远大于宽基,需控制比例。' },
        { 品类: '黄金积存', 比例区间: '0%-5%', 为什么适合你: '小比例分散,作为组合的"减震器"。', 风险提示: COMMON_DISCLAIMER + '金价有波动与汇率风险。' },
      ]
    case '激进':
      return [
        { 品类: '银行存款/货币基金(底仓)', 比例区间: '10%-15%', 为什么适合你: '即便激进,也要留足应急金,只动闲钱。', 风险提示: COMMON_DISCLAIMER + '货基不保本,存款保本。' },
        { 品类: '债券基金 + 国债', 比例区间: '10%-15%', 为什么适合你: '保留少量稳健缓冲,避免全仓权益的极端波动。', 风险提示: COMMON_DISCLAIMER + '债基有波动。' },
        { 品类: 'A股宽基指数基金(定投,较高比例)', 比例区间: '40%-50%', 为什么适合你: '用长期定投承担波动,争取市场长期成长。', 风险提示: COMMON_DISCLAIMER + '波动大,必须做好长期、闲钱、定投的心理准备。' },
        { 品类: '行业ETF(定投)', 比例区间: '15%-25%', 为什么适合你: '进攻性更强,在看好方向上分散配置。', 风险提示: COMMON_DISCLAIMER + '行业ETF波动剧烈,严控比例、严守纪律。' },
        { 品类: '黄金积存', 比例区间: '5%-10%', 为什么适合你: '做分散与抗通胀的小配置。', 风险提示: COMMON_DISCLAIMER + '金价有波动与汇率风险。' },
      ]
    default: {
      // 穷尽保护:未知类型退回保守框架,绝不让用户拿不到建议
      const _exhaustive: never = riskType
      void _exhaustive
      return getInvestmentFramework('保守')
    }
  }
}

// ---------------------------------------------------------------------------
// 5. __selfTest —— 运行期断言(用 console.assert),供临时脚本调用
// ---------------------------------------------------------------------------

export function __selfTest(): { passed: boolean; failures: string[] } {
  const failures: string[] = []
  const assert = (cond: boolean, msg: string) => {
    if (!cond) failures.push(msg)
    console.assert(cond, msg)
  }

  // 高储蓄低负债 vs 高负债零储蓄
  const strong: UserProfile = {
    savings: 300000,
    monthlyIncome: 30000,
    monthlyExpense: 12000,
    totalDebt: 50000,
    monthlyDebtPayment: 2000,
    age: 30,
    riskTolerance: 3,
    investHorizon: 3,
    investExperience: 2,
    interests: [],
    skills: [],
    weeklyHours: 0,
    startupCash: 0,
  }
  const weak: UserProfile = {
    savings: 0,
    monthlyIncome: 10000,
    monthlyExpense: 12000,
    totalDebt: 300000,
    monthlyDebtPayment: 6000,
    age: 30,
    riskTolerance: 3,
    investHorizon: 3,
    investExperience: 2,
    interests: [],
    skills: [],
    weeklyHours: 0,
    startupCash: 0,
  }
  const strongScore = computeHealthScore(strong)
  const weakScore = computeHealthScore(weak)
  assert(strongScore > weakScore, `健康分:高储蓄低负债(${strongScore})应高于高负债零储蓄(${weakScore})`)
  assert(strongScore >= 0 && strongScore <= 100, `健康分应在0-100,实际 ${strongScore}`)
  assert(weakScore >= 0 && weakScore <= 100, `健康分应在0-100,实际 ${weakScore}`)

  // riskTolerance=5 比 =1 更激进
  const base = (rt: number): UserProfile => ({
    savings: 50000,
    monthlyIncome: 15000,
    monthlyExpense: 9000,
    totalDebt: 20000,
    monthlyDebtPayment: 1500,
    age: 30,
    riskTolerance: rt,
    investHorizon: 3,
    investExperience: 2,
    interests: [],
    skills: [],
    weeklyHours: 0,
    startupCash: 0,
  })
  const aggressiveScore = computeRiskScore(base(5))
  const conservativeScore = computeRiskScore(base(1))
  assert(aggressiveScore > conservativeScore, `风险分:rt=5(${aggressiveScore})应高于rt=1(${conservativeScore})`)
  const aggressiveType = computeRiskType(base(5))
  const conservativeType = computeRiskType(base(1))
  const order: RiskType[] = ['保守', '稳健', '平衡', '进取', '激进']
  assert(order.indexOf(aggressiveType) > order.indexOf(conservativeType), `风险型:rt=5(${aggressiveType})应比rt=1(${conservativeType})更激进`)

  // 框架不含违禁词
  const banned = ['美股', '纳斯达克', '港股', '海外', '虚拟币', '加密', '比特币', '个股']
  ;(['保守', '稳健', '平衡', '进取', '激进'] as RiskType[]).forEach((rt) => {
    const framework = getInvestmentFramework(rt)
    framework.forEach((item) => {
      const text = item.品类 + item.为什么适合你 + item.风险提示
      banned.forEach((b) => {
        assert(!text.includes(b), `风险型 ${rt} 框架出现违禁词 "${b}":${item.品类}`)
      })
    })
  })

  // 计算指标安全:零收入零支出不抛错
  const edge: UserProfile = {
    savings: 0,
    monthlyIncome: 0,
    monthlyExpense: 0,
    totalDebt: 0,
    monthlyDebtPayment: 0,
    age: 25,
    riskTolerance: 1,
    investHorizon: 1,
    investExperience: 1,
    interests: [],
    skills: [],
    weeklyHours: 0,
    startupCash: 0,
  }
  const edgeMetrics = computeMetrics(edge)
  assert(Number.isFinite(edgeMetrics.healthScore), '边界:零收入零支出应产出有限健康分')

  return { passed: failures.length === 0, failures }
}
