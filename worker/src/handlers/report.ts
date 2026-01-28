import { Context } from 'hono'
import { generateDeviceId } from '../lib/crypto.js'

interface ReportPayload {
  eventType: 'app_start' | 'page_view' | 'custom_event'
  eventName?: string
  properties?: Record<string, any>
  deviceInfo: {
    osType: string
    osVersion?: string
    appVersion?: string
  }
}

export const handleReport = async (c: Context<{ Bindings: { DB: D1Database } }>) => {
  try {
    const appId = c.req.header('X-App-ID')
    if (!appId) {
      return c.json({ error: 'Missing X-App-ID header' }, 400)
    }

    const payload = await c.req.json<ReportPayload>()

    // 验证必需字段
    if (!payload.eventType || !payload.deviceInfo?.osType) {
      return c.json({ error: 'Missing required fields' }, 400)
    }

    // 生成或获取设备 ID
    const deviceIdHeader = c.req.header('X-Device-ID')
    let deviceId = deviceIdHeader

    // 如果没有提供设备 ID，生成一个新的
    if (!deviceId) {
      deviceId = generateDeviceId()
    }

    const db = c.env.DB
    const now = new Date().toISOString()

    // 0. 确保 app 记录存在（如果没有则自动创建）
    await db
      .prepare(`
        INSERT OR IGNORE INTO apps (id, name, secret_key)
        VALUES (?, ?, ?)
      `)
      .bind(appId, `App-${appId}`, '')
      .run()

    // 1. 确保设备记录存在（UPSERT）
    await db
      .prepare(`
        INSERT INTO devices (id, app_id, os_type, os_version, app_version, first_seen, last_seen)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          last_seen = ?,
          os_version = ?,
          app_version = ?
      `)
      .bind(
        deviceId,
        appId,
        payload.deviceInfo.osType,
        payload.deviceInfo.osVersion || null,
        payload.deviceInfo.appVersion || null,
        now,
        now,
        now,
        payload.deviceInfo.osVersion || null,
        payload.deviceInfo.appVersion || null
      )
      .run()

    // 2. 记录事件
    await db
      .prepare(`
        INSERT INTO events (device_id, app_id, event_type, event_name, properties, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .bind(
        deviceId,
        appId,
        payload.eventType,
        payload.eventName || null,
        payload.properties ? JSON.stringify(payload.properties) : null,
        now
      )
      .run()

    // 3. 如果是应用启动事件，记录会话
    if (payload.eventType === 'app_start') {
      await db
        .prepare(`
          INSERT INTO sessions (device_id, app_id, started_at)
          VALUES (?, ?, ?)
        `)
        .bind(deviceId, appId, now)
        .run()
    }

    // 4. 更新活跃记录（按日期去重）
    await db
      .prepare(`
        INSERT INTO events (device_id, app_id, event_type, event_name, properties, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .bind(
        deviceId,
        appId,
        payload.eventType,
        payload.eventName || null,
        payload.properties ? JSON.stringify(payload.properties) : null,
        now
      )
      .run()

    // 4. 更新活跃记录（按日期去重）
    const today = new Date().toISOString().split('T')[0]
    await db
      .prepare(`
        INSERT INTO activity_log (device_id, app_id, date, created_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(device_id, date) DO NOTHING
      `)
      .bind(deviceId, appId, today, now)
      .run()

    return c.json({
      success: true,
      deviceId,
      message: 'Event reported successfully'
    })
  } catch (error) {
    console.error('Report error:', error)
    return c.json({ error: 'Failed to report event' }, 500)
  }
}
