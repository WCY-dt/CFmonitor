# CF Monitor API 接入指南

CF Monitor 提供简单的 REST API，支持任何编程语言直接调用。

## API 概览

### 基础信息

- **Base URL**: `https://your-worker.workers.dev`
- **数据格式**: JSON
- **字符编码**: UTF-8

### 核心概念

**设备 ID**: 用于唯一标识用户/设备。需要你在客户端生成并持久化存储。

## API 端点

### 1. 上报事件

**端点**: `POST /api/report`

**请求头**:
```http
Content-Type: application/json
X-App-ID: your-app-id
X-Device-ID: unique-device-id
```

**请求体**:
```json
{
  "eventType": "app_start",
  "eventName": "optional_event_name",
  "properties": {
    "key": "value"
  },
  "deviceInfo": {
    "osType": "windows",
    "osVersion": "10.0",
    "appVersion": "1.0.0"
  }
}
```

**字段说明**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `eventType` | string | ✅ | 事件类型：`app_start`, `page_view`, `custom_event` |
| `eventName` | string | ❌ | 自定义事件名称（当 eventType=custom_event 时使用） |
| `properties` | object | ❌ | 事件属性（JSON 对象） |
| `deviceInfo.osType` | string | ✅ | 操作系统：`windows`, `macos`, `linux` |
| `deviceInfo.osVersion` | string | ❌ | 操作系统版本 |
| `deviceInfo.appVersion` | string | ❌ | 应用版本 |

**响应**:
```json
{
  "success": true,
  "deviceId": "generated-or-provided-device-id",
  "message": "Event reported successfully"
}
```

### 2. 查询统计数据

**端点**: `GET /api/analytics`

**查询参数**:
- `appId` (string, 必填): 应用 ID
- `startDate` (string, 可选): 开始日期，格式 `YYYY-MM-DD`
- `endDate` (string, 可选): 结束日期，格式 `YYYY-MM-DD`

**示例请求**:
```bash
GET /api/analytics?appId=your-app-id&startDate=2024-01-01&endDate=2024-01-31
```

**响应**:
```json
{
  "overview": {
    "totalDevices": 1000,
    "dau": 150,
    "wau": 500,
    "mau": 800,
    "newUsers": 50,
    "pageViews": 1200,
    "sessions": 300
  },
  "devices": [
    {
      "osType": "windows",
      "count": 600,
      "percentage": 60.0
    }
  ],
  "appVersions": [
    {
      "version": "1.0.0",
      "count": 700,
      "percentage": 70.0
    }
  ],
  "trend": [
    {
      "date": "2024-01-01",
      "activeUsers": 100,
      "newUsers": 10,
      "sessions": 150
    }
  ]
}
```

### 3. 健康检查

**端点**: `GET /health`

**响应**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "service": "cf-monitor-api"
}
```

## 接入示例

### Wails 3 (Go)

```go
package main

import (
    "bytes"
    "encoding/json"
    "io"
    "net/http"
    "os"
    "runtime"
    "crypto/md5"
    "encoding/hex"
    "strings"
)

type MonitorClient struct {
    apiURL    string
    appID     string
    deviceID  string
}

type ReportPayload struct {
    EventType  string                 `json:"eventType"`
    EventName  string                 `json:"eventName,omitempty"`
    Properties map[string]interface{} `json:"properties,omitempty"`
    DeviceInfo DeviceInfo             `json:"deviceInfo"`
}

type DeviceInfo struct {
    OSType     string `json:"osType"`
    OSVersion  string `json:"osVersion,omitempty"`
    AppVersion string `json:"appVersion,omitempty"`
}

// 初始化监控客户端
func NewMonitorClient(apiURL, appID string) *MonitorClient {
    deviceID := getOrCreateDeviceID()
    return &MonitorClient{
        apiURL:   apiURL,
        appID:    appID,
        deviceID: deviceID,
    }
}

