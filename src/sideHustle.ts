// 挑钱建议 —— 副业/小生意匹配(ENGINE_SPEC 第5节:产品灵魂)
//
// 本轮:建立"本土副业知识库"+真实匹配打分(兴趣+特长+时间+闲钱+健康档+风险型)。
// 铁律(SPEC 第0节):本土化(抖音/小红书/B站/视频号/闲鱼/淘宝/拼多多/社区团购等方向),
// 严禁承诺收入、严禁违法内容;只改本文件,matchSideHustles 签名与 SideHustleSuggestion 结构不变。
//
// ── 接口契约(保持不变)──────────────────────────────────────────────
// export interface SideHustleSuggestion {
//   方向: string
//   为什么适合你: string
//   起步第一步: string
//   大致投入: { 时间: string; 资金: string; 难度: string }
//   风险提示: string
// }
// export function matchSideHustles(profile: UserProfile): SideHustleSuggestion[]
// ────────────────────────────────────────────────────────────────────

import type { UserProfile } from './types'
import type { RiskType } from './types'
import { computeMetrics } from './engine'

/** 一条挑钱建议的结构(严格对应 SPEC 第5节输出结构)。 */
export interface SideHustleSuggestion {
  方向: string
  为什么适合你: string
  起步第一步: string
  大致投入: { 时间: string; 资金: string; 难度: string }
  风险提示: string
}

// ---------------------------------------------------------------------------
// 本土副业知识库(SPEC 第5节五大类,方向级、不指名平台运营细节、不承诺收入)
// 兴趣/特长标签取自 questions.ts 的实际选项值,用于匹配。
// ---------------------------------------------------------------------------

/** 起步资金档:zero 零成本 / low 低成本 / mid 中等 */
type CashTier = 'zero' | 'low' | 'mid'
/** 时间投入档:light 轻 / medium 中 / heavy 重 */
type TimeTier = 'light' | 'medium' | 'heavy'
/** 副业类别(对应 SPEC 第5节五大类) */
type HustleCategory =
  | '内容创作'
  | '技能变现'
  | '电商小生意'
  | '知识付费'
  | '手艺本地服务'

/** 资金/时间档 → 展示文案 */
const CASH_LABEL: Record<CashTier, string> = {
  zero: '0 元(零成本)',
  low: '0-1000 元',
  mid: '1000-5000 元',
}
const TIME_LABEL: Record<TimeTier, string> = {
  light: '每周 3-5 小时',
  medium: '每周 5-15 小时',
  heavy: '每周 15 小时以上',
}

/** 知识库单条副业项(内部结构,不对外暴露)。 */
interface SideHustleItem {
  id: string
  名称: string
  类别: HustleCategory
  /** 关联兴趣标签(questions.ts interests 选项值) */
  兴趣标签: string[]
  /** 关联特长标签(questions.ts skills 选项值) */
  特长标签: string[]
  起步资金档: CashTier
  时间投入档: TimeTier
  难度: string
  /** "为什么适合你"模板,可含 {命中} 占位符,运行期填入命中的兴趣/特长 */
  理由模板: string
  起步第一步: string
  风险提示: string
}

