/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ── 写实罗盘 · 黑曜石祖母绿(DESIGN_v2 §8.1)──
        ink: '#0B0E0C', // App 背景:黑曜石黑(微绿)
        inkSurface: '#0E1A16', // 卡片基色:深祖母绿
        inkSurfaceHover: '#15241E', // 悬停
        emerald: '#13302A', // 表盘珐琅绿(中心盘面)
        emeraldDeep: '#0A1714', // 表盘暗部 / 卡片暗纹
        // 香槟金金属系
        brass: '#C9A24B', // 主调:香槟金
        brassLight: '#F0D998', // 金属高光(暖白金)
        brassDark: '#8A6E2F', // 金属暗部反射 / 倒角阴影
        // 信号色
        jade: '#3FB89E', // 青绿珐琅点缀 / 正向(更亮更纯)
        clay: '#C97A5A', // 提醒(克制)
        // 文字层级
        parchment: '#EFE9DA', // 象牙白文字
        parchmentMuted: '#9AA39A', // 次要文字
        // 边框
        hairline: '#243029', // 细分隔线

        // ── 旧键名 → 新 token 映射(平滑迁移)──
        bg: '#0B0E0C', // → ink
        surface: '#0E1A16', // → inkSurface
        surfaceHover: '#15241E', // → inkSurfaceHover
        primary: '#C9A24B', // → brass
        primaryLight: '#F0D998', // → brassLight
        text: '#EFE9DA', // → parchment
        textMuted: '#9AA39A', // → parchmentMuted
        border: '#243029', // → hairline
      },
      fontFamily: {
        // display:衬线(标题/品牌/罗盘读数)—— 透过 CSS 变量 @apply? 这里直接列字体族
        serif: [
          '"Cormorant Garamond"',
          '"Noto Serif SC"',
          'Georgia',
          'serif',
        ],
        // body:无衬线(正文/对话)
        sans: [
          '"Noto Sans SC"',
          'system-ui',
          '-apple-system',
          '"PingFang SC"',
          'sans-serif',
        ],
        // data:等宽(数据/刻度/方位)
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
    },
  },
  plugins: [],
}