// 生成或获取设备 ID
func getOrCreateDeviceID() string {
    // 从配置文件读取，或生成新的
    hostname, _ := os.Hostname()
    user := os.Getenv("USER")
    if user == "" {
        user = os.Getenv("USERNAME")
    }

    data := strings.Join([]string{hostname, user, runtime.GOOS}, "-")
    hash := md5.Sum([]byte(data))
    return "device-" + hex.EncodeToString(hash[:])
}

// 上报应用启动
func (c *MonitorClient) ReportAppStart() error {
    payload := ReportPayload{
        EventType: "app_start",
        DeviceInfo: DeviceInfo{
            OSType:     getOSType(),
            AppVersion: "1.0.0",
        },
    }
    return c.report(payload)
}

// 上报页面访问
func (c *MonitorClient) ReportPageView(page string) error {
    payload := ReportPayload{
        EventType: "page_view",
        EventName: page,
        DeviceInfo: DeviceInfo{
            OSType: getOSType(),
        },
    }
    return c.report(payload)
}

// 上报自定义事件
func (c *MonitorClient) ReportEvent(eventName string, properties map[string]interface{}) error {
    payload := ReportPayload{
        EventType:  "custom_event",
        EventName:  eventName,
        Properties: properties,
        DeviceInfo: DeviceInfo{
            OSType: getOSType(),
        },
    }
    return c.report(payload)
}

// 内部上报方法
func (c *MonitorClient) report(payload ReportPayload) error {
    body, err := json.Marshal(payload)
    if err != nil {
        return err
    }

    req, err := http.NewRequest("POST", c.apiURL+"/api/report", bytes.NewBuffer(body))
    if err != nil {
        return err
    }

    req.Header.Set("Content-Type", "application/json")
    req.Header.Set("X-App-ID", c.appID)
    req.Header.Set("X-Device-ID", c.deviceID)

    client := &http.Client{}
    resp, err := client.Do(req)
    if err != nil {
        return err
    }
    defer resp.Body.Close()

    // 上报失败不影响应用运行
    if resp.StatusCode != http.StatusOK {
        body, _ := io.ReadAll(resp.Body)
        // 可选：记录日志
        println("Monitor report failed:", string(body))
    }

    return nil
}

func getOSType() string {
    switch runtime.GOOS {
    case "windows":
        return "windows"
    case "darwin":
        return "macos"
    case "linux":
        return "linux"
    default:
        return "unknown"
    }
}
```

**使用示例**:
```go
func main() {
    // 初始化监控
    monitor := NewMonitorClient(
        "https://your-worker.workers.dev",
        "your-app-id",
    )

    // 上报应用启动
    monitor.ReportAppStart()

    // 上报页面访问
    monitor.ReportPageView("/dashboard")

    // 上报自定义事件
    monitor.ReportEvent("click_export", map[string]interface{}{
        "format": "pdf",
        "count":  25,
    })
}
```

### Wails 3 (JavaScript/Vue)

```javascript
// src/monitor.js

const API_URL = 'https://your-worker.workers.dev'
const APP_ID = 'your-app-id'

// 生成并持久化设备 ID
function getDeviceId() {
  const key = `cf_monitor_${APP_ID}_device_id`
  let deviceId = localStorage.getItem(key)

  if (!deviceId) {
    // 生成唯一设备 ID
    deviceId = `device-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`
    localStorage.setItem(key, deviceId)
  }

  return deviceId
}

const DEVICE_ID = getDeviceId()

// 获取操作系统类型
function getOSType() {
  const ua = navigator.userAgent
  if (ua.includes('Win')) return 'windows'
  if (ua.includes('Mac')) return 'macos'
  if (ua.includes('Linux')) return 'linux'
  return 'unknown'
}

