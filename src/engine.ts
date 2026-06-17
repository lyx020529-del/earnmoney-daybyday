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
          ? '保持当前应急金规模,把超出部分的闲钱逐步按你的风险偏好安排起来。'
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
          ? '把正净资产里的一部分闲钱,逐步按你的风险型安排起来。'
          : '专注把高息负债降下来,净资产会自然向正方向转正。',
    })
  }

  return insights
}

// ---------------------------------------------------------------------------
// (原 4. getInvestmentFramework 已移除)
// PLAN_v2 A2 把"钱生钱"从"推具体标的/配比"转向"推学习路径",
// 该按比例荐配的框架已下线,改由 getLearningPath(见上)提供"学什么、怎么免费自学"。
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 5. getLearningPath —— 理财学习路径(PLAN_v2 A2:钱生钱从"推标的"转向"推学习路径")
// 铁律:不推具体投资标的/平台,只讲"学什么理财与投资知识、怎么免费自学",
// 按风险型 + 健康档个性化。强调先打地基(应急金/记账/无脑储蓄)再学投资品类原理。
// 仍守境内合法框架:只涉及境内合法品类的"知识学习",严禁美股/港股/虚拟币/个股荐买。
// ---------------------------------------------------------------------------

export interface LearningTopic {
  主题: string // 学什么(一个理财/投资知识主题)
  为什么先学这个: string // 结合该用户处境的理由
  免费自学怎么做: string // 免费自学路径(官方投教/公开课/图书馆等,不指名收费课)
}

/** 风险型 → 适合学习的投资品类知识(只讲"学原理",不荐买)。 */
function riskLearningTopic(riskType: RiskType): LearningTopic {
  switch (riskType) {
    case '保守':
      return {
        主题: '保本与低波动品类的原理(银行存款、大额存单、国债、货币基金)',
        为什么先学这个: '你偏好确定性,先把"本金安全、随取随用"这类工具的利率、期限、流动性搞懂,心里才踏实。',
        免费自学怎么做:
          '看中国人民银行/银保监会的投资者教育栏目,搜"存款保险制度""国债怎么买"的官方科普;在图书馆借一本讲家庭理财基础的书通读一遍。',
      }
    case '稳健':
      return {
        主题: '稳健品类的原理(国债逆回购、债券基金的收益与风险来源)',
        为什么先学这个: '在保本底仓之外,你可以理解"用一点波动换略高收益"是怎么回事,知道债基为什么会涨跌。',
        免费自学怎么做:
          '看交易所/基金业协会的投资者教育公开内容,搜"债券基金净值为什么波动""国债逆回购怎么操作"的官方讲解;关注权威财经媒体的科普专栏。',
      }
    case '平衡':
      return {
        主题: '资产配置与宽基指数基金定投的原理',
        为什么先学这个: '你的承受力适中,核心要懂"不把鸡蛋放一个篮子"和"长期定投平滑波动"这两个底层逻辑。',
        免费自学怎么做:
          '搜基金业协会"指数基金投资者教育""定投原理"的官方材料;在 B 站看讲资产配置的科普(认准持牌机构/高校公开课),不看荐股喊单内容。',
      }
    case '进取':
      return {
        主题: '权益类波动的理解与定投纪律(宽基为主、行业ETF为辅的原理)',
        为什么先学这个: '你能承受较大波动,但要先建立"波动不等于亏损""靠纪律而非择时"的认知,才不会在下跌时乱动作。',
        免费自学怎么做:
          '看交易所对 ETF/指数基金的官方投教,搜"为什么不要追涨杀跌""定投止盈"的权威讲解;读一本讲指数投资的经典书(图书馆可借)。',
      }
    case '激进':
      return {
        主题: '高波动下的风险管理与仓位纪律',
        为什么先学这个: '你愿意承担更高波动,越是这样越要先学"只用闲钱、严控仓位、长期持有"的风控原则,把风险关进笼子。',
        免费自学怎么做:
          '系统学交易所/基金业协会关于风险承受能力与仓位管理的投教内容;搜"最大回撤""仓位管理"的权威科普;远离任何"内幕""稳赚"信息源。',
      }
    default: {
      const _exhaustive: never = riskType
      void _exhaustive
      return riskLearningTopic('保守')
    }
  }
}

/**
 * 生成个性化「理财学习路径」(2-4 个主题,有先后顺序)。
 * 逻辑:先按健康档补地基(应急金/记账/还债),再按风险型学对应投资品类原理。
 * 与"赚钱小妙招"(副业)完全不同:这里学的是"怎么管钱、怎么让钱生钱"的知识。
 */
