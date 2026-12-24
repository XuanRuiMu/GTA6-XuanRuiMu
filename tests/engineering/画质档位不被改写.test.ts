import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const 存储 = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (键: string) => 存储.get(键) ?? null, setItem: (键: string, 值: string) => 存储.set(键, 值), clear: () => 存储.clear() }
});
Object.defineProperty(globalThis, 'window', { configurable: true, value: { devicePixelRatio: 2, addEventListener() {}, dispatchEvent() {} } });

const 画质 = await import('../../client/ui/画质设置.js');
const { 创建自适应画质 } = await import('../../client/world/js/自适应画质.js');
const { 档位目标帧时间 } = await import('../../shared/domain/性能预算.js');
const 中文表: Record<string, string> = (await import('../../client/locales/zh-CN.js')).文本;
const 英文表: Record<string, string> = (await import('../../client/locales/en-US.js')).文本;
const { 插值占位符 } = await import('../../client/input/按键文案.js');

const 项目根 = new URL('../../', import.meta.url);

function 喂秒(控制器: { 记录帧: (毫秒: number) => void }, 帧时间: number, 秒: number): void {
  const 次数 = Math.round((秒 * 1000) / 帧时间);
  for (let i = 0; i < 次数; i++) 控制器.记录帧(帧时间);
}

function 建显式控制器(档位: string, 收集: Array<{ 建议档位: string | null; p50毫秒: number }> = []) {
  return 创建自适应画质({
    初始档位: 档位,
    允许降档: 画质.画质输入().自适应 !== false,
    应用档位: (状态: { 档位: string }) => { 画质.应用运行期档位(状态.档位); },
    应用建议: (建议: { 建议档位: string | null; p50毫秒: number }) => { 收集.push(建议); },
    取渲染统计: () => ({ drawCall: 0, 三角形: 0 })
  });
}

test('H1_显式高档跑满10秒不被自适应改写', () => {
  画质.应用画质档位('high');
  assert.equal(画质.画质输入().选择, 'high');
  assert.equal(画质.画质输入().自适应, false, '显式档位不是自动档');
  const 控制器 = 建显式控制器('high');
  喂秒(控制器, 40, 10);
  assert.equal(控制器.档位, 'high', '显式高档不得被自适应降档');
  assert.equal(控制器.降载级别, 0, '显式档位连降载级别都不得被改写');
  assert.equal(画质.画质输入().档位, 'high', '运行档位必须还是玩家选的高档');
  assert.equal(存储.get('leonida.quality.effective'), 'high');
  assert.equal(画质.应用运行期档位('low'), false, '显式档位下运行期档位写入必须被拒绝');
  assert.equal(画质.画质输入().档位, 'high');
  assert.equal(存储.get('leonida.quality'), 'high', '玩家明确的档位选择不得被改写');
  assert.equal(画质.画质输入().自适应, false);
});

test('H1_自动档允许自适应降档并回写运行档位', () => {
  画质.应用画质档位('auto');
  assert.equal(画质.画质输入().选择, 'auto');
  assert.equal(画质.画质输入().自适应, true, '自动档才允许自适应');
  const 控制器 = 创建自适应画质({
    初始档位: 'high',
    允许降档: true,
    应用档位: (状态: { 档位: string }) => { 画质.应用运行期档位(状态.档位); },
    取渲染统计: () => ({ drawCall: 0, 三角形: 0 })
  });
  喂秒(控制器, 40, 20);
  assert.notEqual(控制器.档位, 'high', '自动档持续掉帧必须允许降档');
  assert.equal(画质.画质输入().档位, 控制器.档位, '自动档降档结果必须回写运行档位');
  assert.equal(存储.get('leonida.quality'), 'auto', '自动档存储的是自动档位选择，不写具体档');
  assert.equal(画质.应用运行期档位('离谱'), false);
});

test('H1_建议只在持续偏低5秒后出现且不自动改档', () => {
  画质.应用画质档位('high');
  const 收集: Array<{ 建议档位: string | null; p50毫秒: number }> = [];
  const 控制器 = 建显式控制器('high', 收集);
  喂秒(控制器, 40, 4);
  assert.equal(收集.length, 0, '不足 5 秒不得给出降档建议（避免抖动闪）');
  喂秒(控制器, 40, 2.5);
  assert.ok(收集.length > 0, '连续 5 秒 p50 超过该档预算 1.5 倍必须给出建议');
  const 末次 = 收集[收集.length - 1];
  assert.equal(末次.建议档位, 'medium');
  assert.ok(末次.p50毫秒 > 档位目标帧时间('high') * 1.5);
  assert.equal(控制器.档位, 'high', '给出建议不等于改档');
  assert.equal(画质.画质输入().档位, 'high', '建议不得写进运行档位');
  const 诊断 = 控制器.诊断();
  assert.equal(诊断.允许降档, false);
  assert.equal(诊断.建议.偏低, true);
});