const KNOWLEDGE_BASE: SideHustleItem[] = [
  // ───────── 内容创作 ─────────
  {
    id: 'short-video',
    名称: '短视频 / 图文种草(抖音·小红书·视频号方向)',
    类别: '内容创作',
    兴趣标签: ['拍摄剪辑', '设计', '摄影'],
    特长标签: ['视觉设计', '文字表达'],
    起步资金档: 'zero',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '内容创作几乎零成本启动,先用手机拍你熟悉的话题跑通最小闭环,{命中}能直接转化为选题与画面感。',
    起步第一步: '选定一个你最想聊的细分话题,一周内先发 3 条内容,只观察反馈、不急着变现。',
    风险提示: '内容起步阶段收入极不确定,先以积累粉丝与手感为主,不要提前购置昂贵设备。',
  },
  {
    id: 'writing-submit',
    名称: '写作投稿 / 自媒体图文',
    类别: '内容创作',
    兴趣标签: ['写作'],
    特长标签: ['文字表达'],
    起步资金档: 'zero',
    时间投入档: 'light',
    难度: '中低',
    理由模板: '一支笔一台电脑就能开始,碎片时间即可推进,{命中}让产出更顺,适合先靠投稿或专栏练手。',
    起步第一步: '挑一个你熟悉的领域,写一篇 800-1500 字的稿子,投给对应的公众号或发到图文平台试水。',
    风险提示: '过稿率与阅读量波动大,前期可能颗粒无收,把它当作能力积累而非稳定收入。',
  },
  {
    id: 'podcast',
    名称: '播客 / 音频内容',
    类别: '内容创作',
    兴趣标签: ['音乐', '写作'],
    特长标签: ['文字表达', '沟通销售'],
    起步资金档: 'low',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '音频赛道竞争小于短视频,{命中}能帮你打磨选题与表达,适合有耐心做长线内容的人。',
    起步第一步: '先录一期 15-20 分钟的试播,定好一个固定主题方向,上传到播客平台观察收听反馈。',
    风险提示: '播客变现周期长,前期主要是投入,需做好数月不见收益的心理准备。',
  },

  // ───────── 技能变现 ─────────
  {
    id: 'design-freelance',
    名称: '设计接单(海报·LOGO·PPT美化)',
    类别: '技能变现',
    兴趣标签: ['设计'],
    特长标签: ['视觉设计'],
    起步资金档: 'zero',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '用你已经会的技能直接换钱,变现路径最短、风险最低,{命中}就是你的核心交付能力。',
    起步第一步: '把过往作品整理成一份 5-10 件的简单作品集,先在朋友圈/接单社群发一单试水。',
    风险提示: '接单前明确交付标准、修改次数与收款节奏,避免被拖欠或反复返工。',
  },
  {
    id: 'dev-freelance',
    名称: '技术开发接单(小程序·网站·脚本工具)',
    类别: '技能变现',
    兴趣标签: ['编程'],
    特长标签: ['技术开发'],
    起步资金档: 'zero',
    时间投入档: 'heavy',
    难度: '高',
    理由模板: '技术能力单价高、可远程交付,{命中}是稀缺硬技能,适合做成可规模化的接单方向。',
    起步第一步: '把一个完整的小项目(如一个小工具或落地页)放到作品集里,先在接单平台挂出服务。',
    风险提示: '项目周期与需求变更大,务必先收定金、分阶段交付,避免烂尾收不到尾款。',
  },
  {
    id: 'translate-freelance',
    名称: '翻译接单(中英/多语种)',
    类别: '技能变现',
    兴趣标签: ['写作'],
    特长标签: ['外语'],
    起步资金档: 'zero',
    时间投入档: 'light',
    难度: '中',
    理由模板: '外语是可直接计件的技能,{命中}让你接稿更顺,适合碎片时间按字数产出。',
    起步第一步: '准备一段双语对照的试译样稿,在翻译接单群或平台注册,先接一单小稿验证流程。',
    风险提示: '单价差异大、交付时间紧,注意评估字数与工时,别低价接急单导致熬夜。',
  },
  {
    id: 'tutor',
    名称: '家教 / 学科陪练',
    类别: '技能变现',
    兴趣标签: ['教学'],
    特长标签: ['沟通销售'],
    起步资金档: 'zero',
    时间投入档: 'light',
    难度: '中低',
    理由模板: '把你会的知识讲给别人听就能换钱,{命中}让你更会带学员,启动成本几乎为零。',
    起步第一步: '确定你能教的科目与年级,先在小区/家长群发一条自我介绍,接一节试听课。',
    风险提示: '生源不稳定、依赖口碑,注意先约定课时费与请假规则,避免临时被取消。',
  },
  {
    id: 'data-freelance',
    名称: '数据分析 / Excel·报表代做',
    类别: '技能变现',
    兴趣标签: ['编程'],
    特长标签: ['数据分析'],
    起步资金档: 'zero',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '数据处理是职场刚需技能,{命中}能帮你快速交付报表与可视化,适合按单计费。',
    起步第一步: '把一个完整的分析案例(含图表与结论)做成样例,在接单平台挂出数据分析服务。',
    风险提示: '需求描述常模糊,先确认数据量与交付物,避免范围蔓延导致工时失控。',
  },

  // ───────── 电商小生意 ─────────
  {
    id: 'xianyu',
    名称: '闲鱼二手 / 无货源转卖',
    类别: '电商小生意',
    兴趣标签: [],
    特长标签: ['沟通销售'],
    起步资金档: 'low',
    时间投入档: 'light',
    难度: '低',
    理由模板: '门槛最低的电商练手,先清闲置再学选品,{命中}帮你更快成交,适合零基础跑通交易闭环。',
    起步第一步: '从家里闲置物品开始,挂 5 件商品,熟悉文案、拍照、发货与售后全流程。',
    风险提示: '利润薄、退款纠纷多,不要囤货,先赚经验再谈规模,警惕"代运营"收费骗局。',
  },
  {
    id: 'community-groupbuy',
    名称: '社区团购 / 代购',
    类别: '电商小生意',
    兴趣标签: ['烹饪'],
    特长标签: ['沟通销售', '组织策划'],
    起步资金档: 'low',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '依托你身边的社区关系网,轻资产起步,{命中}能帮你组货与维系邻里客户。',
    起步第一步: '在自家小区群发起一次小团购(如生鲜或日用品),先跑通收款、分拣、自提流程。',
    风险提示: '生鲜易损耗、售后责任在你,先小批量试错,避免一次性大量垫资进货。',
  },
  {
    id: 'online-shop',
    名称: '淘宝 / 拼多多小店',
    类别: '电商小生意',
    兴趣标签: ['设计'],
    特长标签: ['视觉设计', '数据分析'],
    起步资金档: 'mid',
    时间投入档: 'heavy',
    难度: '高',
    理由模板: '可规模化的电商方向,{命中}能在选品视觉与数据复盘上给你优势,适合资金时间都较充裕时切入。',
    起步第一步: '先做市场调研选一个细分品类,开店铺好详情页,小批量上架测款,看真实点击与转化。',
    风险提示: '需垫付进货与推广费,库存与退换货风险大,先小步测款,切忌盲目压货。',
  },
  {
    id: 'errand',
    名称: '本地跑腿 / 代办',
    类别: '电商小生意',
    兴趣标签: [],
    特长标签: ['沟通销售', '动手能力'],
    起步资金档: 'zero',
    时间投入档: 'light',
    难度: '低',
    理由模板: '纯靠时间与体力变现、零成本,{命中}帮你接单与处理杂事,适合想立刻见到现金流的你。',
    起步第一步: '在本地生活平台或小区群发布你能提供的跑腿服务,先接第一单熟悉流程与定价。',
    风险提示: '收入随单量波动、体力消耗大,注意人身与物品安全,贵重代办务必留痕确认。',
  },

  // ───────── 知识付费 ─────────
  {
    id: 'paid-column',
    名称: '付费专栏 / 图文小课',
    类别: '知识付费',
    兴趣标签: ['写作', '教学'],
    特长标签: ['文字表达'],
    起步资金档: 'zero',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '把你擅长的一个领域系统化成内容产品,{命中}是内容质量的底气,一次产出可长期售卖。',
    起步第一步: '选一个你最熟的细分主题,先写一份大纲与第一篇试读,在图文平台开专栏测试订阅意愿。',
    风险提示: '冷启动期订阅量低,需要持续更新与运营,别预期短期回本,把它当长线资产。',
  },
  {
    id: 'course-assistant',
    名称: '训练营助教 / 社群运营',
    类别: '知识付费',
    兴趣标签: ['教学'],
    特长标签: ['组织策划', '沟通销售'],
    起步资金档: 'zero',
    时间投入档: 'light',
    难度: '中',
    理由模板: '借力现成的课程体系做助教,边赚钱边学运营,{命中}正好是带班与社群维系的核心能力。',
    起步第一步: '找一门你熟悉的领域的线上训练营,应聘助教,先带一个小班跑通答疑与督学流程。',
    风险提示: '收入与带班量挂钩、时段较碎,注意别影响主业,确认结算方式避免劳酬不符。',
  },

  // ───────── 手艺 / 本地服务 ─────────
  {
    id: 'baking',
    名称: '私房烘焙 / 手作甜品售卖',
    类别: '手艺本地服务',
    兴趣标签: ['烹饪', '手工'],
    特长标签: ['动手能力'],
    起步资金档: 'low',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '把厨房手艺变成产品,{命中}让出品更稳定,先在朋友圈预售、按单制作,几乎不压货。',
    起步第一步: '先研发 2-3 款拿手甜品,拍好图,在朋友圈发一次预售,按订单量采购原料。',
    风险提示: '食品安全责任重大、保质期短,务必合规标注与包装,先小批量、不囤原料。',
  },
  {
    id: 'handcraft',
    名称: '手作 / 手工艺品(闲鱼 + 市集)',
    类别: '手艺本地服务',
    兴趣标签: ['手工'],
    特长标签: ['动手能力', '视觉设计'],
    起步资金档: 'low',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '手作有独特溢价空间,{命中}让作品既好看又好卖,适合线上挂售结合线下市集。',
    起步第一步: '先做一批 5-10 件成品,拍照挂闲鱼并报名一次本地市集,测真实的市场偏好。',
    风险提示: '手工产能有限、审美波动大,先测款再扩产,别一次性投入大量材料费。',
  },
  {
    id: 'pet-care',
    名称: '宠物寄养 / 上门喂养',
    类别: '手艺本地服务',
    兴趣标签: ['运动健身'],
    特长标签: ['动手能力'],
    起步资金档: 'low',
    时间投入档: 'light',
    难度: '低',
    理由模板: '节假日需求旺盛、轻资产,{命中}让你照顾宠物更细心,适合爱动且有责任心的你。',
    起步第一步: '在本地宠物群或生活平台发布寄养/上门喂养服务,先接一单并签好简易责任约定。',
    风险提示: '宠物安全与意外责任风险高,务必签协议、留视频记录,不接健康状况不明的宠物。',
  },
  {
    id: 'organize',
    名称: '上门收纳整理',
    类别: '手艺本地服务',
    兴趣标签: [],
    特长标签: ['组织策划', '动手能力'],
    起步资金档: 'low',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '收纳是近年兴起的高客单服务,{命中}是规划与动手的核心,工具简单、靠手艺吃饭。',
    起步第一步: '先帮亲友免费整理一次并拍对比图作案例,在本地生活平台挂出上门收纳服务。',
    风险提示: '入户服务有人身与财物信任风险,先签确认单、贵重物品当面清点,避免纠纷。',
  },
  {
    id: 'photo-service',
    名称: '约拍 / 活动摄影',
    类别: '手艺本地服务',
    兴趣标签: ['摄影'],
    特长标签: ['视觉设计'],
    起步资金档: 'low',
    时间投入档: 'medium',
    难度: '中',
    理由模板: '把摄影爱好变成付费服务,{命中}让成片更有质感,从约拍起步可延伸到活动跟拍。',
    起步第一步: '先拍一组人像样片作作品集,在社交平台挂出约拍服务,定一个起步价接第一单。',
    风险提示: '设备投入与档期不稳定,先用手头器材起步,约定底片与精修交付数量避免争议。',
  },
]

