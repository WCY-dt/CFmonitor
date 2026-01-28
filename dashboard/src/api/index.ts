import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export interface AnalyticsData {
  overview: {
    totalDevices: number
    dau: number
    wau: number
    mau: number
    newUsers: number
    pageViews: number
    sessions: number
  }
  devices: Array<{
    osType: string
    count: number
    percentage: number
  }>
  appVersions: Array<{
    version: string
    count: number
    percentage: number
  }>
  trend: Array<{
    date: string
    activeUsers: number
    newUsers: number
    sessions: number
  }>
}

export interface AnalyticsQuery {
  appId: string
  startDate?: string
  endDate?: string
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000
})

export const analyticsApi = {
  async getAnalytics(params: AnalyticsQuery): Promise<AnalyticsData> {
    const response = await api.get<AnalyticsData>('/analytics', { params })
    return response.data
  }
}
