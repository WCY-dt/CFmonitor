import { Context } from 'hono'

export const handleHealth = (c: Context) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'cf-monitor-api'
  })
}
