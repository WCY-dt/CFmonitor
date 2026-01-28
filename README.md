# CF Monitor

基于 Cloudflare Workers + D1 的桌面应用统计工具。

简单、轻量、成本极低的应用统计分析方案。

## 特性

- 📊 **核心指标统计**：装机量、DAU/WAU/MAU、新增用户
- 🖥️ **设备信息**：操作系统、应用版本、设备标识
- 📈 **用户分析**：留存分析、用户分层
- ⚡ **实时上报**：事件实时上报，数据及时准确
- 🔒 **隐私保护**：支持匿名化处理，符合 GDPR
- 🚀 **简单接入**：REST API，支持任何语言

## 项目结构

```
cf-monitor/
├── worker/          # Cloudflare Workers API 服务
├── dashboard/       # 数据可视化 Dashboard
├── migrations/      # 数据库迁移文件
└── *.md            # 文档
```

## 功能特性

### 数据统计维度

**基础指标：**
- 总装机量（累计设备数）
- 日活跃用户 (DAU)
- 周活跃用户 (WAU)
- 月活跃用户 (MAU)
- 新增用户数
- 访问次数 (PV)
- 启动次数

**设备信息：**
- 操作系统类型
- 操作系统版本
- 应用版本
- 首次安装时间
- 最后活跃时间

## 快速开始

### 1. 部署 Worker 和 D1 数据库

```bash
# 安装依赖
npm install

# 创建 D1 数据库
cd worker
wrangler d1 create cf-monitor-db

# 更新 wrangler.toml 中的 database_id

# 执行数据库迁移
wrangler d1 migrations apply cf-monitor-db --remote

# 部署 Worker
wrangler deploy
```

### 2. 部署 Dashboard

```bash
cd dashboard
npm install

# 配置 .env 文件
cp .env.example .env

# 构建
npm run build

# 创建 Pages 项目（仅首次需要）
npx wrangler pages project create cf-monitor --production-branch=main

# 部署到 Cloudflare Pages（务必指定项目名称和生产分支）
npx wrangler pages deploy dist --project-name=cf-monitor --branch=main
```

**注意：**
- 使用 `--project-name=cf-monitor` 确保部署到正确的项目，避免创建重复项目
- 使用 `--branch=main` 确保部署到生产环境
- 生产域名为 `cf-monitor.pages.dev`

### 3. 接入应用

查看 **[API.md](API.md)** 了解如何接入你的桌面应用。

支持的语言：
- Go (Wails 3)
- JavaScript/TypeScript
- Python
- C#/.NET

## 文档

- **[API.md](API.md)** - API 接入指南
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - 完整部署指南
- **[PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)** - 项目结构详解

## API 示例

### 上报应用启动

```bash
curl -X POST https://your-worker.workers.dev/api/report \
  -H "Content-Type: application/json" \
  -H "X-App-ID: your-app-id" \
  -H "X-Device-ID: unique-device-id" \
  -d '{
    "eventType": "app_start",
    "deviceInfo": {
      "osType": "windows",
      "osVersion": "10.0",
      "appVersion": "1.0.0"
    }
  }'
```

### 查询统计数据

```bash
curl "https://your-worker.workers.dev/api/analytics?appId=your-app-id"
```

## 配置说明

### 环境变量 (Worker)

在 `worker/wrangler.toml` 中配置 CORS 源：

```toml
[vars]
CORS_ORIGIN = "https://cf-monitor.pages.dev"  # 根据实际项目名称设置
```

如果使用不同的项目名称，域名格式为：`<project-name>.pages.dev`

## 数据维度

### 基础指标
- 装机量（总设备数）
- 日活跃用户（DAU）
- 周活跃用户（WAU）
- 月活跃用户（MAU）
- 新增用户数

### 设备信息
- 设备 ID（匿名生成）
- 操作系统类型和版本
- 应用版本
- 首次安装时间
- 最后活跃时间

## 开发

```bash
# 本地开发 Dashboard
cd dashboard
npm run dev

# 本地测试 Worker
cd worker
wrangler dev
```

## 成本估算

Cloudflare 免费套餐：
- Workers: 100,000 次请求/天
- D1: 5GB 存储，500 万次读取/天
- Pages: 无限带宽

对于中小型桌面应用，免费套餐足够使用。

## 注意事项

### 设备 ID 机制

CF Monitor 使用**设备 ID** 来区分不同的用户：

- **设备 ID 是唯一标识符**，类似于每个设备的"身份证号"
- **设备 ID 不依赖于设备信息**（如操作系统、版本等）
- **不同设备 = 不同的设备 ID** → 自动识别为不同用户

**即使用户的机器配置完全相同，设备 ID 也不同，会被识别为不同的用户。**

详细的设备 ID 生成策略请参考 **[API.md](API.md)**。

### 隐私保护

- 设备 ID 是匿名标识符，不包含个人身份信息
- 不收集用户名、邮箱等 PII 信息
- 符合 GDPR 隐私要求

## 许可证

MIT
