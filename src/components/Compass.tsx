// 财富罗盘 · signature 写实仪表盘组件(DESIGN_v2 §8 权威材质规范)
// 纯 SVG + CSS 渐变/滤镜实现电影级 3D 写实:拉丝香槟金表圈 + 祖母绿珐琅盘 +
// 磨砂玻璃反光 + 机械双色指针 + 轴心螺丝。零位图、零外部资源,仍是可用 UI 组件。
// 健康分 = 罗盘中心读数;风险型 = 指针定针方位。主光左上,阴影右下,全站统一布光。

import type { RiskType } from '../types'

export interface CompassProps {
  healthScore: number
  riskType: RiskType
  size?: number
}

// ────────────────────────────────────────────────────────────
// riskType → 指针角度映射(契约保持不变)
// 角度约定:0° = 正上(学习方位),正角顺时针。
// 5 型均匀分布在 -60°…+60° 一段弧上(每型间隔 30°)。
//   保守→-60°(偏攒钱侧)  稳健→-30°  平衡→0°(学习)
//   进取→+30°             激进→+60°(偏赚钱/风险进取侧)
// 方位锚:上=学习 / 右=赚钱 / 下=风险 / 左=攒钱。
// ────────────────────────────────────────────────────────────
const RISK_ANGLE: Record<RiskType, number> = {
  保守: -60,
  稳健: -30,
  平衡: 0,
  进取: 30,
  激进: 60,
}

/** 风险型 → 指针角度(度)。导出供测试。 */
export function riskToAngle(riskType: RiskType): number {
  return RISK_ANGLE[riskType] ?? 0
}

// ── 几何常数(viewBox 0 0 320 320,圆心 160,160)──
const C = 160
const R_BEVEL_OUT = 152.5 // 最外倒角暗线
const R_RING_OUT = 150 // 拉丝金环外缘
const R_RING_IN = 122 // 拉丝金环内缘
const R_TRACK = 120 // 刻度暗轨外缘(祖母绿暗部)
const R_TICK_OUT = 118 // 刻度外端
const R_TICK_MAJOR_IN = 106 // 主刻度内端
const R_TICK_MINOR_IN = 113 // 次刻度内端
const R_DIAL = 104 // 珐琅盘面半径
const R_ANCHOR = 135 // 方位锚(贴外环内缘,落在金环带近内缘)

// §8.1 真实色值
const COL = {
  brassLight: '#F0D998',
  brass: '#C9A24B',
  brassDark: '#8A6E2F',
  brassDeep: '#6E5526',
  emerald: '#13302A',
  emeraldDeep: '#0A1714',
  emeraldHi: '#1B4338',
  jade: '#3FB89E',
  parchment: '#EFE9DA',
  parchmentMuted: '#9AA39A',
}

// 角度(0=上,顺时针为正)→ (x, y)
const polar = (r: number, deg: number): [number, number] => {
  const rad = (deg * Math.PI) / 180
  return [C + r * Math.sin(rad), C - r * Math.cos(rad)]
}

interface Tick {
  deg: number
  major: boolean
}

// 每 6° 一根刻度(共 60 根,腕表级密度),30° 整数倍为主刻度(12 根长粗线)
const TICKS: Tick[] = Array.from({ length: 60 }, (_, i) => {
  const deg = i * 6
  return { deg, major: deg % 30 === 0 }
})

// 四象限方位锚(产品语言,非 NSEW)
const ANCHORS: { deg: number; label: string }[] = [
  { deg: 0, label: '学习' },
  { deg: 90, label: '赚钱' },
  { deg: 180, label: '风险' },
  { deg: 270, label: '攒钱' },
]

