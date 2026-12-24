// 部署回炉2：GTA6 回炉产物部署（web bundle + 桌面壳 exe）
// 流程承 U7 部署记录，修正其三条教训：下载带 octet-stream 头、装前哈希强制拦截（不匹配 exit 9）、解包/落位文件名与下载目标解耦固定。
// 用法：node scripts/部署回炉2.mjs [--标签 回炉-20261222c] [--跳过exe] [--复用]
import { spawnSync, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const 根目录 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const 发布目录 = path.join(根目录, '临时文件', '回炉发布')
const 服务器脚本 = 'C:/Users/xuanr/Desktop/玄锐暮工作区/燃烧之陨公共文件/本地推送/服务器推送/服务器.cjs'
const 仓库 = 'XuanRuiMu/GTA6-XuanRuiMu'

const 参数 = process.argv.slice(2)
const 取参数 = (名, 默认) => { const i = 参数.indexOf(名); return i >= 0 ? 参数[i + 1] : 默认 }
const 有开关 = (名) => 参数.includes(名)
const 标签 = 取参数('--标签', '回炉-20261222c')
const 跳过exe = 有开关('--跳过exe')
const 复用 = 有开关('--复用')

const 日 = (...a) => console.log('[部署]', ...a)
const 停 = (m) => { console.error('[部署][中止]', m); process.exit(1) }
const sha256文件 = (f) => createHash('sha256').update(readFileSync(f)).digest('hex')

function 跑(命令, 参数_, 选项 = {}) {
  const r = spawnSync(命令, 参数_, { cwd: 根目录, encoding: 'utf8', ...选项 })
  if (r.status !== 0) 停(`命令失败: ${命令} ${参数_.join(' ')}\n${(r.stderr || r.stdout || '').slice(-800)}`)
  return r.stdout ?? ''
}

function 服务器执行(命令, 超时秒 = 600) {
  日('服务器执行:', 命令.slice(0, 110).replace(/\n/g, ' | ') + '…')
  const r = execFileSync(process.execPath, [服务器脚本, '执行', 命令, String(超时秒)], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  const 输出 = r.split('\n').filter((l) => !l.startsWith('Invoked:')).join('\n').trim()
  日('服务器返回:', 输出.slice(0, 400))
  return 输出
}

let 凭据缓存 = null
function 凭据() {
  if (凭据缓存) return 凭据缓存
  const r = spawnSync('git', ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8' })
  const 行 = (r.stdout ?? '').split('\n')
  const 用户 = 行.find((l) => l.startsWith('username='))?.slice(9)
  const 令牌 = 行.find((l) => l.startsWith('password='))?.slice(9)
  if (!用户 || !令牌) 停('git credential 无 GitHub 凭据')
  凭据缓存 = { 用户, 令牌 }
  return 凭据缓存
}

async function API(路径, 方法 = 'GET', 主体 = null, 容忍404 = false) {
  const { 用户, 令牌 } = 凭据()
  const 响应 = await fetch(`https://api.github.com${路径}`, {
    method: 方法,
    headers: {
      Authorization: `Bearer ${令牌}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 用户,
    },
    body: 主体 ? JSON.stringify(主体) : undefined,
  })
  if (!响应.ok) { if (容忍404 && 响应.status === 404) return null; 停(`GitHub API ${方法} ${路径} → ${响应.status}`) }
  if (响应.status === 204) return null
  return 响应.json()
}

// ---- 1-3. 本地构建与打包（--复用 则跳过） ----
const tgz路径 = path.join(发布目录, 'gta6-u11.tgz')
let exe路径 = path.join(根目录, 'dist', 'desktop', 'GTA6.exe')
const 首页 = path.join(根目录, 'dist', 'client', 'index.html')

if (!复用) {
  日('步骤1：vite build（客户端产物）')
  跑(process.execPath, ['node_modules/vite/bin/vite.js', 'build'])
  if (!existsSync(首页)) 停('dist/client/index.html 缺失')
  日('步骤2：打包 dist/client → tgz')
  mkdirSync(发布目录, { recursive: true })
  rmSync(tgz路径, { force: true })
  跑('tar', ['-czf', 'gta6-u11.tgz', '-C', '../..', 'dist/client'], { cwd: 发布目录 })
  if (!跳过exe) {
    日('步骤3：桌面壳构建（vite build + electron-builder，数分钟）')
    跑(process.execPath, ['scripts/打包桌面壳.mjs'])
  }
}
if (!existsSync(首页)) 停('dist/client/index.html 缺失')
if (!existsSync(tgz路径)) 停('tgz 缺失（--复用 需先完整跑过一次）')
const 首页读取 = spawnSync('tar', ['-xzf', 'gta6-u11.tgz', '-O', 'dist/client/index.html'], { cwd: 发布目录, encoding: 'utf8' })
if (首页读取.status !== 0 || !首页读取.stdout) 停('tgz 内 index.html 读取失败')
const 资产名 = 首页读取.stdout.match(/assets\/index-[^"']+\.js/)?.[0]
if (!资产名) 停('tgz index.html 未引用 assets/index-*.js')
日('本地产物资产:', 资产名)
日(`tgz ${statSync(tgz路径).size} B sha256=${sha256文件(tgz路径).slice(0, 12)}…`)
if (!跳过exe) {
  if (!existsSync(exe路径)) 停('dist/desktop/GTA6.exe 缺失')
  日(`exe ${statSync(exe路径).size} B sha256=${sha256文件(exe路径).slice(0, 12)}…`)
}

// ---- 4. 临时 Release + 资产上传 ----
日(`步骤4：临时 Release ${标签} + 资产上传`)
const 已有 = await API(`/repos/${仓库}/releases/tags/${标签}`, 'GET', null, true)
const 已有资产尺寸 = (名, 文件) => 已有?.assets?.find((a) => a.name === 名 && a.size === statSync(文件).size)
const 可复用上传 = 已有?.id && 已有资产尺寸('gta6-u11.tgz', tgz路径) && (跳过exe || 已有资产尺寸('GTA6-u11.exe', exe路径))
let rel
if (可复用上传) {
  rel = 已有
  日('复用已有 Release 的同尺寸资产，跳过上传')
} else {
  if (已有?.id) { await API(`/repos/${仓库}/releases/${已有.id}`, 'DELETE'); 日('已删除同名旧 Release') }
  rel = await API(`/repos/${仓库}/releases`, 'POST', {
    tag_name: 标签, target_commitish: 'main', name: 标签, body: 'U11 F25 部署临时产物（部署验证后删除）', draft: false, prerelease: false,
  })
}
async function 上传(文件, 名) {
  const { 用户, 令牌 } = 凭据()
  const 上传URL = rel.upload_url.split('{')[0] + `?name=${名}`
  const 响应 = await fetch(上传URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${令牌}`, 'Content-Type': 'application/octet-stream', 'Content-Length': String(statSync(文件).size), 'User-Agent': 用户 },
    body: readFileSync(文件),
  })
  if (!响应.ok) 停(`资产上传失败 ${名}: ${响应.status}`)
  日('已上传', 名, statSync(文件).size, 'B')
}
if (!可复用上传) {
  await 上传(tgz路径, 'gta6-u11.tgz')
  if (!跳过exe) await 上传(exe路径, 'GTA6-u11.exe')
}

// ---- 5-7. 服务器：备份 → 下载校验 → 落位 → 重启 → 验证 ----
const tgz哈希 = sha256文件(tgz路径)
const exe哈希 = 跳过exe ? null : sha256文件(exe路径)
const 资产页 = await API(`/repos/${仓库}/releases/tags/${标签}`)
const 取资产URL = (名) => 资产页.assets.find((a) => a.name === 名)?.browser_download_url

日('步骤5：服务器备份当前 dist/client')
const 备份输出 = 服务器执行('BK=/root/gta6-backup-$(date +%Y%m%d-%H%M%S); mkdir -p $BK && cp -a /opt/lianaiba-gta6/GTA6/dist/client $BK/client && echo BACKUP_OK=$BK', 300)
if (!备份输出.includes('BACKUP_OK=')) 停('服务器备份未确认')

日('步骤6：服务器下载 + 装前哈希强制拦截')
let 下载命令 = `set -e
cd /root/gta6-回炉部署
curl -sL --fail --retry 3 -H 'Accept: application/octet-stream' -o gta6-u11.tgz '${取资产URL('gta6-u11.tgz')}'
echo TGZ_SHA=$(sha256sum gta6-u11.tgz | cut -d' ' -f1)
test "$(sha256sum gta6-u11.tgz | cut -d' ' -f1)" = '${tgz哈希}' || { echo HASH_MISMATCH_TGZ; exit 9; }
`
if (!跳过exe) 下载命令 += `curl -sL --fail --retry 3 -H 'Accept: application/octet-stream' -o GTA6-u11.exe '${取资产URL('GTA6-u11.exe')}'
echo EXE_SHA=$(sha256sum GTA6-u11.exe | cut -d' ' -f1)
test "$(sha256sum GTA6-u11.exe | cut -d' ' -f1)" = '${exe哈希}' || { echo HASH_MISMATCH_EXE; exit 9; }
`
下载命令 += 'echo HASH_GATE_OK\n'
const 下载输出 = 服务器执行(下载命令, 900)
if (!下载输出.includes('HASH_GATE_OK')) 停('哈希门禁未通过：' + 下载输出.slice(-200))

日('步骤7：服务器落位 + 重启 + readyz + 资产一致性')
let 落位命令 = `set -e
cd /tmp
rm -rf gta6-u11-unpack && mkdir gta6-u11-unpack && cd gta6-u11-unpack
tar xzf /root/gta6-回炉部署/gta6-u11.tgz
mkdir -p /opt/lianaiba-gta6/GTA6/dist/client/download
rsync -a --delete --exclude download /tmp/gta6-u11-unpack/dist/client/ /opt/lianaiba-gta6/GTA6/dist/client/
`
if (!跳过exe) 落位命令 += 'cp /root/gta6-回炉部署/GTA6-u11.exe /opt/lianaiba-gta6/GTA6/dist/client/download/GTA6.exe\n'
落位命令 += `chown -R lianaiba:lianaiba /opt/lianaiba-gta6/GTA6/dist
systemctl restart lianaiba-gta6
sleep 6
curl -s -o /dev/null -w 'READYZ=%{http_code}\\n' http://127.0.0.1:8787/readyz
grep -o 'assets/index-[^"]*\\.js' /opt/lianaiba-gta6/GTA6/dist/client/index.html | head -1
`
const 落位输出 = 服务器执行(落位命令, 900)
if (!落位输出.includes('READYZ=200')) 停('readyz 非 200：' + 落位输出.slice(-200))
if (!落位输出.includes(资产名)) 停(`线上资产与本地不一致：期望 ${资产名}，实际 ${落位输出.slice(-120)}`)
if (!跳过exe) {
  const 线上exe = 服务器执行('stat -c %s /opt/lianaiba-gta6/GTA6/dist/client/download/GTA6.exe', 120)
  if (!线上exe.includes(String(statSync(exe路径).size))) 停('线上 exe 体积与本地不一致')
}
日('部署完成：readyz 200，资产一致', 资产名)

// ---- 8. 公网复验 + 清理临时 Release ----
const 公网 = await fetch('https://gta6.xuanruimu.top/').then((r) => r.text()).catch(() => null)
if (公网 && 公网.includes(资产名)) 日('公网复验：index.html 已引用新资产 ✓')
else 停('公网复验未见到新资产（CDN 缓存或未生效）')
await API(`/repos/${仓库}/releases/${rel.id}`, 'DELETE')
for (const 参数_ of [['push', 'origin', `:refs/tags/${标签}`], ['tag', '-d', 标签]]) {
  const r = spawnSync('git', 参数_, { cwd: 根目录, encoding: 'utf8' })
  if (r.status !== 0) 日('tag 清理跳过（本就不存在）:', 参数_.join(' '))
}
日('临时 Release 与 tag 已清理')
console.log('部署回炉2：全部完成 ✓')