// 上报事件
async function reportEvent(eventType, eventName = null, properties = {}) {
  const payload = {
    eventType,
    eventName,
    properties,
    deviceInfo: {
      osType: getOSType(),
      appVersion: '1.0.0'
    }
  }

  try {
    await fetch(`${API_URL}/api/report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-ID': APP_ID,
        'X-Device-ID': DEVICE_ID
      },
      body: JSON.stringify(payload),
      keepalive: true  // 确保在页面卸载时也能发送
    })
  } catch (error) {
    console.error('[Monitor] Report failed:', error)
    // 上报失败不影响应用运行
  }
}

// 导出的方法
export function reportAppStart() {
  reportEvent('app_start')
}

export function reportPageView(page) {
  reportEvent('page_view', page)
}

export function reportCustomEvent(eventName, properties = {}) {
  reportEvent('custom_event', eventName, properties)
}
```

**在 Vue 组件中使用**:
```vue
<script setup>
import { onMounted } from 'vue'
import { reportPageView, reportCustomEvent } from '@/monitor'

onMounted(() => {
  reportPageView('/dashboard')
})

function handleExport() {
  reportCustomEvent('click_export', {
    format: 'pdf',
    itemCount: 25
  })
}
</script>
```

### Python

```python
import requests
import hashlib
import socket
import platform
import json
import os
from pathlib import Path

class CFMonitor:
    def __init__(self, api_url, app_id):
        self.api_url = api_url
        self.app_id = app_id
        self.device_id = self._get_or_create_device_id()

    def _get_or_create_device_id(self):
        """生成或从配置文件读取设备 ID"""
        config_path = Path.home() / '.cf_monitor_device_id'
        if config_path.exists():
            return config_path.read_text().strip()

        # 基于机器特征生成唯一 ID
        hostname = socket.gethostname()
        username = os.getenv('USER') or os.getenv('USERNAME', 'unknown')
        data = f"{hostname}-{username}-{platform.system()}"
        device_id = f"device-{hashlib.md5(data.encode()).hexdigest()}"

        # 持久化到配置文件
        config_path.write_text(device_id)
        return device_id

    def report(self, event_type, event_name=None, properties=None):
        """上报事件"""
        payload = {
            "eventType": event_type,
            "eventName": event_name,
            "properties": properties or {},
            "deviceInfo": {
                "osType": self._get_os_type(),
                "osVersion": platform.release(),
                "appVersion": "1.0.0"
            }
        }

        try:
            requests.post(
                f"{self.api_url}/api/report",
                json=payload,
                headers={
                    "X-App-ID": self.app_id,
                    "X-Device-ID": self.device_id
                },
                timeout=5
            )
        except Exception as e:
            print(f"[Monitor] Report failed: {e}")

    def report_app_start(self):
        self.report("app_start")

    def report_page_view(self, page):
        self.report("page_view", page)

    def report_event(self, event_name, properties=None):
        self.report("custom_event", event_name, properties)

    def _get_os_type(self):
        system = platform.system()
        if system == "Windows":
            return "windows"
        elif system == "Darwin":
            return "macos"
        elif system == "Linux":
            return "linux"
        return "unknown"
```

**使用示例**:
```python
monitor = CFMonitor(
    api_url="https://your-worker.workers.dev",
    app_id="your-app-id"
)

# 上报应用启动
monitor.report_app_start()

# 上报自定义事件
monitor.report_event("file_opened", {"file_type": "pdf", "size": 1024})
```

### C# (.NET)

```csharp
using System;
using System.IO;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Runtime.InteropServices;

public class CFMonitor
{
    private readonly string _apiUrl;
    private readonly string _appId;
    private readonly string _deviceId;
    private readonly HttpClient _httpClient;

    public CFMonitor(string apiUrl, string appId)
    {
        _apiUrl = apiUrl;
        _appId = appId;
        _deviceId = GetOrCreateDeviceId();
        _httpClient = new HttpClient();
        _httpClient.Timeout = TimeSpan.FromSeconds(5);
    }

    private string GetOrCreateDeviceId()
    {
        var configPath = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
            ".cf_monitor_device_id"
        );

        if (File.Exists(configPath))
        {
            return File.ReadAllText(configPath).Trim();
        }

        // 生成基于机器特征的设备 ID
        var hostname = Environment.MachineName;
        var username = Environment.UserName;
        var os = RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "windows" :
                   RuntimeInformation.IsOSPlatform(OSPlatform.OSX) ? "macos" : "linux";

        var data = $"{hostname}-{username}-{os}";
        var hash = MD5.HashData(Encoding.UTF8.GetBytes(data));
        var deviceId = $"device-{Convert.ToHexString(hash).ToLowerInvariant()}";

        File.WriteAllText(configPath, deviceId);
        return deviceId;
    }

    public async Task ReportAsync(string eventType, string eventName = null, object properties = null)
    {
        var payload = new
        {
            eventType,
            eventName,
            properties,
            deviceInfo = new
            {
                osType = GetOSType(),
                appVersion = "1.0.0"
            }
        };

        try
        {
            var json = JsonSerializer.Serialize(payload);
            var content = new StringContent(json, Encoding.UTF8, "application/json");

            var request = new HttpRequestMessage(HttpMethod.Post, $"{_apiUrl}/api/report")
            {
                Content = content
            };
            request.Headers.Add("X-App-ID", _appId);
            request.Headers.Add("X-Device-ID", _deviceId);

            await _httpClient.SendAsync(request);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Monitor] Report failed: {ex.Message}");
        }
    }

    public Task ReportAppStartAsync() => ReportAsync("app_start");
    public Task ReportPageViewAsync(string page) => ReportAsync("page_view", page);
    public Task ReportEventAsync(string eventName, object properties = null)
        => ReportAsync("custom_event", eventName, properties);

    private string GetOSType()
    {
        if (RuntimeInformation.IsOSPlatform(OSPlatform.Windows))
            return "windows";
        if (RuntimeInformation.IsOSPlatform(OSPlatform.OSX))
            return "macos";
        if (RuntimeInformation.IsOSPlatform(OSPlatform.Linux))
            return "linux";
        return "unknown";
    }
}
```

## 设备 ID 生成策略

### 为什么需要设备 ID？

设备 ID 用于唯一标识用户/设备，即使多个用户的设备配置完全相同，设备 ID 也不同，系统也能正确区分。

### 生成策略

| 策略 | 实现方式 | 稳定性 | 推荐场景 |
|------|---------|--------|----------|
| **随机 + 持久化** | 生成随机 ID 存储在配置文件 | ⚠️ 中等 | 快速集成 |
| **机器特征哈希** | 基于主机名、用户名等生成哈希 | ✅ 高 | **生产环境** |
| **UUID** | 生成标准 UUID | ⚠️ 中等 | 临时测试 |

### 推荐实现

```python
import hashlib
import socket
import os

def generate_device_id():
    """基于机器特征生成稳定的设备 ID"""
    hostname = socket.gethostname()
    username = os.getenv('USER') or os.getenv('USERNAME', 'unknown')
    data = f"{hostname}-{username}-{platform.system()}"
    hash = hashlib.md5(data.encode()).hexdigest()
    return f"device-{hash}"
```

## 常见问题

### Q: 必须使用设备 ID 吗？

A: 是的。设备 ID 是识别不同用户的关键。如果不提供 `X-Device-ID` header，服务器会自动生成一个，但该设备 ID 不会持久化，会导致统计不准确。

### Q: 如何保证设备 ID 的唯一性？

A:
1. 基于机器特征（主机名、用户名、操作系统）生成哈希
2. 持久化存储到配置文件
3. 每次启动时读取已存储的设备 ID

### Q: 用户重装应用后会被识别为新用户吗？

A:
- 如果设备 ID 基于机器特征（推荐）：不会被识别为新用户 ✅
- 如果设备 ID 是随机生成的：会被识别为新用户 ❌

### Q: 如何处理用户清除数据的情况？

A: 将设备 ID 存储在不容易被清除的位置：
- Windows: `%APPDATA%` 或注册表
- macOS: `~/Library/Application Support/`
- Linux: `~/.config/`

### Q: API 有认证吗？

A: 当前版本没有认证。建议：
1. 在 Worker 中添加 API Key 验证
2. 使用 HTTPS 确保传输安全
3. 配置 CORS 限制访问来源