// ---------------------------------------------------------------------------
// 匹配打分
// ---------------------------------------------------------------------------

const INTEREST_WEIGHT = 2 // 兴趣命中单项权重
const SKILL_WEIGHT = 4 // 特长命中单项权重(更高)

/** 时间档打分:weeklyHours 少则 light 加分、heavy 减分。 */
function timeScore(weeklyHours: number, tier: TimeTier): number {
  if (weeklyHours < 5) {
    return tier === 'light' ? 3 : tier === 'medium' ? 1 : -3
  }
  if (weeklyHours < 15) {
    return tier === 'light' ? 1 : tier === 'medium' ? 2 : -1
  }
  return tier === 'light' ? 0 : tier === 'medium' ? 1 : 2
}

/** 资金档打分:startupCash 少则 zero/low 加分、mid 减分。 */
function cashScore(startupCash: number, tier: CashTier): number {
  if (startupCash < 500) {
    return tier === 'zero' ? 3 : tier === 'low' ? 1 : -3
  }
  if (startupCash < 3000) {
    return tier === 'zero' ? 1 : tier === 'low' ? 2 : -1
  }
  return tier === 'zero' ? 0 : tier === 'low' ? 1 : 2
}

/** 财务健康档调节:起步期优先低风险轻启动;成长期以上可推可规模化方向。 */
function healthAdjust(
  healthScore: number,
  item: SideHustleItem,
): number {
  if (healthScore < 40) {
    // 起步期:稳健优先,轻启动方向加分、重投入/中等资金方向减分
    let s = 0
    if (item.起步资金档 === 'zero') s += 2
    else if (item.起步资金档 === 'low') s += 1
    else s -= 2 // mid
    if (item.时间投入档 === 'light') s += 2
    else if (item.时间投入档 === 'heavy') s -= 2
    return s
  }
  if (healthScore >= 65) {
    // 成长期/自由进阶期:可推可规模化方向(重投入、中等资金)略加分
    let s = 0
    if (item.时间投入档 === 'heavy') s += 1
    if (item.起步资金档 === 'mid') s += 1
    return s
  }
  // 稳健期:中性
  return 0
}

