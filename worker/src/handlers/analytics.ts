import { Context } from 'hono'

interface AnalyticsQuery {
  appId: string
  startDate?: string
  endDate?: string
  period?: 'day' | 'week' | 'month'
}

interface AnalyticsResponse {
  overview: {
    totalDevices: number
    dau: number
    wau: number
    mau: number
    newUsers: number
    pageViews: number
    sessions: number
  }
  devices: {
    osType: string
    count: number
    percentage: number
  }[]
  appVersions: {
    version: string
    count: number
    percentage: number
  }[]
  trend: {
    date: string
    activeUsers: number
    newUsers: number
  }[]
}

export const handleAnalytics = async (c: Context<{ Bindings: { DB: D1Database } }>) => {
  try {
    const { appId, startDate, endDate, period } = c.req.query()
    if (!appId) {
      return c.json({ error: 'Missing appId parameter' }, 400)
    }

    const db = c.env.DB

    // 默认查询范围：最近 30 天
    const end = endDate || new Date().toISOString().split('T')[0]
    const start = startDate ||
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    // 1. 总装机量
    const totalDevicesResult = await db
      .prepare('SELECT COUNT(*) as count FROM devices WHERE app_id = ?')
      .bind(appId)
      .first<{ count: number }>()
    const totalDevices = totalDevicesResult?.count || 0

    // 2. DAU - 日活跃用户
    const dauResult = await db
      .prepare(`
        SELECT COUNT(DISTINCT device_id) as count
        FROM activity_log
        WHERE app_id = ? AND date = ?
      `)
      .bind(appId, end)
      .first<{ count: number }>()
    const dau = dauResult?.count || 0

    // 3. WAU - 周活跃用户（最近 7 天）
    const wauResult = await db
      .prepare(`
        SELECT COUNT(DISTINCT device_id) as count
        FROM activity_log
        WHERE app_id = ? AND date >= date('now', '-7 days')
      `)
      .bind(appId)
      .first<{ count: number }>()
    const wau = wauResult?.count || 0

    // 4. MAU - 月活跃用户（最近 30 天）
    const mauResult = await db
      .prepare(`
        SELECT COUNT(DISTINCT device_id) as count
        FROM activity_log
        WHERE app_id = ? AND date >= date('now', '-30 days')
      `)
      .bind(appId)
      .first<{ count: number }>()
    const mau = mauResult?.count || 0

    // 5. 新增用户（在时间范围内首次看到的设备）
    const newUsersResult = await db
      .prepare(`
        SELECT COUNT(*) as count
        FROM devices
        WHERE app_id = ? AND DATE(first_seen) >= ? AND DATE(first_seen) <= ?
      `)
      .bind(appId, start, end)
      .first<{ count: number }>()
    const newUsers = newUsersResult?.count || 0

    // 6. 总访问量（页面访问次数）
    const pageViewsResult = await db
      .prepare(`
        SELECT COUNT(*) as count
        FROM events
        WHERE app_id = ? AND event_type = 'page_view'
          AND DATE(created_at) >= ? AND DATE(created_at) <= ?
      `)
      .bind(appId, start, end)
      .first<{ count: number }>()
    const pageViews = pageViewsResult?.count || 0

    // 7. 总会话数（应用启动次数）
    const sessionsResult = await db
      .prepare(`
        SELECT COUNT(*) as count
        FROM sessions
        WHERE app_id = ? AND DATE(started_at) >= ? AND DATE(started_at) <= ?
      `)
      .bind(appId, start, end)
      .first<{ count: number }>()
    const sessions = sessionsResult?.count || 0

    // 8. 设备操作系统分布
    const osDistributionResult = await db
      .prepare(`
        SELECT os_type, COUNT(*) as count
        FROM devices
        WHERE app_id = ?
        GROUP BY os_type
        ORDER BY count DESC
      `)
      .bind(appId)
      .all()
    const osDistribution = osDistributionResult.results.map((row: any) => ({
      osType: row.os_type,
      count: row.count,
      percentage: totalDevices > 0 ? Math.round((row.count / totalDevices) * 10000) / 100 : 0
    }))

    // 9. 应用版本分布
    const versionDistributionResult = await db
      .prepare(`
        SELECT
          COALESCE(app_version, 'unknown') as version,
          COUNT(*) as count
        FROM devices
        WHERE app_id = ?
        GROUP BY app_version
        ORDER BY count DESC
        LIMIT 10
      `)
      .bind(appId)
      .all()
    const versionDistribution = versionDistributionResult.results.map((row: any) => ({
      version: row.version,
      count: row.count,
      percentage: totalDevices > 0 ? Math.round((row.count / totalDevices) * 10000) / 100 : 0
    }))

    // 10. 趋势数据（按天）
    const trendResult = await db
      .prepare(`
        SELECT
          date,
          COUNT(DISTINCT device_id) as active_users,
          SUM(CASE
            WHEN device_id IN (
              SELECT id FROM devices WHERE DATE(first_seen) = activity_log.date
            ) THEN 1 ELSE 0
          END) as new_users,
          (SELECT COUNT(*) FROM sessions WHERE app_id = ? AND DATE(started_at) = activity_log.date) as sessions
        FROM activity_log
        WHERE app_id = ? AND date >= ? AND date <= ?
        GROUP BY date
        ORDER BY date ASC
      `)
      .bind(appId, appId, start, end)
      .all()
    const trend = trendResult.results.map((row: any) => ({
      date: row.date,
      activeUsers: row.active_users,
      newUsers: row.new_users,
      sessions: row.sessions
    }))

    const response: AnalyticsResponse = {
      overview: {
        totalDevices,
        dau,
        wau,
        mau,
        newUsers,
        pageViews,
        sessions
      },
      devices: osDistribution,
      appVersions: versionDistribution,
      trend
    }

    // 添加 CORS 头
    return c.json(response, 200, {
      'Access-Control-Allow-Origin': c.env.CORS_ORIGIN || '*'
    })
  } catch (error) {
    console.error('Analytics error:', error)
    return c.json({ error: 'Failed to fetch analytics' }, 500)
  }
}
