// 数据模型 —— 严格依据 ENGINE_SPEC 第1节定义
// 全部字段单位见 ENGINE_SPEC;金额单位为人民币元。

export interface UserProfile {
  // 阶段A 摸钱(单位:人民币元)
  savings: number // 积蓄/存款
  monthlyIncome: number // 月固定收入(税后)
  monthlyExpense: number // 月支出
  totalDebt: number // 负债总额
  monthlyDebtPayment: number // 每月还债额(房贷/车贷/消费贷月供合计)

  // 阶段B 摸风险
  age: number // 年龄(影响风险与期限)
  riskTolerance: number // 1-5,情景题映射
  investHorizon: number // 1-5,资金可投入时长
  investExperience: number // 1-3,无/少/有

  // 阶段C 摸能力资源
  interests: string[] // 兴趣标签
  skills: string[] // 特长标签
  weeklyHours: number // 每周可投入副业小时
  startupCash: number // 可用于启动副业的闲钱

  // 派生(引擎计算,不直接问)
  _computed?: ComputedMetrics
}

// 引擎派生指标 —— 依据 ENGINE_SPEC 第2/3节
export interface ComputedMetrics {
  emergencyMonths: number // 应急金月数 = savings / monthlyExpense
  dti: number // 负债收入比 = monthlyDebtPayment / monthlyIncome
  savingsRate: number // 储蓄率 = (income - expense) / income
  netWorth: number // 净资产 = savings - totalDebt
  healthScore: number // 综合健康分 0-100
  healthStage: HealthStage // 健康分档
  riskType: RiskType // 风险分型
}

// 综合健康分四档(ENGINE_SPEC 第2节第6条)
export type HealthStage = '起步期' | '稳健期' | '成长期' | '自由进阶期'

// 风险分型五型(ENGINE_SPEC 第3节)
export type RiskType = '保守' | '稳健' | '平衡' | '进取' | '激进'
