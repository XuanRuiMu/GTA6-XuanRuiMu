import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { pathToFileURL, fileURLToPath } from 'node:url'

const 路网URL = String(pathToFileURL(fileURLToPath(new URL('../../client/world/js/路网.js', import.meta.url))))

test('路网查询_非有限坐标立即判不可通行不空转', () => {
  const 脚本 = `
    const { 构建路网 } = await import(${JSON.stringify(路网URL)})
    const 网 = 构建路网([], [], [])
    const 起 = Date.now()
    const r1 = 网.isRoadClear(-Infinity, NaN, 0.2)
    const r2 = 网.isRoadClear(Infinity, NaN, 0.2)
    const r3 = 网.isRoadClear(NaN, 480, 0.2)
    const r4 = 网.isRoadClear(4, Infinity, 0.2)
    console.log('RESULT' + JSON.stringify({ r1, r2, r3, r4, 用时: Date.now() - 起 }))
  `
  const 子 = spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', 脚本], {
    timeout: 8000,
    encoding: 'utf8',
  })
  const 行 = (子.stdout ?? '').split('\n').find((l) => l.startsWith('RESULT'))
  assert.ok(行, `子进程未在8秒内完成（疑似空转冻结）：status=${子.status} signal=${子.signal} stderr=${String(子.stderr ?? '').slice(0, 200)}`)
  const { r1, r2, r3, r4, 用时 } = JSON.parse(行.slice('RESULT'.length)) as { r1: boolean; r2: boolean; r3: boolean; r4: boolean; 用时: number }
  assert.equal(r1, false, 'isRoadClear(-∞, NaN) 应判不可通行（fail-closed）')
  assert.equal(r2, false, 'isRoadClear(+∞, NaN) 应判不可通行（fail-closed）')
  assert.equal(r3, false, 'isRoadClear(NaN, z) 应判不可通行（fail-closed）')
  assert.equal(r4, false, 'isRoadClear(x, +∞) 应判不可通行（fail-closed）')
  assert.ok(用时 < 1000, '非有限坐标查询应毫秒级返回，实测 ' + 用时 + 'ms')
})
