# CF Monitor 部署指南

完整的部署步骤，从零开始部署 CF Monitor 系统。

## 前置要求

- Node.js >= 18
- npm 或 yarn
- Cloudflare 账号
- Wrangler CLI

## 1. 安装 Wrangler CLI

```bash
npm install -g wrangler
```

登录 Cloudflare：

```bash
wrangler login
```

## 2. 部署 Worker 和 D1 数据库

### 2.1 创建 D1 数据库

```bash
cd worker

# 创建数据库
wrangler d1 create cf-monitor-db
```

记下返回的 `database_id`，然后更新 `wrangler.toml`：

```toml
[[d1_databases]]
binding = "DB"
database_name = "cf-monitor-db"
database_id = "你的数据库ID"  # 替换这里
```

### 2.2 执行数据库迁移

```bash
# 初始化数据库表结构
wrangler d1 migrations apply cf-monitor-db --local
```

### 2.3 安装依赖

```bash
npm install
```

### 2.4 部署 Worker

```bash
wrangler deploy
```

部署成功后，记下你的 Worker URL，例如：
```
https://cf-monitor-api.your-subdomain.workers.dev
```

### 3. 部署 Dashboard

### 3.1 安装依赖

```bash
cd ../dashboard
npm install
```

### 3.2 配置环境变量

创建 `.env` 文件：

```env
VITE_APP_ID=your-app-id
VITE_API_URL=https://cf-monitor-api.your-subdomain.workers.dev/api
```

### 3.3 构建

```bash
npm run build
```

### 3.4 部署到 Cloudflare Pages

**重要提示：** 为避免创建重复项目，请务必使用 `--project-name` 参数指定项目名称。

首次部署时，如果项目不存在，需要先创建：

```bash
# 创建项目（仅首次需要）
npx wrangler pages project create cf-monitor --production-branch=main
```

然后部署：

```bash
# 部署到指定项目（--branch=main 确保部署到生产环境）
npx wrangler pages deploy dist --project-name=cf-monitor --branch=main
```

**注意：**
- 项目名称 `cf-monitor` 对应的生产域名为 `cf-monitor.pages.dev`
- 如果使用不同的项目名称，生产域名也会相应变化
- 每次部署都应使用 `--project-name=cf-monitor` 参数，避免因冲突创建新项目

或者使用 Cloudflare Pages 连接 GitHub 仓库自动部署。

## 接入应用

查看 **[API.md](API.md)** 了解如何接入你的桌面应用。

在生产环境中，更新 Worker 的 `wrangler.toml` 配置 CORS 源：

```toml
[vars]
CORS_ORIGIN = "https://your-dashboard.pages.dev"
```

重新部署 Worker：

```bash
cd worker
wrangler deploy
```

## 5. 验证部署

1. 访问 Dashboard URL，应该能看到数据展示页面
2. 使用测试脚本上报一些数据，确认数据能正常展示

## 测试数据上报

使用 curl 测试：

```bash
curl -X POST https://your-worker.workers.dev/api/report -H "Content-Type: application/json" -H "X-App-ID: your-app-id" -d '{"eventType": "app_start", "deviceInfo": {"osType": "windows", "osVersion": "10.0", "appVersion": "1.0.0"}}'
```

## 生产环境建议

1. **安全性**
   - 为 API 添加认证机制
   - 限制 CORS 源
   - 使用环境变量存储敏感信息

2. **性能**
   - 启用 Cloudflare 缓存
   - 考虑使用 Cloudflare KV 缓存热点数据

3. **监控**
   - 配置 Cloudflare Analytics
   - 设置告警规则

4. **数据备份**
   - 定期备份 D1 数据库
   - 使用 Cloudflare D1 的备份功能

## 更新部署

### 更新 Worker

```bash
cd worker
npm install
wrangler deploy
```

### 更新 Dashboard

```bash
cd dashboard
npm install
npm run build

# 部署到现有项目（务必指定 --project-name）
npx wrangler pages deploy dist --project-name=cf-monitor
```

**重要：** 每次部署都使用 `--project-name=cf-monitor` 确保更新到正确的项目，而不是创建新项目。

## 故障排查

### Dashboard 部署时创建重复项目

如果发现每次部署都创建了新的项目，或者有多个类似的项目名称：

**原因：** 部署时没有指定 `--project-name` 参数，导致 Wrangler 自动创建新项目。

**解决方案：**

1. 检查现有项目列表：
   ```bash
   npx wrangler pages project list
   ```

2. 删除不需要的项目（如果有的话）：
   ```bash
   npx wrangler pages project delete <project-name>
   ```

3. 始终使用 `--project-name` 参数部署：
   ```bash
   npx wrangler pages deploy dist --project-name=cf-monitor --branch=main
   ```

### Worker 部署失败

检查 `wrangler.toml` 配置，确保 `database_id` 正确。

### Dashboard 无法获取数据

1. 检查 `.env` 中的 `VITE_API_URL` 是否正确
2. 检查 Worker 的 CORS 配置
3. 查看浏览器控制台的错误信息

### D1 数据库连接失败

确保数据库已创建且迁移已执行：

```bash
wrangler d1 migrations list cf-monitor-db
```

## 成本估算

Cloudflare 免费套餐：
- Workers: 100,000 次请求/天
- D1: 5GB 存储，500 万次读取/天
- Pages: 无限带宽

对于中小型桌面应用，免费套餐足够使用。
