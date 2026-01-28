// 生成随机设备 ID
export function generateDeviceId(): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substring(2, 15)
  return `${timestamp}${random}`
}

// 验证 App ID 格式
export function validateAppId(appId: string): boolean {
  // 简单的格式验证：至少 8 个字符的字母数字
  return /^[a-zA-Z0-9-_]{8,}$/.test(appId)
}

// 匿名化设备 ID（用于数据分析时保护隐私）
export function anonymizeDeviceId(deviceId: string): string {
  // 使用 SHA-256 哈希（在实际实现中，可以使用 Web Crypto API）
  // 这里返回一个简化版本
  return `anon_${deviceId.substring(0, 8)}`
}
