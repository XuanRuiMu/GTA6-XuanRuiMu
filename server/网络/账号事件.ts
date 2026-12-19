import type { RequestHandler } from 'express'
import { timingSafeEqual } from 'node:crypto'

const 最大用户ID长度 = 64
const 最大媒体数 = 1000
const 媒体哈希 = /^[0-9a-f]{64}$/i
const 用户ID格式 = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface 账号事件选项 {
  内部令牌: string
  记录?: (事件: string, 详情: Record<string, unknown>) => void
}

function 安全比较(左: string, 右: string): boolean {
  const 左缓冲 = Buffer.from(左)
  const 右缓冲 = Buffer.from(右)
  if (左缓冲.length !== 右缓冲.length || 左缓冲.length === 0) return false
  return timingSafeEqual(左缓冲, 右缓冲)
}

function 取用户ID(体: Record<string, unknown>): string {
  const 用户ID = typeof 体.用户ID === 'string' ? 体.用户ID.trim() : ''
  if (用户ID.length > 最大用户ID长度 || !用户ID格式.test(用户ID)) return ''
  return 用户ID.toLowerCase()
}

function 取媒体(体: Record<string, unknown>): string[] {
  if (!Array.isArray(体.待删媒体)) return []
  const 结果 = new Set<string>()
  for (const 项 of 体.待删媒体) {
    if (typeof 项 !== 'string') continue
    const 值 = 项.trim().toLowerCase()
    if (媒体哈希.test(值)) 结果.add(值)
    if (结果.size >= 最大媒体数) break
  }
  return [...结果]
}

export function 创建账号事件处理器(选项: 账号事件选项): RequestHandler {
  return (请求, 响应) => {
    响应.setHeader('Cache-Control', 'no-store')
    let 路径 = ''
    try {
      路径 = decodeURIComponent(new URL(请求.originalUrl || 请求.url || '', 'http://localhost').pathname)
    } catch {
      路径 = ''
    }
    if (请求.method !== 'POST' || !(路径.endsWith('/nei-bu/zhang-hao/事件') || 路径.endsWith('/nei-bu/zhang-hao/event'))) {
      响应.status(404).json({ cheng_gong: false, shu_ju: null, code: 'EVENT_NOT_FOUND' })
      return
    }
    const 令牌 = typeof 请求.headers['x-nei-bu-ling-pai'] === 'string' ? 请求.headers['x-nei-bu-ling-pai'] : ''
    if (!安全比较(令牌, 选项.内部令牌)) {
      响应.status(401).json({ cheng_gong: false, shu_ju: null, code: 'INTERNAL_AUTH_REQUIRED' })
      return
    }
    const 体 = (请求.body ?? {}) as Record<string, unknown>
    if (typeof 体.事件 !== 'string' || 体.事件 === '') {
      响应.status(400).json({ cheng_gong: false, shu_ju: null, code: 'EVENT_INVALID' })
      return
    }
    if (体.事件 !== '注销收尾') {
      响应.status(400).json({ cheng_gong: false, shu_ju: null, code: 'EVENT_UNSUPPORTED' })
      return
    }
    const 用户ID = 取用户ID(体)
    if (用户ID === '') {
      响应.status(400).json({ cheng_gong: false, shu_ju: null, code: 'EVENT_USER_INVALID' })
      return
    }
    const 待删媒体 = 取媒体(体)
    选项.记录?.('注销收尾', { 用户ID, 待删媒体数: 待删媒体.length })
    响应.status(200).json({
      cheng_gong: true,
      shu_ju: { 事件: '注销收尾', 用户ID, 待删媒体数: 待删媒体.length, 已删除媒体: 0 },
    })
  }
}
