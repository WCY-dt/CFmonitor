# CF Monitor Dashboard

数据可视化 Dashboard，基于 Vue 3 + Tailwind CSS + Chart.js 构建。

## 开发

```bash
npm install
npm run dev
```

## 环境变量

复制 `.env.example` 到 `.env` 并配置：

```env
VITE_APP_ID=your-app-id
VITE_API_URL=http://localhost:8787/api
```

## 构建

```bash
npm run build
```

## 部署

部署到 Cloudflare Pages：

```bash
npm run build
npx wrangler pages deploy dist
```