/** 风险型微调:保守型偏稳健副业,进取/激进可接受更高不确定性。 */
function riskAdjust(riskType: RiskType, item: SideHustleItem): number {
  if (riskType === '保守') {
    let s = 0
    if (item.起步资金档 === 'zero' || item.起步资金档 === 'low') s += 1
    else s -= 1 // mid
    if (item.时间投入档 === 'light') s += 1
    else if (item.时间投入档 === 'heavy') s -= 1
    return s
  }
  if (riskType === '进取' || riskType === '激进') {
    let s = 0
    if (item.时间投入档 === 'heavy') s += 1
    if (item.起步资金档 === 'mid') s += 1
    return s
  }
  return 0
}

/** 计算"为什么适合你"文案:填入实际命中的兴趣/特长 + 资源语境。 */
function buildReason(
  item: SideHustleItem,
  hitInterests: string[],
  hitSkills: string[],
  profile: UserProfile,
): string {
  const hits: string[] = [
    ...hitInterests.map((t) => `兴趣「${t}」`),
    ...hitSkills.map((t) => `特长「${t}」`),
  ]
  const hitText = hits.length
    ? `你的${hits.join('、')}`
    : '你现有的资源与意愿'
  let reason = item.理由模板.replace('{命中}', hitText)

  // 追加资源/风险语境,让解释更个性化
  const ctx: string[] = []
  if (item.起步资金档 === 'zero') ctx.push('几乎不需要启动资金')
  else if (item.起步资金档 === 'low') ctx.push('启动资金压力很小')
  if (item.时间投入档 === 'light') ctx.push('碎片时间即可推进')
  if (ctx.length) reason += ` 加上${ctx.join('、')},`
  if (profile.weeklyHours < 5) reason += '正合你时间有限的情况。'
  else if (profile.startupCash < 500) reason += '正合你启动闲钱不多的情况。'
  else reason += '与你当前的节奏很搭。'
  return reason
}

