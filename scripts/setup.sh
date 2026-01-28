#!/bin/bash

# CF Monitor 快速部署脚本

set -e

echo "🚀 CF Monitor 部署脚本"
echo "========================"

# 检查依赖
echo "📦 检查依赖..."
command -v node >/dev/null 2>&1 || { echo "❌ 需要 Node.js"; exit 1; }
command -v wrangler >/dev/null 2>&1 || { echo "❌ 需要 Wrangler CLI，运行: npm install -g wrangler"; exit 1; }

# 登录检查
echo "🔐 检查 Cloudflare 登录..."
wrangler whoami >/dev/null 2>&1 || { echo "请先运行: wrangler login"; exit 1; }

# 设置 Worker
echo "⚙️  配置 Worker..."
cd worker

echo "📊 创建 D1 数据库..."
DB_OUTPUT=$(wrangler d1 create cf-monitor-db 2>&1)
DB_ID=$(echo "$DB_OUTPUT" | grep -oP 'database_id = "\K[^"]+' || echo "")

if [ -z "$DB_ID" ]; then
  echo "⚠️  数据库可能已存在，请手动更新 wrangler.toml 中的 database_id"
else
  echo "✅ 数据库创建成功: $DB_ID"

  # 更新 wrangler.toml
  if [[ "$OSTYPE" == "darwin"* ]]; then
    sed -i '' "s/database_id = \"your-database-id\"/database_id = \"$DB_ID\"/" wrangler.toml
  else
    sed -i "s/database_id = \"your-database-id\"/database_id = \"$DB_ID\"/" wrangler.toml
  fi
fi

echo "📥 安装 Worker 依赖..."
npm install

echo "🗄️  执行数据库迁移..."
wrangler d1 migrations apply cf-monitor-db --local

echo "🚀 部署 Worker..."
wrangler deploy

# 获取 Worker URL
WORKER_URL=$(wrangler deployments list --json | grep -oP '"url": "\K[^"]+' | head -1)
echo "✅ Worker 部署成功: $WORKER_URL"

cd ..

# 设置 Dashboard
echo "🎨 配置 Dashboard..."
cd dashboard

echo "📥 安装 Dashboard 依赖..."
npm install

echo "📝 创建环境变量文件..."
cat > .env << EOF
VITE_APP_ID=your-app-id
VITE_API_URL=${WORKER_URL}/api
EOF

echo "🏗️  构建 Dashboard..."
npm run build

echo ""
echo "✨ 部署完成！"
echo "========================"
echo "Worker URL: $WORKER_URL"
echo ""
echo "下一步："
echo "1. 更新 dashboard/.env 中的 VITE_APP_ID"
echo "2. 部署 Dashboard: cd dashboard && npx wrangler pages deploy dist"
echo "3. 在你的 Wails 应用中安装并配置 SDK"
