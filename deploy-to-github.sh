#!/usr/bin/env bash
# deploy-to-github.sh —— 财富罗盘一键上线脚本
# 你醒来后运行一次即可:它会创建 GitHub 公开仓库、推送代码,并开启 GitHub Pages 自动部署。
#
# 前置:需要 GitHub 账号授权(脚本会引导你登录)。
# 运行:bash deploy-to-github.sh

set -euo pipefail
REPO_NAME="wealth-compass"
cd "$(dirname "$0")"

echo "==> 财富罗盘 · 一键部署到 GitHub Pages"
echo

# 1. 确认 gh CLI
if ! command -v gh >/dev/null 2>&1; then
  echo "未检测到 GitHub CLI (gh)。请先安装:"
  echo "  brew install gh"
  echo "安装后重新运行本脚本。"
  exit 1
fi

# 2. 确认已登录 GitHub
if ! gh auth status >/dev/null 2>&1; then
  echo "==> 需要登录 GitHub,即将打开浏览器授权..."
  gh auth login
fi

# 3. 确认本地有提交
if [ -z "$(git log --oneline -1 2>/dev/null)" ]; then
  echo "本地仓库没有任何提交,异常退出。"; exit 1
fi

# 4. 创建远程仓库并推送(若已存在则跳过创建)
if gh repo view "$REPO_NAME" >/dev/null 2>&1; then
  echo "==> 远程仓库已存在,直接推送..."
  git remote get-url origin >/dev/null 2>&1 || \
    git remote add origin "$(gh repo view "$REPO_NAME" --json sshUrl -q .sshUrl)"
  git push -u origin main
else
  echo "==> 创建公开仓库 $REPO_NAME 并推送..."
  gh repo create "$REPO_NAME" --public --source=. --remote=origin --push
fi

# 5. 开启 GitHub Pages(GitHub Actions 来源)
echo "==> 配置 GitHub Pages(来源:GitHub Actions)..."
OWNER="$(gh api user -q .login)"
gh api -X POST "repos/$OWNER/$REPO_NAME/pages" \
  -f "build_type=workflow" >/dev/null 2>&1 || \
  echo "   (Pages 可能已开启,或将由首次 Actions 运行自动激活)"

echo
echo "==> 完成!"
echo "   仓库:https://github.com/$OWNER/$REPO_NAME"
echo "   稍等 1-2 分钟,Actions 构建完成后访问:"
echo "   https://$OWNER.github.io/$REPO_NAME/"
echo
echo "   在仓库 Actions 标签页可看部署进度。"