/** 把知识库条目渲染为对外建议结构。 */
function toSuggestion(
  item: SideHustleItem,
  hitInterests: string[],
  hitSkills: string[],
  profile: UserProfile,
): SideHustleSuggestion {
  return {
    方向: `${item.类别} · ${item.名称}`,
    为什么适合你: buildReason(item, hitInterests, hitSkills, profile),
    起步第一步: item.起步第一步,
    大致投入: {
      时间: TIME_LABEL[item.时间投入档],
      资金: CASH_LABEL[item.起步资金档],
      难度: item.难度,
    },
    风险提示: item.风险提示,
  }
}

/**
 * 匹配适合用户的副业/小生意方向(产品灵魂)。
 *
 * 打分维度:兴趣命中(+2/项)、特长命中(+4/项)、时间档匹配、资金档匹配、
 * 财务健康档调节、风险型微调;按总分降序取 Top 3。
 * 兴趣/特长与全库无任何交集时,回退 2-3 条通用低门槛建议。
 */
export function matchSideHustles(profile: UserProfile): SideHustleSuggestion[] {
  const metrics = profile._computed ?? computeMetrics(profile)
  const { healthScore, riskType } = metrics
  const interests = profile.interests ?? []
  const skills = profile.skills ?? []

  // 逐条打分
  const scored = KNOWLEDGE_BASE.map((item) => {
    const hitInterests = item.兴趣标签.filter((t) => interests.includes(t))
    const hitSkills = item.特长标签.filter((t) => skills.includes(t))
    const interestScore = hitInterests.length * INTEREST_WEIGHT
    const skillScore = hitSkills.length * SKILL_WEIGHT
    const total =
      interestScore +
      skillScore +
      timeScore(profile.weeklyHours, item.时间投入档) +
      cashScore(profile.startupCash, item.起步资金档) +
      healthAdjust(healthScore, item) +
      riskAdjust(riskType, item)
    return { item, hitInterests, hitSkills, total }
  })

  // 兴趣/特长全无命中 → 回退通用低门槛建议
  const anyHit = scored.some((s) => s.hitInterests.length + s.hitSkills.length > 0)
  if (!anyHit) {
    const fallbackIds = ['xianyu', 'writing-submit', 'errand']
    return fallbackIds
      .map((id) => KNOWLEDGE_BASE.find((it) => it.id === id))
      .filter((it): it is SideHustleItem => Boolean(it))
      .slice(0, 3)
      .map((it) => toSuggestion(it, [], [], profile))
  }

  // 总分降序,同分稳定(保留库顺序),取 Top 3
  return scored
    .slice()
    .sort((a, b) => b.total - a.total)
    .slice(0, 3)
    .map((s) => toSuggestion(s.item, s.hitInterests, s.hitSkills, profile))
}

