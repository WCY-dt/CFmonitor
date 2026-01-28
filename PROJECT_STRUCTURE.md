# CF Monitor 项目结构说明

```
cf-monitor/
├── worker/                 # Cloudflare Workers API 服务
│   ├── src/
│   │   ├── index.ts       # 主入口，路由配置
│   │   ├── handlers/      # 请求处理器
│   │   │   ├── report.ts      # 数据上报处理
│   │   │   ├── analytics.ts   # 统计数据查询
│   │   │   └── health.ts       # 健康检查
│   │   └── lib/           # 工具函数
│   │       └── crypto.ts      # 设备 ID 生成等
│   ├── schema.sql         # D1 数据库表结构
│   ├── wrangler.toml      # Cloudflare 配置
│   └── package.json
│
├── sdk/                    # 客户端 SDK
│   ├── src/
│   │   └── index.ts       # SDK 主文件
│   ├── package.json
│   ├── tsconfig.json
│   └── tsup.config.ts     # 构建配置
│
├── dashboard/              # 数据可视化 Dashboard
│   ├── src/
│   │   ├── main.ts
│   │   ├── App.vue
│   │   ├── router/
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   └── index.ts       # API 调用封装
│   │   ├── views/
│   │   │   └── Dashboard.vue  # 主页面
│   │   └── components/
│   │       ├── MetricCard.vue      # 指标卡片
│   │       ├── TrendChart.vue      # 趋势图
│   │       └── DistributionChart.vue # 分布图
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
│
├── scripts/                # 部署和管理脚本
│   └── setup.sh           # 快速部署脚本
│
├── package.json           # 根 package.json（workspaces）
├── README.md             # 项目说明
├── DEPLOYMENT.md         # 部署指南
├── INTEGRATION.md        # SDK 集成指南
└── .gitignore
```

## 核心组件说明

### 1. Worker (Cloudflare Workers API)

**职责**：
- 接收和处理来自客户端的数据上报
- 将数据存储到 D1 数据库
- 提供统计数据查询接口

**主要接口**：
- `POST /api/report` - 数据上报
- `GET /api/analytics` - 查询统计数据
- `GET /health` - 健康检查

**数据库表**：
- `apps` - 应用配置
- `devices` - 设备信息
- `events` - 事件记录
- `activity_log` - 活跃记录（用于快速计算 DAU/WAU/MAU）

### 2. SDK (客户端 SDK)

**职责**：
- 简化应用集成，一行代码接入
- 自动收集设备信息
- 提供简单的 API 进行事件上报
- 自动管理设备 ID

**主要功能**：
- `initMonitor()` - 初始化 SDK
- `reportAppStart()` - 上报应用启动
- `reportPageView()` - 上报页面访问
- `reportEvent()` - 上报自定义事件
- `setAppVersion()` - 设置应用版本

**特性**：
- 自动生成并持久化设备 ID
- 自动收集操作系统信息
- 使用 `sendBeacon` 确保数据可靠上报
- 零依赖，轻量级

### 3. Dashboard (数据可视化)

**职责**：
- 展示应用统计数据
- 提供图表和可视化
- 支持时间范围筛选

**主要功能**：
- 核心指标展示（装机量、DAU/WAU/MAU、新增用户）
- 活跃趋势图表
- 操作系统分布
- 应用版本分布

**技术栈**：
- Vue 3 + TypeScript
- Tailwind CSS
- Chart.js
- Vite

## 数据流

```
┌─────────────┐
│  Wails App  │
└──────┬──────┘
       │ 1. 集成 SDK
       ↓
┌─────────────┐      ┌──────────────┐
│     SDK     │ ───> │  Cloudflare  │
│             │      │   Workers    │
└─────────────┘      └──────┬───────┘
                            │ 2. 存储到 D1
                            ↓
                     ┌──────────────┐
                     │ D1 Database  │
                     └──────┬───────┘
                            │ 3. 查询统计
                            ↓
                     ┌──────────────┐
                     │  Dashboard   │
                     └──────────────┘
```

## 扩展开发

### 添加新的事件类型

1. 在 SDK 中定义新的事件类型
2. 在 Worker 的 `report.ts` 中处理新类型
3. 在 Dashboard 中展示新数据

### 自定义统计指标

1. 在 D1 中添加新的查询或索引
2. 在 `analytics.ts` 中实现查询逻辑
3. 在 Dashboard 中添加可视化组件

### 多租户支持

1. 修改数据库 schema 添加 `tenant_id`
2. 在查询中添加租户过滤
3. 在 Dashboard 中添加租户切换

## 性能优化

1. **数据库索引**：已为常用查询添加索引
2. **批量查询**：使用单次 SQL 查询获取多个指标
3. **缓存**：可考虑添加 Cloudflare KV 缓存热点数据
4. **分页**：大规模数据时可添加分页支持
