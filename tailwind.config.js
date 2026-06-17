/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Obsidian 黑紫风背景与面板
        bg: '#1e1e1e', // 主背景(深炭黑)
        surface: '#262626', // 面板略浅
        surfaceHover: '#2f2f2f', // 面板悬停
        // 紫色强调系
        primary: '#7c3aed',
        primaryLight: '#a855f7',
        // 文字层级
        text: '#e4e4e7', // 主文字(高对比浅灰白)
        textMuted: '#9ca3af', // 次要信息(中灰)
        // 边框
        border: '#3a3a3a',
      },
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          "'PingFang SC'",
          "'Microsoft YaHei'",
          "'Helvetica Neue'",
          'Arial',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
}