export function Compass({
  healthScore,
  riskType,
  size = 260,
}: CompassProps) {
  const safeScore = Number.isFinite(healthScore) ? healthScore : 0
  const score = Math.max(0, Math.min(100, Math.round(safeScore)))
  const target = riskToAngle(riskType)
  // 定针动效:从 0°(正上)起摆,过冲后停定于目标角
  const from = 0
  const overshoot = target === 0 ? 4 : target + Math.sign(target) * 7

  const needleStyle: React.CSSProperties = {
    ['--compass-from' as string]: `${from}deg`,
    ['--compass-overshoot' as string]: `${overshoot}deg`,
    ['--compass-target' as string]: `${target}deg`,
  }

  return (
    <svg
      viewBox="0 0 320 320"
      width={size}
      height={size}
      role="img"
      aria-label={`财富罗盘:健康分 ${score},风险型 ${riskType},指针方位 ${target} 度`}
      className="block"
    >
      <defs>
        {/* 珐琅盘面:祖母绿径向渐变,中心略亮、边缘压暗(凹陷感) */}
        <radialGradient id="wc-dial" cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor={COL.emeraldHi} />
          <stop offset="55%" stopColor={COL.emerald} />
          <stop offset="100%" stopColor={COL.emeraldDeep} />
        </radialGradient>

        {/* 刻度暗轨:深祖母绿,内缘略亮 */}
        <radialGradient id="wc-track" cx="50%" cy="42%" r="70%">
          <stop offset="60%" stopColor={COL.emeraldDeep} />
          <stop offset="100%" stopColor="#050D0B" />
        </radialGradient>

        {/* 玻璃反光:左上大椭圆高光(白色 8–14%) */}
        <radialGradient id="wc-glass" cx="36%" cy="26%" r="46%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        {/* 金环基底渐变(对角金属:左上亮→右下暗,纯 SVG 可随 viewBox 缩放) */}
        <linearGradient id="wc-brass-base" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={COL.brassLight} />
          <stop offset="50%" stopColor={COL.brass} />
          <stop offset="100%" stopColor={COL.brassDark} />
        </linearGradient>

        {/* 金环左上暖色高光(主光,模拟金属受光) */}
        <radialGradient id="wc-brass-sheen" cx="32%" cy="22%" r="55%">
          <stop offset="0%" stopColor="#FFF7E4" stopOpacity="0.55" />
          <stop offset="45%" stopColor={COL.brassLight} stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        {/* 金环右下暗部反射 */}
        <radialGradient id="wc-brass-shade" cx="74%" cy="84%" r="50%">
          <stop offset="0%" stopColor={COL.brassDeep} stopOpacity="0.6" />
          <stop offset="60%" stopColor="#000000" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>

        {/* 指针双色金属:受光侧 brassLight → 背光侧 brassDark(横向) */}
        <linearGradient
          id="wc-needle"
          gradientUnits="userSpaceOnUse"
          x1={C - 4}
          y1={0}
          x2={C + 4}
          y2={0}
        >
          <stop offset="0%" stopColor={COL.brassLight} />
          <stop offset="48%" stopColor={COL.brass} />
          <stop offset="100%" stopColor={COL.brassDark} />
        </linearGradient>

        {/* 指针针尖青绿珐琅 */}
        <linearGradient id="wc-jade" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5FD7BC" />
          <stop offset="100%" stopColor={COL.jade} />
        </linearGradient>

        {/* 轴心螺丝金属 */}
        <radialGradient id="wc-screw" cx="36%" cy="32%" r="70%">
          <stop offset="0%" stopColor={COL.brassLight} />
          <stop offset="55%" stopColor={COL.brass} />
          <stop offset="100%" stopColor={COL.brassDark} />
        </radialGradient>

        {/* 指针投影:落右下,电影布光 */}
        <filter id="wc-needle-shadow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow
            dx="2.2"
            dy="3.4"
            stdDeviation="1.6"
            floodColor="#000000"
            floodOpacity="0.55"
          />
        </filter>

        {/* 金环整体外投影:从卡片浮起 */}
        <filter id="wc-ring-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="6"
            stdDeviation="8"
            floodColor="#000000"
            floodOpacity="0.55"
          />
        </filter>

        {/* 盘面内凹阴影 */}
        <filter id="wc-dial-inset" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" />
          <feOffset dx="0" dy="2" result="off" />
          <feComposite in="SourceGraphic" in2="off" operator="over" />
        </filter>
      </defs>

      {/* ═══ 拉丝香槟金表圈(带厚度、倒角、布光)═══ */}
      <g filter="url(#wc-ring-shadow)">
        {/* 金环基底:对角金属渐变(纯 SVG,随 viewBox 缩放,不再用 foreignObject) */}
        <circle cx={C} cy={C} r={R_RING_OUT} fill="url(#wc-brass-base)" />
        {/* 左上暖光高光 + 右下暗部反射,叠出金属光泽 */}
        <circle cx={C} cy={C} r={R_RING_OUT} fill="url(#wc-brass-sheen)" />
        <circle cx={C} cy={C} r={R_RING_OUT} fill="url(#wc-brass-shade)" />

        {/* 外缘倒角:外暗线 + 内亮高光 */}
        <circle
          cx={C}
          cy={C}
          r={R_BEVEL_OUT}
          fill="none"
          stroke="#000000"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <circle
          cx={C}
          cy={C}
          r={R_RING_OUT - 1.2}
          fill="none"
          stroke={COL.brassLight}
          strokeOpacity="0.7"
          strokeWidth="0.8"
        />
        {/* 内缘倒角:亮高光 + 暗反射 */}
        <circle
          cx={C}
          cy={C}
          r={R_RING_IN + 1.2}
          fill="none"
          stroke={COL.brassLight}
          strokeOpacity="0.55"
          strokeWidth="0.8"
        />
        <circle
          cx={C}
          cy={C}
          r={R_RING_IN}
          fill="none"
          stroke={COL.brassDeep}
          strokeOpacity="0.8"
          strokeWidth="1"
        />
      </g>

      {/* ═══ 刻度暗轨(祖母绿暗部环带)═══ */}
      <circle cx={C} cy={C} r={R_TRACK} fill="url(#wc-track)" />
      {/* 暗轨外缘细金线 */}
      <circle
        cx={C}
        cy={C}
        r={R_TRACK}
        fill="none"
        stroke={COL.brassDark}
        strokeOpacity="0.55"
        strokeWidth="0.6"
      />

      {/* ═══ 珐琅盘面(祖母绿径向 + 凹陷)═══ */}
      <g filter="url(#wc-dial-inset)">
        <circle cx={C} cy={C} r={R_DIAL} fill="url(#wc-dial)" />
      </g>
      {/* 盘面外缘暗线(与暗轨分离) */}
      <circle
        cx={C}
        cy={C}
        r={R_DIAL}
        fill="none"
        stroke="#000000"
        strokeOpacity="0.5"
        strokeWidth="1"
      />
      {/* 盘面内缘暖金细高光 */}
      <circle
        cx={C}
        cy={C}
        r={R_DIAL - 1.4}
        fill="none"
        stroke={COL.brassLight}
        strokeOpacity="0.16"
        strokeWidth="0.8"
      />

      {/* ═══ 刻度:主刻度(长粗 brassLight)+ 次刻度(密集短线 brass)═══ */}
      {TICKS.map((t) => {
        const innerR = t.major ? R_TICK_MAJOR_IN : R_TICK_MINOR_IN
        const [x1, y1] = polar(R_TICK_OUT, t.deg)
        const [x2, y2] = polar(innerR, t.deg)
        return (
          <line
            key={t.deg}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={t.major ? COL.brassLight : COL.brass}
            strokeOpacity={t.major ? 0.95 : 0.5}
            strokeWidth={t.major ? 1.8 : 0.7}
            strokeLinecap={t.major ? 'butt' : 'round'}
          />
        )
      })}

      {/* ═══ 玻璃反光(左上大椭圆高光,盖在盘面上)═══ */}
      <ellipse
        cx={C - 26}
        cy={C - 38}
        rx={66}
        ry={40}
        fill="url(#wc-glass)"
        transform={`rotate(-28 ${C - 26} ${C - 38})`}
      />

      {/* ═══ 四象限方位锚(贴外环内缘,mono 暗金)═══ */}
      {ANCHORS.map((a) => {
        const [x, y] = polar(R_ANCHOR, a.deg)
        return (
          <text
            key={a.label}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="font-mono"
            fontSize={9.5}
            fill={COL.brassDark}
            fillOpacity={0.92}
            letterSpacing="1.2"
          >
            {a.label}
          </text>
        )
      })}

      {/* ═══ 中心读数:超大象牙白 serif 数字(健康分)═══ */}
      <text
        x={C}
        y={C - 2}
        textAnchor="middle"
        dominantBaseline="middle"
        className="font-serif"
        fontSize={78}
        fontWeight={600}
        fill={COL.parchment}
        style={{ letterSpacing: '-0.02em' }}
      >
        {score}
      </text>
      {/* mono 小字「健康分 / 100」 */}
      <text
        x={C}
        y={C + 48}
        textAnchor="middle"
        dominantBaseline="middle"
        className="font-mono"
        fontSize={11}
        fill={COL.parchmentMuted}
        letterSpacing="2"
      >
        健康分 / 100
      </text>

      {/* ═══ 机械指针(双色金属 + 青绿针尖 + 配重尾 + 投影)═══
          z 序:盘面 < 数字 < 指针 < 轴心螺丝。针身掠过数字上方。 */}
      <g className="compass-needle" style={needleStyle} filter="url(#wc-needle-shadow)">
        {/* 针身(指向正上,pivot 在圆心 160,160):细长菱形 */}
        <polygon
          points={`160,62 163.2,150 160,160 156.8,150`}
          fill="url(#wc-needle)"
          stroke={COL.brassDark}
          strokeWidth="0.4"
        />
        {/* 青绿珐琅针尖(标识指向端的一小段) */}
        <polygon points="160,62 161.7,84 158.3,84" fill="url(#wc-jade)" />
        {/* 配重尾(圆心下方,赋予重量感) */}
        <polygon
          points="160,160 162,184 160,196 158,184"
          fill="url(#wc-needle)"
          stroke={COL.brassDark}
          strokeWidth="0.3"
        />
        <circle cx={160} cy={193} r={4.2} fill={COL.brassDark} />
        <circle cx={159.4} cy={192} r={1.6} fill={COL.brassLight} opacity="0.85" />
      </g>

      {/* ═══ 轴心螺丝(压在指针/数字之上,最顶层)═══ */}
      <circle cx={C} cy={C} r={9} fill="url(#wc-screw)" />
      <circle
        cx={C}
        cy={C}
        r={9}
        fill="none"
        stroke={COL.brassDeep}
        strokeOpacity="0.7"
        strokeWidth="0.8"
      />
      {/* 螺丝一字槽(暗线) */}
      <rect x={C - 6.5} y={C - 0.9} width={13} height={1.8} rx="0.6" fill="#2A2410" opacity="0.8" />
      {/* 螺丝高光点(左上,金属反光) */}
      <circle cx={C - 2.6} cy={C - 2.8} r={1.7} fill="#FFFFFF" opacity="0.55" />
    </svg>
  )
}

export default Compass