test('H1_建议文案走locales且中英一致', () => {
  const 中文 = 画质.取画质建议文案({ 建议档位: 'medium', p50毫秒: 36.4 });
  assert.equal(中文, '当前档位偏低帧率（p50 36ms），建议降到 中');
  const 英文 = 画质.取画质建议文案({ 建议档位: 'medium', p50毫秒: 36.4 }, (键, 参数) => 插值占位符(英文表[键] ?? 键, 参数));
  assert.ok(英文.includes('p50 36ms') && 英文.includes('Medium'), '英文建议必须用英文档位名与 p50');
  assert.equal(画质.取画质建议文案(null), '', '没有建议时不得产出文案');
  for (const 键 of ['画质.自动', '画质.建议.降档', '画质.建议.一键']) {
    assert.equal(typeof 中文表[键], 'string', '中文缺键 ' + 键);
    assert.equal(typeof 英文表[键], 'string', '英文缺键 ' + 键);
  }
  assert.match(中文表['画质.建议.降档'], /\{帧时间\}/);
  assert.match(中文表['画质.建议.降档'], /\{档位\}/);
  assert.match(英文表['画质.建议.降档'], /\{帧时间\}/);
  assert.match(英文表['画质.建议.降档'], /\{档位\}/);
  const 设置源码 = readFileSync(new URL('client/ui/设置与引导.ts', 项目根), 'utf8');
  const 画面源码 = readFileSync(new URL('client/ui/界面/设置/设置页-画面.vue', 项目根), 'utf8');
  assert.match(画面源码, /取画质建议文案\(/, '设置页建议文案必须走取画质建议文案');
  assert.match(画面源码, /画质建议文案键\.一键/, '一键按钮文案必须走 locales 键');
  assert.ok(!设置源码.includes('建议降到') && !画面源码.includes('建议降到'), '设置页不得硬编码建议文案');
});

test('H1_只有点一键降档才真的改档', () => {
  画质.应用画质档位('high');
  const 收集: Array<{ 建议档位: string | null; p50毫秒: number }> = [];
  const 控制器 = 建显式控制器('high', 收集);
  喂秒(控制器, 40, 6);
  const 建议 = 收集[收集.length - 1];
  assert.equal(画质.画质输入().档位, 'high', '建议出现后档位仍未改');
  喂秒(控制器, 40, 10);
  assert.equal(画质.画质输入().档位, 'high', '再跑 10 秒也不得自动改');
  画质.应用画质档位(建议.建议档位 as string);
  assert.equal(画质.画质输入().档位, 'medium', '点一键降档后必须真的改到建议档');
  assert.equal(画质.画质输入().选择, 'medium', '一键降档后成为显式档位');
  assert.equal(存储.get('leonida.quality'), 'medium');
  const 设置源码 = readFileSync(new URL('client/ui/设置与引导.ts', 项目根), 'utf8');
  const 画面源码 = readFileSync(new URL('client/ui/界面/设置/设置页-画面.vue', 项目根), 'utf8');
  assert.match(画面源码, /@click="采纳建议"/, '建议行必须有可点的降档按钮');
  assert.match(设置源码, /应用画质档位\(建议档位\)/, '按钮必须真的应用建议档位');
  assert.match(画面源码, /id="settings-quality-suggest"/, '建议行要有稳定 id');
});

test('H1_每档预算唯一真源在性能预算', () => {
  const 建议源码 = readFileSync(new URL('shared/domain/画质建议.ts', 项目根), 'utf8');
  assert.match(建议源码, /from '\.\/性能预算\.js'/, '建议阈值必须取自性能预算');
  assert.match(建议源码, /档位目标帧时间\(档位\)/, '建议阈值必须按该档预算算');
  assert.ok(!/16\.7|22\.2|11\.1|33\.3/.test(建议源码), '建议模块不得另写一份每档帧时间预算');
  const 定义 = new Map<string, string[]>();
  for (const 目录 of ['shared', 'client']) {
    for (const 名 of readdirSync(new URL(目录, 项目根), { recursive: true }) as string[]) {
      if (!/\.(ts|js)$/.test(名)) continue;
      const 相对 = 目录 + '/' + 名.replaceAll('\\', '/');
      if (/node_modules/.test(相对)) continue;
      const 内容 = readFileSync(new URL(相对, 项目根), 'utf8');
      for (const 符号 of ['export const 帧预算表', 'export const 档位目标帧率', 'export const 子系统配额表']) {
        if (内容.includes(符号)) {
          const 列表 = 定义.get(符号) ?? [];
          列表.push(相对);
          定义.set(符号, 列表);
        }
      }
    }
  }
  for (const [符号, 文件] of 定义) {
    assert.deepEqual(文件, ['shared/domain/性能预算.ts'], '每档预算只能有一份真源：' + 符号);
  }
  const 设置源码 = readFileSync(new URL('client/ui/画质设置.ts', 项目根), 'utf8');
  assert.ok(!/drawCall上限|可见三角形上限/.test(设置源码), '设置页不得再写一份每档预算');
});
