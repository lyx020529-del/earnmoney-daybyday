// 引导式对话问题序列 —— 依据 ENGINE_SPEC 第1节(数据模型)与第6节(对话体验)
// 一个有序数组,逐题推进;阶段A摸钱(金额输入),阶段B摸风险(情景选择题),阶段C摸能力资源(多选+金额)。
// 铁律:温暖引导、无章节感、全程鼓励;金额带友好占位示例,风险用情景题而非术语。

/** 对话阶段:A=摸钱,B=摸风险,C=摸能力资源 */
export type Stage = 'A' | 'B' | 'C'

/** 问题写入的 UserProfile 数值字段(阶段A/B/C 中的数值型字段) */
export type NumberField =
  | 'savings'
  | 'monthlyIncome'
  | 'monthlyExpense'
  | 'totalDebt'
  | 'monthlyDebtPayment'
  | 'age'
  | 'riskTolerance'
  | 'investHorizon'
  | 'investExperience'
  | 'weeklyHours'
  | 'startupCash'

/** 问题写入的 UserProfile 多选标签字段(阶段C 的兴趣/特长) */
export type MultiField = 'interests' | 'skills'

/** 选择题选项:label 为展示文案,value 为映射分数(写入 profile) */
export interface ChoiceOption {
  label: string
  value: number
}

/** 多选题选项:label 为展示文案,tag 为存入 profile 的稳定标签,group 为分组(元数据,不参与存储) */
export interface MultiOption {
  label: string
  tag: string
  /** 标签所属分组名(仅用于 UI 分组展示,profile 中仍只存 tag 数组) */
  group: string
}

/** 单个对话问题 */
export interface Question {
  id: string
  stage: Stage
  /** 对应 UserProfile 字段 */
  field: NumberField | MultiField
  /** 输入类型:number=金额输入,single=单选情景题,multi=多选标签 */
  type: 'number' | 'single' | 'multi'
  /** 机器人提问文案(引导式、温暖) */
  prompt: string
  /** 金额输入的友好占位示例 */
  placeholder?: string
  /** 选择题选项(单选) */
  options?: ChoiceOption[]
  /** 多选题选项(多选) */
  multiOptions?: MultiOption[]
  /** 进入该题前插入的过渡鼓励语(每阶段首题携带) */
  transition?: string
}

/**
 * 对话问题序列(有序)。
 * 阶段A:积蓄→月收入→月支出→负债总额→每月还债额(金额输入)。
 * 阶段B:年龄段→风险承受(浮亏情景)→投资期限→投资经验(情景单选)。
 * 阶段C:兴趣(多选)→特长(多选)→每周可投入副业时间(单选映射小时)→启动闲钱(金额输入)。
 */