// ---------------------------------------------------------------------------
// __selfTest —— 运行期断言(用 console.assert),供临时脚本调用
// ---------------------------------------------------------------------------

export function __selfTest(): { passed: boolean; failures: string[] } {
  const failures: string[] = []
  const assert = (cond: boolean, msg: string) => {
    if (!cond) failures.push(msg)
    console.assert(cond, msg)
  }

  // 违禁承诺词(SPEC 第0节:严禁承诺收入)
  const banned = ['保证', '稳赚', '月入过万', '必定', '一定能赚', '保本收益', '包赚']

  // 用函数声明 + 显式 return(而非箭头 `=> ({...})`),规避 tsc 在特定后续上下文
  // 中把 `=> ({` 误判为 `=> {` 块体的解析歧义。
  function baseProfile(overrides: Partial<UserProfile>): UserProfile {
    return {
      savings: 50000,
      monthlyIncome: 15000,
      monthlyExpense: 9000,
      totalDebt: 20000,
      monthlyDebtPayment: 1500,
      age: 30,
      riskTolerance: 3,
      investHorizon: 3,
      investExperience: 2,
      interests: [],
      skills: [],
      weeklyHours: 7,
      startupCash: 500,
      ...overrides,
    }
  }

  // 用例1:写作 + 文字表达、时间少、零启动资金 → Top 出现内容创作/写作类
  {
    const p = baseProfile({
      interests: ['写作'],
      skills: ['文字表达'],
      weeklyHours: 3,
      startupCash: 0,
    })
    const sug = matchSideHustles(p)
    assert(sug.length >= 1 && sug.length <= 3, `用例1:建议数应在1-3,实际 ${sug.length}`)
    const topHitWriting = sug.some((s) => s.方向.includes('内容创作') && s.方向.includes('写作'))
    assert(topHitWriting, `用例1:Top建议应含内容创作·写作类,实际 ${sug.map((s) => s.方向).join(' | ')}`)
  }

  // 用例2:技术开发特长 → Top 出现技能变现类
  {
    const p = baseProfile({
      interests: ['编程'],
      skills: ['技术开发'],
      weeklyHours: 20,
      startupCash: 2000,
    })
    const sug = matchSideHustles(p)
    assert(sug.length >= 1 && sug.length <= 3, `用例2:建议数应在1-3,实际 ${sug.length}`)
    const topHitSkill = sug.some((s) => s.方向.includes('技能变现'))
    assert(topHitSkill, `用例2:Top建议应含技能变现类,实际 ${sug.map((s) => s.方向).join(' | ')}`)
  }

  // 用例3:返回数量恒为 1-3,且无空结果(多组随机画像)
  {
    const cases: Partial<UserProfile>[] = [
      { interests: ['摄影'], skills: ['视觉设计'], weeklyHours: 5, startupCash: 1000 },
      { interests: ['烹饪', '手工'], skills: ['动手能力'], weeklyHours: 10, startupCash: 800 },
      { interests: [], skills: [], weeklyHours: 3, startupCash: 0 }, // 触发回退
      { interests: ['运动健身'], skills: ['沟通销售'], weeklyHours: 25, startupCash: 5000 },
    ]
    cases.forEach((c, i) => {
      const sug = matchSideHustles(baseProfile(c))
      assert(sug.length >= 1 && sug.length <= 3, `用例3-${i}:建议数应在1-3,实际 ${sug.length}`)
      assert(sug.every((s) => s.方向 && s.为什么适合你 && s.起步第一步 && s.风险提示), `用例3-${i}:不应有空字段`)
    })
  }

  // 用例4:全部建议文案不含承诺性违禁词(覆盖多画像)
  {
    const cases: Partial<UserProfile>[] = [
      { interests: ['写作', '设计', '编程', '手工', '烹饪', '教学', '音乐', '摄影', '拍摄剪辑', '运动健身'], skills: ['文字表达', '视觉设计', '技术开发', '沟通销售', '外语', '数据分析', '动手能力', '组织策划'], weeklyHours: 25, startupCash: 5000 },
      { interests: ['写作'], skills: ['文字表达'], weeklyHours: 3, startupCash: 0 },
      { interests: [], skills: [], weeklyHours: 3, startupCash: 0 },
    ]
    cases.forEach((c, i) => {
      const sug = matchSideHustles(baseProfile(c))
      sug.forEach((s) => {
        const text = `${s.方向}${s.为什么适合你}${s.起步第一步}${s.风险提示}${s.大致投入.时间}${s.大致投入.资金}${s.大致投入.难度}`
        banned.forEach((b) => {
          assert(!text.includes(b), `用例4-${i}:建议文案出现违禁承诺词「${b}」:${s.方向}`)
        })
      })
    })
  }

  return { passed: failures.length === 0, failures }
}
