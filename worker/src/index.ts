import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { handleReport } from './handlers/report.js'
import { handleAnalytics } from './handlers/analytics.js'
import { handleHealth } from './handlers/health.js'

type Env = {
  DB: D1Database
  CORS_ORIGIN: string
}

const app = new Hono<{ Bindings: Env }>()

// CORS 配置
app.use('*', async (c, next) => {
  const origin = c.env.CORS_ORIGIN || '*'
  return cors({
    origin: origin,
    allowHeaders: ['Content-Type', 'X-App-ID', 'X-Device-ID'],
    allowMethods: ['POST', 'GET', 'OPTIONS']
  })(c, next)
})

// 健康检查
app.get('/health', handleHealth)

// API 路由
app.post('/api/report', handleReport)
app.get('/api/analytics', handleAnalytics)

// 404 处理
app.notFound((c) => {
  return c.json({ error: 'Not Found' }, 404)
})

// 错误处理
app.onError((err, c) => {
  console.error('Error:', err)
  return c.json({ error: 'Internal Server Error' }, 500)
})

export default app
