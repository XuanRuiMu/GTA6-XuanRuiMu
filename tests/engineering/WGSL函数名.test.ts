import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const 项目根 = fileURLToPath(new URL('../../', import.meta.url))
const 材质目录 = join(项目根, 'client/world/js')

function 扫(源: string): Array<{ 行: number; 文本: string }> {
  const 命中: Array<{ 行: number; 文本: string }> = []
  源.split('\n').forEach((行, 序) => {
    const 匹 = /name:\s*'([^']*)'/.exec(行)
    if (!匹) return
    if (!/[^\x00-\x7F]/.test(匹[1])) return
    命中.push({ 行: 序 + 1, 文本: 行.trim() })
  })
  return 命中
}

test('WGSL函数名_不得含中文（否则着色器编译失败退成品红）', () => {
  const 结果: string[] = []
  for (const 名 of readdirSync(材质目录)) {
    if (!名.endsWith('.js')) continue
    const 源 = readFileSync(join(材质目录, 名), 'utf8')
    if (!源.includes('three/tsl')) continue
    for (const 项 of 扫(源)) 结果.push(`${名}:${项.行} ${项.文本}`)
  }
  assert.equal(结果.length, 0, `这些 name: 会作为 WGSL 标识符参与代码生成，含非 ASCII 会编译失败：\n${结果.join('\n')}`)
})

test('WGSL函数名_扫描器能抓到中文名样本', () => {
  const 样本 = "const 甲 = Fn(([x]) => x, { name: 'placeholder' });\nconst 乙 = Fn(([x]) => x, { name: '滤波器脉冲' });"
  assert.equal(扫(样本).length, 1)
})