export const QUESTIONS: Question[] = [
  // ───────── 阶段A 摸钱 ─────────
  {
    id: 'a-savings',
    stage: 'A',
    field: 'savings',
    type: 'number',
    prompt: '你目前大概有多少积蓄(存款)?粗略一个数就好,不用精确。',
    placeholder: '比如 50000',
    transition:
      '你好,我是你的财富罗盘 ✨ 接下来陪你聊几个问题,先把你的财务底盘摸清楚。放心,所有数据只留在你本地浏览器,我们一步步来。',
  },
  {
    id: 'a-income',
    stage: 'A',
    field: 'monthlyIncome',
    type: 'number',
    prompt: '很好,有积蓄就是好的开始。那你每月固定收入(税后)大概是多少?',
    placeholder: '比如 8000',
  },
  {
    id: 'a-expense',
    stage: 'A',
    field: 'monthlyExpense',
    type: 'number',
    prompt: '了解了。那你每月大概花出去多少?(含房租/房贷/日常开销)',
    placeholder: '比如 6000',
  },
  {
    id: 'a-debt-total',
    stage: 'A',
    field: 'totalDebt',
    type: 'number',
    prompt:
      '再问一下负债:你目前所有贷款加起来(房贷/车贷/消费贷/信用卡欠款等)大概还欠多少总额?没有就填 0。',
    placeholder: '比如 200000',
  },
  {
    id: 'a-debt-monthly',
    stage: 'A',
    field: 'monthlyDebtPayment',
    type: 'number',
    prompt: '最后一条现金流:这些贷款每月合计要还多少?没有就填 0。',
    placeholder: '比如 5000',
  },

  // ───────── 阶段B 摸风险 ─────────
  {
    id: 'b-age',
    stage: 'B',
    field: 'age',
    type: 'single',
    prompt: '先问一下你的年龄段,这会影响我给你建议的节奏。',
    transition:
      '太棒了,已经摸清你的现金流啦,做得很好!接下来几个轻松的小问题,帮我了解你能承受多大波动,这样给你的方向才合身。',
    // 年龄段映射为代表年龄(写入 age:number),供引擎年龄微调使用
    options: [
      { label: '18-25 岁', value: 22 },
      { label: '26-35 岁', value: 30 },
      { label: '36-45 岁', value: 40 },
      { label: '46-55 岁', value: 50 },
      { label: '56 岁及以上', value: 62 },
    ],
  },
  {
    id: 'b-risk-tolerance',
    stage: 'B',
    field: 'riskTolerance',
    type: 'single',
    prompt: '如果你投入的钱短期浮亏 20%,你的第一反应会更接近哪个?',
    options: [
      { label: '趁机加仓,跌了就是机会', value: 5 },
      { label: '拿住不动,等它涨回来', value: 4 },
      { label: '有点不安,但再观察一阵', value: 3 },
      { label: '很焦虑,想先减仓一部分', value: 2 },
      { label: '立刻清仓,不能再亏了', value: 1 },
    ],
  },
  {
    id: 'b-horizon',
    stage: 'B',
    field: 'investHorizon',
    type: 'single',
    prompt: '你打算让这笔钱投入多久不动?',
    options: [
      { label: '不到 1 年,随时可能要用', value: 1 },
      { label: '1-3 年', value: 2 },
      { label: '3-5 年', value: 3 },
      { label: '5-10 年', value: 4 },
      { label: '10 年以上,长期不用', value: 5 },
    ],
  },
  {
    id: 'b-experience',
    stage: 'B',
    field: 'investExperience',
    type: 'single',
    prompt: '你接触过哪些投资?选最接近的一个就好。',
    // investExperience 取值 1-3(无/少/有),引擎内部再归一到 1-5 尺度
    options: [
      { label: '基本没碰过,只存银行', value: 1 },
      { label: '买过货基/理财/少量基金', value: 2 },
      { label: '有基金/股票等较长期经验', value: 3 },
    ],
  },

  // ───────── 阶段C 摸能力资源(产品灵魂:你的能力就是你最大的财富) ─────────
  {
    id: 'c-interests',
    stage: 'C',
    field: 'interests',
    type: 'multi',
    prompt: '平时有什么让你愿意花时间投入的兴趣?可以多选,选几个都行。',
    transition:
      '太好了,风险画像也清晰了!最后聊聊你自己,这部分最重要——你的能力就是你最大的财富。先从兴趣说起。',
    multiOptions: [
      // 内容与表达
      { label: '写作', tag: '写作', group: '内容与表达' },
      { label: '拍摄剪辑', tag: '拍摄剪辑', group: '内容与表达' },
      { label: '设计', tag: '设计', group: '内容与表达' },
      { label: '摄影', tag: '摄影', group: '内容与表达' },
      { label: '绘画插画', tag: '绘画插画', group: '内容与表达' },
      { label: '声音配音', tag: '声音配音', group: '内容与表达' },
      { label: '播客', tag: '播客', group: '内容与表达' },
      { label: '直播', tag: '直播', group: '内容与表达' },
      { label: '书法', tag: '书法', group: '内容与表达' },
      { label: '音乐', tag: '音乐', group: '内容与表达' },
      { label: '舞蹈', tag: '舞蹈', group: '内容与表达' },
      // 生活与手作
      { label: '手工', tag: '手工', group: '生活与手作' },
      { label: '烹饪', tag: '烹饪', group: '生活与手作' },
      { label: '烘焙', tag: '烘焙', group: '生活与手作' },
      { label: '园艺多肉', tag: '园艺多肉', group: '生活与手作' },
      { label: '编织', tag: '编织', group: '生活与手作' },
      { label: '香薰手作', tag: '香薰手作', group: '生活与手作' },
      { label: '二次元手作', tag: '二次元手作', group: '生活与手作' },
      { label: '模型', tag: '模型', group: '生活与手作' },
      { label: '茶艺', tag: '茶艺', group: '生活与手作' },
      { label: '咖啡', tag: '咖啡', group: '生活与手作' },
      { label: '调酒', tag: '调酒', group: '生活与手作' },
      // 运动与户外
      { label: '运动健身', tag: '运动健身', group: '运动与户外' },
      { label: '跑步', tag: '跑步', group: '运动与户外' },
      { label: '瑜伽', tag: '瑜伽', group: '运动与户外' },
      { label: '骑行', tag: '骑行', group: '运动与户外' },
      { label: '露营', tag: '露营', group: '运动与户外' },
      { label: '钓鱼', tag: '钓鱼', group: '运动与户外' },
      { label: '球类', tag: '球类', group: '运动与户外' },
      { label: '登山', tag: '登山', group: '运动与户外' },
      { label: '游泳', tag: '游泳', group: '运动与户外' },
      { label: '滑雪', tag: '滑雪', group: '运动与户外' },
      // 数码与游戏
      { label: '编程', tag: '编程', group: '数码与游戏' },
      { label: '数码测评', tag: '数码测评', group: '数码与游戏' },
      { label: '游戏', tag: '游戏', group: '数码与游戏' },
      { label: '电竞', tag: '电竞', group: '数码与游戏' },
      { label: '智能家居', tag: '智能家居', group: '数码与游戏' },
      { label: 'AI工具', tag: 'AI工具', group: '数码与游戏' },
      { label: '桌游', tag: '桌游', group: '数码与游戏' },
      // 时尚与美
      { label: '美妆穿搭', tag: '美妆穿搭', group: '时尚与美' },
      { label: '护肤', tag: '护肤', group: '时尚与美' },
      { label: '穿搭', tag: '穿搭', group: '时尚与美' },
      { label: '美甲', tag: '美甲', group: '时尚与美' },
      { label: '发型', tag: '发型', group: '时尚与美' },
      { label: '配饰', tag: '配饰', group: '时尚与美' },
      { label: '香水', tag: '香水', group: '时尚与美' },
      // 家庭与人
      { label: '宠物', tag: '宠物', group: '家庭与人' },
      { label: '母婴育儿', tag: '母婴育儿', group: '家庭与人' },
      { label: '心理情感', tag: '心理情感', group: '家庭与人' },
      { label: '家居收纳', tag: '家居收纳', group: '家庭与人' },
      { label: '家居布置', tag: '家居布置', group: '家庭与人' },
      { label: '婚恋社交', tag: '婚恋社交', group: '家庭与人' },
      // 知识与学习
      { label: '语言学习', tag: '语言学习', group: '知识与学习' },
      { label: '理财知识', tag: '理财知识', group: '知识与学习' },
      { label: '历史人文', tag: '历史人文', group: '知识与学习' },
      { label: '科普', tag: '科普', group: '知识与学习' },
      { label: '读书', tag: '读书', group: '知识与学习' },
      { label: '教学', tag: '教学', group: '知识与学习' },
      { label: '哲学思辨', tag: '哲学思辨', group: '知识与学习' },
      { label: '法律常识', tag: '法律常识', group: '知识与学习' },
      { label: '时事评论', tag: '时事评论', group: '知识与学习' },
      // 出行与车
      { label: '旅行', tag: '旅行', group: '出行与车' },
      { label: '自驾', tag: '自驾', group: '出行与车' },
      { label: '汽车机车', tag: '汽车机车', group: '出行与车' },
    ],
  },
  {
    id: 'c-skills',
    stage: 'C',
    field: 'skills',
    type: 'multi',
    prompt: '那特长呢?别人常夸你或你自己比较拿手的方面,多选。',
    multiOptions: [
      // 内容创作技能
      { label: '文字表达', tag: '文字表达', group: '内容创作技能' },
      { label: '短视频拍摄', tag: '短视频拍摄', group: '内容创作技能' },
      { label: '剪辑制作', tag: '剪辑制作', group: '内容创作技能' },
      { label: 'PS修图', tag: 'PS修图', group: '内容创作技能' },
      { label: '视觉设计', tag: '视觉设计', group: '内容创作技能' },
      { label: '文案策划', tag: '文案策划', group: '内容创作技能' },
      { label: '直播带货脚本', tag: '直播带货脚本', group: '内容创作技能' },
      { label: '音频剪辑', tag: '音频剪辑', group: '内容创作技能' },
      { label: '配乐', tag: '配乐', group: '内容创作技能' },
      { label: '排版设计', tag: '排版设计', group: '内容创作技能' },
      { label: '视频特效', tag: '视频特效', group: '内容创作技能' },
      { label: '直播运营', tag: '直播运营', group: '内容创作技能' },
      { label: '内容策划', tag: '内容策划', group: '内容创作技能' },
      // 技术技能
      { label: '技术开发', tag: '技术开发', group: '技术技能' },
      { label: '数据分析', tag: '数据分析', group: '技术技能' },
      { label: '网站搭建', tag: '网站搭建', group: '技术技能' },
      { label: '小程序开发', tag: '小程序开发', group: '技术技能' },
      { label: 'Excel精通', tag: 'Excel精通', group: '技术技能' },
      { label: 'AI应用', tag: 'AI应用', group: '技术技能' },
      { label: '自动化脚本', tag: '自动化脚本', group: '技术技能' },
      { label: '数据可视化', tag: '数据可视化', group: '技术技能' },
      { label: '爬虫开发', tag: '爬虫开发', group: '技术技能' },
      { label: '数据库管理', tag: '数据库管理', group: '技术技能' },
      { label: '机器学习', tag: '机器学习', group: '技术技能' },
      { label: '测试调试', tag: '测试调试', group: '技术技能' },
      { label: '系统运维', tag: '系统运维', group: '技术技能' },
      // 商业与运营
      { label: '沟通销售', tag: '沟通销售', group: '商业与运营' },
      { label: '谈判带货', tag: '谈判带货', group: '商业与运营' },
      { label: '运营增长', tag: '运营增长', group: '商业与运营' },
      { label: '组织策划', tag: '组织策划', group: '商业与运营' },
      { label: '选品', tag: '选品', group: '商业与运营' },
      { label: '社群运营', tag: '社群运营', group: '商业与运营' },
      { label: '客服售后', tag: '客服售后', group: '商业与运营' },
      { label: '项目管理', tag: '项目管理', group: '商业与运营' },
      { label: '财务记账', tag: '财务记账', group: '商业与运营' },
      { label: '商务BD', tag: '商务BD', group: '商业与运营' },
      { label: '投放优化', tag: '投放优化', group: '商业与运营' },
      { label: '数据复盘', tag: '数据复盘', group: '商业与运营' },
      { label: '用户增长', tag: '用户增长', group: '商业与运营' },
      { label: '跨境运营', tag: '跨境运营', group: '商业与运营' },
      { label: '私域运营', tag: '私域运营', group: '商业与运营' },
      // 教育与表达
      { label: '教研课程设计', tag: '教研课程设计', group: '教育与表达' },
      { label: '口才主持', tag: '口才主持', group: '教育与表达' },
      { label: '外语', tag: '外语', group: '教育与表达' },
      { label: '翻译', tag: '翻译', group: '教育与表达' },
      { label: '演讲', tag: '演讲', group: '教育与表达' },
      { label: '培训辅导', tag: '培训辅导', group: '教育与表达' },
      { label: '课程录制', tag: '课程录制', group: '教育与表达' },
      { label: '少儿启蒙', tag: '少儿启蒙', group: '教育与表达' },
      { label: '学科辅导', tag: '学科辅导', group: '教育与表达' },
      { label: '留学规划', tag: '留学规划', group: '教育与表达' },
      { label: '考研辅导', tag: '考研辅导', group: '教育与表达' },
      // 手艺与服务
      { label: '动手能力', tag: '动手能力', group: '手艺与服务' },
      { label: '整理收纳', tag: '整理收纳', group: '手艺与服务' },
      { label: '烘焙手艺', tag: '烘焙手艺', group: '手艺与服务' },
      { label: '美甲美睫', tag: '美甲美睫', group: '手艺与服务' },
      { label: '摄影约拍', tag: '摄影约拍', group: '手艺与服务' },
      { label: '维修', tag: '维修', group: '手艺与服务' },
      { label: '家政保洁', tag: '家政保洁', group: '手艺与服务' },
      { label: '宠物照护', tag: '宠物照护', group: '手艺与服务' },
      { label: '缝纫改衣', tag: '缝纫改衣', group: '手艺与服务' },
      { label: '花艺', tag: '花艺', group: '手艺与服务' },
      { label: '手工定制', tag: '手工定制', group: '手艺与服务' },
      { label: '美容护肤', tag: '美容护肤', group: '手艺与服务' },
      { label: '上门代厨', tag: '上门代厨', group: '手艺与服务' },
    ],
  },
  {
    id: 'c-weekly-hours',
    stage: 'C',
    field: 'weeklyHours',
    type: 'single',
    prompt: '每周大概能抽出多少时间做副业或小尝试?选最接近的就好。',
    // 选项映射为代表小时数写入 weeklyHours,供赚钱小妙招匹配使用
    options: [
      { label: '不到 5 小时,见缝插针', value: 3 },
      { label: '5-10 小时', value: 7 },
      { label: '10-20 小时', value: 15 },
      { label: '20 小时以上,时间充裕', value: 25 },
    ],
  },
  {
    id: 'c-startup-cash',
    stage: 'C',
    field: 'startupCash',
    type: 'number',
    prompt: '最后,大概有多少"闲钱"可以用来启动副业或小尝试?没有就填 0。',
    placeholder: '比如 2000',
  },
]

/** 总题数(驱动进度条) */
export const TOTAL_QUESTIONS = QUESTIONS.length

/**
 * 将某题的回答值格式化为用户气泡展示文案。
 * - 金额题:千分位 + "元"
 * - 单选题:匹配选项 label
 * - 多选题:选中标签用"、"连接
 */
export function formatAnswer(
  question: Question,
  value: number | string[],
): string {
  if (question.type === 'multi') {
    const tags = value as string[]
    if (!Array.isArray(tags) || tags.length === 0) return ''
    // tag→label,保持选项展示文案一致;未命中则直接用 tag
    return tags
      .map((tag) => question.multiOptions?.find((o) => o.tag === tag)?.label ?? tag)
      .join('、')
  }
  const num = value as number
  if (Number.isNaN(num)) return ''
  if (question.type === 'number') {
    return `${num.toLocaleString('zh-CN')} 元`
  }
  const opt = question.options?.find((o) => o.value === num)
  return opt ? opt.label : String(num)
}