export function getLearningPath(profile: UserProfile): LearningTopic[] {
  const metrics = profile._computed ?? computeMetrics(profile)
  // 地基主题(按需触发,可能 0-3 条);风险型与防骗为"核心两条",始终保留、绝不裁剪。
  const foundations: LearningTopic[] = []

  // 地基1:记账与预算 —— 储蓄率低/起步期
  if (metrics.savingsRate < 0.15 || metrics.healthStage === '起步期') {
    foundations.push({
      主题: '记账与预算管理(看清钱去哪了)',
      为什么先学这个:
        '你的储蓄率还有提升空间,先学会记账和给支出分类,是让钱生钱之前最划算的一步。',
      免费自学怎么做:
        '用任意免费记账 App 记满一个月,学 50/30/20 预算法;搜官方投教或权威媒体讲"如何做家庭预算"的免费内容。',
    })
  }

  // 地基2:高负债优先学还债与现金流(DTI 偏高)
  if (metrics.dti > 0.36) {
    foundations.push({
      主题: '债务管理与现金流优先级',
      为什么先学这个:
        '你的月供占收入偏高,先学会区分高息/低息债务、按利率排序还款,比急着投资更重要。',
      免费自学怎么做:
        '搜"债务雪球法 vs 雪崩法""如何评估贷款利率"的科普;用免费表格列出每笔债务的利率和余额,排出还款顺序。',
    })
  }

  // 地基3:应急金概念 —— 应急金不足
  if (Number.isFinite(metrics.emergencyMonths) && metrics.emergencyMonths < 3) {
    foundations.push({
      主题: '应急金的意义与储备方法',
      为什么先学这个:
        '你的应急金还没攒够,先理解"为什么要留 3-6 个月开销"以及把它放在哪类低风险工具里,是投资前的安全垫。',
      免费自学怎么做:
        '搜官方投教"家庭应急资金"相关科普;了解货币基金/活期存款这类随取随用工具的特点(只学原理,不必急着买)。',
    })
  }

  // 核心两条:风险型品类原理 + 投资心态防骗(合规护栏)——始终包含,不被地基挤掉
  const core: LearningTopic[] = [
    riskLearningTopic(metrics.riskType),
    {
      主题: '投资心态与防骗常识',
      为什么先学这个:
        '不管学哪种投资,先建立"不懂不投、不碰承诺高收益的产品"的底线,能帮你避开绝大多数坑。',
      免费自学怎么做:
        '看证监会/公安部反诈中心关于"非法集资""荐股诈骗"的官方提示;牢记任何承诺"高息不赔""零风险高回报"的产品都是危险信号。',
    },
  ]

  // 总量控制在 4 条:地基最多保留 2 条(在前),核心两条始终在后。
  // 这样即使三项地基全触发(起步期/高负债/没应急金的核心人群),防骗护栏也绝不会被裁掉。
  return [...foundations.slice(0, 2), ...core]
}

// ---------------------------------------------------------------------------
// 6. __selfTest —— 运行期断言(用 console.assert),供临时脚本调用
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

  // 理财学习路径:每种风险型都产出 2-4 条、字段非空、不含荐买违禁词
  const lpBanned = ['保证', '稳赚', '月入过万', '必定', '一定能赚', '保本收益', '包赚', '美股', '纳斯达克', '港股', '海外', '虚拟币', '比特币', '个股']
  ;(['保守', '稳健', '平衡', '进取', '激进'] as RiskType[]).forEach((rt) => {
    const p = base(3)
    p.riskTolerance = rt === '保守' ? 1 : rt === '激进' ? 5 : 3
    // 直接用 riskType 维度覆盖:构造不同储蓄/负债画像也跑一遍
    const path = getLearningPath({ ...p, monthlyExpense: 9000, savings: 5000, totalDebt: 200000, monthlyDebtPayment: 6000 })
    assert(path.length >= 1 && path.length <= 4, `学习路径数量应在1-4,实际 ${path.length}`)
    path.forEach((t) => {
      assert(Boolean(t.主题 && t.为什么先学这个 && t.免费自学怎么做), `学习路径字段不应为空:${t.主题}`)
      const text = t.主题 + t.为什么先学这个 + t.免费自学怎么做
      lpBanned.forEach((b) => assert(!text.includes(b), `学习路径出现违禁词「${b}」:${t.主题}`))
    })
  })
  // 学习路径必含"投资心态/防骗"收尾(合规护栏)
  {
    const path = getLearningPath(base(3))
    assert(path.some((t) => t.主题.includes('防骗') || t.主题.includes('心态')), '学习路径应含投资心态与防骗收尾')
  }
  // 合规护栏:核心目标人群(起步期/高负债/没应急金,三项地基全触发)也绝不能丢防骗护栏
  {
    const vuln = getLearningPath({
      savings: 1000, monthlyIncome: 8000, monthlyExpense: 7800,
      totalDebt: 200000, monthlyDebtPayment: 5000,
      age: 35, riskTolerance: 2, investHorizon: 2, investExperience: 1,
      interests: [], skills: [], weeklyHours: 5, startupCash: 0,
    })
    assert(vuln.length <= 4, `学习路径应 ≤4 条,实际 ${vuln.length}`)
    assert(vuln.some((t) => t.主题.includes('防骗')), '高负债起步人群也必须保留防骗护栏(不能被地基挤掉)')
    assert(vuln.some((t) => t.主题.includes('原理')), '高负债起步人群也应保留风险型品类原理')
  }

  return { passed: failures.length === 0, failures }
}
