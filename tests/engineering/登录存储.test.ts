import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type 记录 = Record<string, unknown>;
type 写入结果 = { 已写入: boolean; 信息: 记录 | null; 原因: string };
type 登录存储 = { 读取(): 记录 | null; 写入(补丁: unknown): Promise<写入结果>; 清除(): Promise<写入结果> };
type 告警条目 = { 码: string; 级别: string; 细节: Record<string, unknown> };

const 引入 = createRequire(import.meta.url);
const fs = 引入('node:fs') as typeof import('node:fs');
const 存储模块 = 引入('../../desktop/登录存储.cjs') as {
  建登录存储(配置: { 路径: string; 告警?: (码: string, 细节: Record<string, unknown>, 级别?: string) => void }): 登录存储;
  读快照(路径: string): { 信息: 记录 | null; 问题: string[]; 损坏: boolean; 未知: boolean; 原因: string; 原文: string | null; 读取失败码: string };
  归一登录信息(值: unknown): { 信息: 记录 | null; 问题: string[]; 未知: boolean };
};

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

function 开存储(文件: string, 告警: 告警条目[] = []): 登录存储 {
  return 存储模块.建登录存储({ 路径: 文件, 告警: (码, 细节, 级别) => 告警.push({ 码, 级别: 级别 || 'warn', 细节 }) });
}

function 临时目录(前缀: string): { 目录: string; 文件: string; 深文件: string; 清理(): void } {
  const 目录 = fs.mkdtempSync(path.join(tmpdir(), 前缀));
  return { 目录, 文件: path.join(目录, '登录信息.json'), 深文件: path.join(目录, '子目录', '登录信息.json'), 清理: () => fs.rmSync(目录, { recursive: true, force: true }) };
}

const 读有令牌 = (文件: string): boolean => {
  try { return Boolean(JSON.parse(fs.readFileSync(文件, 'utf8')).令牌); } catch { return false; }
};
const 读键 = (文件: string): string => {
  try { return Object.keys(JSON.parse(fs.readFileSync(文件, 'utf8'))).sort().join(','); } catch { return '缺失'; }
};

test('登录存储_文件不存在_空容器_各自降级且不备份', () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 告警: 告警条目[] = [];
    assert.equal(开存储(沙箱.文件, 告警).读取(), null);
    assert.equal(fs.existsSync(`${沙箱.文件}.bak`), false);
    assert.deepEqual(告警, []);

    fs.writeFileSync(沙箱.文件, '{}', 'utf8');
    assert.equal(开存储(沙箱.文件, 告警).读取(), null);
    assert.equal(fs.existsSync(`${沙箱.文件}.bak`), false);
    assert.deepEqual(告警, []);
  } finally {
    沙箱.清理();
  }
});

test('登录存储_零字节文件_降级删除空文件且不覆盖已有备份', () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(`${沙箱.文件}.bak`, JSON.stringify({ 令牌: 'TOKEN-GOOD-BACKUP' }), 'utf8');
    fs.writeFileSync(沙箱.文件, '', 'utf8');
    const 告警: 告警条目[] = [];
    assert.equal(开存储(沙箱.文件, 告警).读取(), null);
    assert.equal(fs.existsSync(沙箱.文件), false);
    assert.equal(fs.statSync(`${沙箱.文件}.bak`).size, 30);
    assert.equal(读有令牌(`${沙箱.文件}.bak`), true);
    assert.deepEqual(告警.map((项) => 项.码), ['登录文件损坏']);
    assert.equal(告警[0]?.细节.原因, '解析');
    assert.equal(告警[0]?.细节.备份, '');
  } finally {
    沙箱.清理();
  }
});

test('登录存储_解析失败_备份原文件并回退空', () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(沙箱.文件, '{坏 json', 'utf8');
    const 告警: 告警条目[] = [];
    assert.equal(开存储(沙箱.文件, 告警).读取(), null);
    assert.equal(fs.readFileSync(`${沙箱.文件}.bak`, 'utf8'), '{坏 json');
    assert.equal(告警[0]?.码, '登录文件损坏');
    assert.equal(告警[0]?.细节.备份, '登录信息.json.bak');
  } finally {
    沙箱.清理();
  }
});

test('登录存储_字段类型错_丢弃坏字段_保留可用字段并回写合法文件', () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(沙箱.文件, JSON.stringify({ 令牌: 'T-1', 记住账号: 'yes', 记住的账号: { 区号: '86' } }), 'utf8');
    const 告警: 告警条目[] = [];
    const 存储 = 开存储(沙箱.文件, 告警);
    assert.deepEqual(存储.读取(), { 令牌: 'T-1' });
    assert.equal(告警[0]?.码, '登录文件损坏');
    assert.equal(告警[0]?.细节.原因, '字段无效:记住账号|记住的账号');
    assert.deepEqual(JSON.parse(fs.readFileSync(沙箱.文件, 'utf8')), { 令牌: 'T-1' });
    assert.deepEqual(开存储(沙箱.文件).读取(), { 令牌: 'T-1' });
  } finally {
    沙箱.清理();
  }
});

test('登录存储_记住的账号只认双字段数字对象', () => {
  for (const 坏值 of [['86', '13800138000'], '86', { 区号: '86' }, { 区号: 86, 本地号: '13800138000' }, { 区号: '86', 本地号: '138-0013' }, 0]) {
    const { 信息, 问题 } = 存储模块.归一登录信息({ 记住的账号: 坏值 });
    assert.equal(信息, null, JSON.stringify(坏值));
    assert.deepEqual(问题, ['记住的账号'], JSON.stringify(坏值));
  }
  assert.deepEqual(存储模块.归一登录信息({ 记住的账号: null }), { 信息: { 记住的账号: null }, 问题: [], 未知: false });
  assert.deepEqual(存储模块.归一登录信息({ 记住的账号: { 区号: '86', 本地号: '13800138000' } }), { 信息: { 记住的账号: { 区号: '86', 本地号: '13800138000' } }, 问题: [], 未知: false });
});

test('登录存储_补丁合并_不覆盖未提供字段', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 存储 = 开存储(沙箱.深文件);
    assert.equal((await 存储.写入({ 令牌: 'TOKEN-A', 刷新令牌: 'R-A' })).已写入, true);
    const 结果 = await 存储.写入({ 记住账号: true, 记住密码: true, 自动登录: false });
    assert.equal(结果.已写入, true);
    assert.ok(fs.existsSync(沙箱.深文件));
    assert.deepEqual(存储.读取(), { 令牌: 'TOKEN-A', 刷新令牌: 'R-A', 记住账号: true, 记住密码: true, 自动登录: false });
  } finally {
    沙箱.清理();
  }
});

test('登录存储_并发十次写入_文件仍合法且无残留临时文件', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 存储 = 开存储(沙箱.文件);
    const 结果 = await Promise.all(Array.from({ length: 10 }, (_, 序) => 存储.写入({ 令牌: `TOKEN-${序}`, 记住账号: 序 % 2 === 0 })));
    assert.ok(结果.every(项 => 项.已写入));
    assert.equal(JSON.parse(fs.readFileSync(沙箱.文件, 'utf8')).令牌, 'TOKEN-9');
    assert.equal(存储.读取()?.令牌, 'TOKEN-9');
    assert.deepEqual(fs.readdirSync(path.dirname(沙箱.文件)).filter((名: string) => 名.endsWith('.tmp')), []);
  } finally {
    沙箱.清理();
  }
});

test('登录存储_写入失败_内存态可用且告警不含敏感值', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 阻挡 = path.join(沙箱.目录, '阻挡');
    fs.writeFileSync(阻挡, 'x', 'utf8');
    const 告警: 告警条目[] = [];
    const 存储 = 开存储(path.join(阻挡, '登录信息.json'), 告警);
    const 结果 = await 存储.写入({ 令牌: 'TOKEN-SECRET', 记住账号: true });
    assert.equal(结果.已写入, false);
    assert.equal(结果.原因, '写入失败');
    assert.equal(结果.信息?.令牌, 'TOKEN-SECRET');
    assert.equal(存储.读取()?.令牌, 'TOKEN-SECRET');
    assert.equal(存储.读取()?.记住账号, true);
    assert.ok(告警.some(项 => 项.码 === '登录文件写入失败' && 项.级别 === 'error'));
    assert.equal(JSON.stringify(告警).includes('TOKEN-SECRET'), false);
  } finally {
    沙箱.清理();
  }
});

test('登录存储_写失败不锁死队列_恢复后仍可落盘', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 阻挡 = path.join(沙箱.目录, '阻挡');
    fs.writeFileSync(阻挡, 'x', 'utf8');
    const 存储 = 开存储(path.join(阻挡, '登录信息.json'));
    assert.equal((await 存储.写入({ 令牌: 'TOKEN-失败' })).已写入, false);
    fs.rmSync(阻挡, { force: true });
    fs.mkdirSync(阻挡, { recursive: true });
    const 恢复 = await 存储.写入({ 令牌: 'TOKEN-恢复', 记住账号: true });
    assert.equal(恢复.已写入, true);
    assert.equal(JSON.parse(fs.readFileSync(path.join(阻挡, '登录信息.json'), 'utf8')).令牌, 'TOKEN-恢复');
  } finally {
    沙箱.清理();
  }
});

test('登录存储_读取失败拒绝写入_原文件与令牌保持', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(沙箱.文件, JSON.stringify({ 令牌: 'TOKEN-KEEP' }), 'utf8');
    const 原读 = fs.readFileSync;
    (fs as Record<string, unknown>).readFileSync = (目标: unknown, ...余: unknown[]) => {
      if (String(目标) === 沙箱.文件) throw Object.assign(new Error('busy'), { code: 'EBUSY' });
      return (原读 as (...参数: unknown[]) => unknown)(目标, ...余);
    };
    try {
      const 告警: 告警条目[] = [];
      const 存储 = 开存储(沙箱.文件, 告警);
      assert.equal(存储.读取(), null);
      const 写 = await 存储.写入({ 记住账号: true });
      assert.equal(写.已写入, false);
      assert.equal(写.原因, '读取失败');
      assert.ok(告警.some(项 => 项.码 === '登录文件读取失败拒绝写入' && 项.级别 === 'error'));
    } finally {
      (fs as Record<string, unknown>).readFileSync = 原读;
    }
    assert.equal(读有令牌(沙箱.文件), true);
    assert.equal(读键(沙箱.文件), '令牌');
  } finally {
    沙箱.清理();
  }
});

test('登录存储_损坏修复先写临时再替换_替换失败不丢原文件', () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 原文 = JSON.stringify({ 令牌: 'TOKEN-GOOD', 记住账号: 'bad' });
    fs.writeFileSync(沙箱.文件, 原文, 'utf8');
    const 原移 = fs.renameSync;
    (fs as Record<string, unknown>).renameSync = () => { throw Object.assign(new Error('磁盘满'), { code: 'ENOSPC' }); };
    try {
      const 告警: 告警条目[] = [];
      const 存储 = 开存储(沙箱.文件, 告警);
      assert.deepEqual(存储.读取(), { 令牌: 'TOKEN-GOOD' });
      assert.ok(告警.some(项 => 项.码 === '登录文件修复失败' && 项.细节.阶段 === '替换' && 项.级别 === 'error'));
    } finally {
      (fs as Record<string, unknown>).renameSync = 原移;
    }
    assert.equal(fs.readFileSync(沙箱.文件, 'utf8'), 原文);
    assert.deepEqual(开存储(沙箱.文件).读取(), { 令牌: 'TOKEN-GOOD' });
  } finally {
    沙箱.清理();
  }
});

test('登录存储_只读备份不被覆盖_修复仍替换规范文件', () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(`${沙箱.文件}.bak`, '旧备份', 'utf8');
    fs.chmodSync(`${沙箱.文件}.bak`, 0o444);
    fs.writeFileSync(沙箱.文件, JSON.stringify({ 令牌: 'T-2', 自动登录: 'bad' }), 'utf8');
    const 告警: 告警条目[] = [];
    assert.deepEqual(开存储(沙箱.文件, 告警).读取(), { 令牌: 'T-2' });
    assert.equal(fs.readFileSync(`${沙箱.文件}.bak`, 'utf8'), '旧备份');
    assert.ok(告警.some(项 => 项.码 === '登录文件备份失败'));
    assert.deepEqual(JSON.parse(fs.readFileSync(沙箱.文件, 'utf8')), { 令牌: 'T-2' });
  } finally {
    沙箱.清理();
  }
});

test('登录存储_BOM可读_非UTF8备份告警且不静默', () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(沙箱.文件, `\uFEFF${JSON.stringify({ 令牌: 'TOKEN-BOM', 记住账号: true })}`, 'utf8');
    assert.deepEqual(开存储(沙箱.文件).读取(), { 令牌: 'TOKEN-BOM', 记住账号: true });
    assert.equal(fs.existsSync(`${沙箱.文件}.bak`), false);
  } finally {
    沙箱.清理();
  }
  const 第二 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(第二.文件, Buffer.concat([Buffer.from('{"'), Buffer.from([0xC1, 0xEE, 0xC5, 0xC6]), Buffer.from('":"TOKEN-GBK"}')]));
    const 告警: 告警条目[] = [];
    assert.equal(开存储(第二.文件, 告警).读取(), null);
    assert.equal(fs.existsSync(`${第二.文件}.bak`), true);
    assert.equal(告警[0]?.码, '登录文件损坏');
  } finally {
    第二.清理();
  }
});

test('登录存储_未勾自动登录不落令牌_勾选才落', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 存储 = 开存储(沙箱.文件);
    await 存储.写入({ 令牌: 'TOKEN-SESSION', 自动登录: false, 记住账号: true });
    assert.equal(存储.读取()?.令牌, 'TOKEN-SESSION');
    assert.equal(fs.existsSync(沙箱.文件), true);
    assert.equal(读键(沙箱.文件), '令牌,刷新令牌,刷新令牌ID,自动登录,记住账号');
    assert.equal(读有令牌(沙箱.文件), false);
    assert.equal(开存储(沙箱.文件).读取()?.令牌, '');
    assert.equal(开存储(沙箱.文件).读取()?.记住账号, true);

    await 存储.写入({ 令牌: 'TOKEN-PERSIST', 自动登录: true });
    assert.equal(读有令牌(沙箱.文件), true);
    assert.equal(开存储(沙箱.文件).读取()?.令牌, 'TOKEN-PERSIST');
  } finally {
    沙箱.清理();
  }
});

test('登录存储_等值写入不落盘_空补丁不写盘', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 存储 = 开存储(沙箱.文件);
    await 存储.写入({ 令牌: 'TOKEN-NOOP', 记住账号: true });
    const 原开 = fs.openSync;
    let 次数 = 0;
    (fs as Record<string, unknown>).openSync = (...参数: unknown[]) => { 次数 += 1; return (原开 as (...值: unknown[]) => number)(...参数); };
    try {
      const 等值 = await 存储.写入({ 记住账号: true });
      assert.equal(等值.已写入, false);
      assert.equal(等值.原因, '无变化');
      assert.equal(次数, 0);
      const 空 = await 存储.写入({});
      assert.equal(空.已写入, false);
      assert.equal(空.原因, '无变化');
      assert.equal(次数, 0);
    } finally {
      (fs as Record<string, unknown>).openSync = 原开;
    }
  } finally {
    沙箱.清理();
  }
});

test('登录存储_补丁类型错不落脏值_令牌null不清空', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 告警: 告警条目[] = [];
    const 存储 = 开存储(沙箱.文件, 告警);
    const 结果 = await 存储.写入({ 令牌: 123 });
    assert.equal(结果.已写入, false);
    assert.equal(结果.原因, '空补丁');
    assert.equal(fs.existsSync(沙箱.文件), false);
    assert.equal(告警[0]?.码, '登录补丁字段无效');
    assert.equal(告警[0]?.细节.字段, '令牌');
    const 非对象 = await 存储.写入('字符串');
    assert.equal(非对象.已写入, false);
    assert.equal(非对象.原因, '补丁无效');
    assert.equal(告警[1]?.码, '登录补丁无效');

    await 存储.写入({ 令牌: 'TOKEN-KEEP' });
    const 清空 = await 存储.写入({ 令牌: null });
    assert.equal(清空.已写入, false);
    assert.equal(存储.读取()?.令牌, 'TOKEN-KEEP');
  } finally {
    沙箱.清理();
  }
});

test('登录存储_清除只清令牌与自动登录_账号选项保留', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 存储 = 开存储(沙箱.文件);
    await 存储.写入({ 令牌: 'TOKEN-B', 刷新令牌: 'R-B', 刷新令牌ID: 'I-B', 记住账号: true, 记住密码: true, 自动登录: true, 记住的账号: { 区号: '86', 本地号: '13800138000' } });
    const 结果 = await 存储.清除();
    assert.equal(结果.已写入, true);
    assert.deepEqual(存储.读取(), { 令牌: '', 刷新令牌: '', 刷新令牌ID: '', 自动登录: false, 记住账号: true, 记住密码: false, 记住的账号: { 区号: '86', 本地号: '13800138000' } });
    assert.deepEqual(JSON.parse(fs.readFileSync(沙箱.文件, 'utf8')), 存储.读取());
  } finally {
    沙箱.清理();
  }
});

test('登录存储_清除写失败改删文件_并清掉备份', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(沙箱.文件, JSON.stringify({ 令牌: 'TOKEN-A', 自动登录: true }), 'utf8');
    fs.writeFileSync(`${沙箱.文件}.bak`, JSON.stringify({ 令牌: 'TOKEN-BAK' }), 'utf8');
    fs.chmodSync(沙箱.文件, 0o444);
    const 告警: 告警条目[] = [];
    const 存储 = 开存储(沙箱.文件, 告警);
    const 结果 = await 存储.清除();
    assert.equal(结果.已写入, true);
    assert.equal(结果.原因, '已删除');
    assert.equal(fs.existsSync(沙箱.文件), false);
    assert.equal(fs.existsSync(`${沙箱.文件}.bak`), false);
    assert.equal(存储.读取()?.令牌, '');
    assert.equal(读有令牌(沙箱.文件), false);
  } finally {
    沙箱.清理();
  }
});

test('登录存储_清除删与改名都失败_明确上报且不影响内存', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(沙箱.文件, JSON.stringify({ 令牌: 'TOKEN-LOCKED' }), 'utf8');
    fs.chmodSync(沙箱.文件, 0o444);
    const 原删 = fs.rmSync;
    const 原移 = fs.renameSync;
    (fs as Record<string, unknown>).rmSync = (目标: unknown, ...余: unknown[]) => {
      if (String(目标) === 沙箱.文件) throw Object.assign(new Error('locked'), { code: 'EBUSY' });
      return (原删 as (...参数: unknown[]) => unknown)(目标, ...余);
    };
    (fs as Record<string, unknown>).renameSync = (甲: unknown, 乙: unknown, ...余: unknown[]) => {
      if (String(甲) === 沙箱.文件) throw Object.assign(new Error('locked'), { code: 'EBUSY' });
      return (原移 as (...参数: unknown[]) => unknown)(甲, 乙, ...余);
    };
    try {
      const 告警: 告警条目[] = [];
      const 存储 = 开存储(沙箱.文件, 告警);
      const 结果 = await 存储.清除();
      assert.equal(结果.已写入, false);
      assert.equal(结果.原因, '清除失败');
      assert.equal(存储.读取()?.令牌, 'TOKEN-LOCKED');
      assert.ok(告警.some(项 => 项.码 === '登录清除失败' && 项.级别 === 'error'));
    } finally {
      (fs as Record<string, unknown>).rmSync = 原删;
      (fs as Record<string, unknown>).renameSync = 原移;
    }
    assert.equal(读有令牌(沙箱.文件), true);
    fs.chmodSync(沙箱.文件, 0o666);
  } finally {
    沙箱.清理();
  }
});

test('登录存储_重启后账号与令牌都还在', async () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    const 首次 = 开存储(沙箱.文件);
    await 首次.写入({ 令牌: 'TOKEN-C', 刷新令牌: 'R-C', 刷新令牌ID: 'I-C', 记住账号: true, 记住密码: true, 自动登录: true, 记住的账号: { 区号: '86', 本地号: '13800138000' } });
    const 重启 = 开存储(沙箱.文件).读取();
    assert.ok(重启);
    assert.deepEqual(Object.keys(重启).sort(), ['令牌', '刷新令牌ID', '刷新令牌', '记住密码', '记住账号', '记住的账号', '自动登录'].sort());
    assert.equal(重启.令牌, 'TOKEN-C');
    assert.deepEqual(重启.记住的账号, { 区号: '86', 本地号: '13800138000' });
  } finally {
    沙箱.清理();
  }
});

test('登录存储_遗留临时文件在首次读取时被清扫', () => {
  const 沙箱 = 临时目录('gta6-登录-');
  try {
    fs.writeFileSync(`${沙箱.文件}.999.tmp`, JSON.stringify({ 令牌: 'TOKEN-TMP' }), 'utf8');
    开存储(沙箱.文件).读取();
    assert.equal(fs.existsSync(`${沙箱.文件}.999.tmp`), false);
  } finally {
    沙箱.清理();
  }
});

test('登录存储_主进程与预加载只走这一份存储', () => {
  const 主进程 = fs.readFileSync(`${项目根}desktop/主进程.cjs`, 'utf8');
  const 预加载 = fs.readFileSync(`${项目根}desktop/预加载.cjs`, 'utf8');
  assert.ok(主进程.includes("require('./登录存储.cjs')"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:登录:读取'"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:登录:保存'"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:登录:清除'"));
  assert.ok(主进程.includes('GTA6_DESKTOP_LOGIN'));
  assert.ok(主进程.includes('登录读取异常'));
  assert.ok(主进程.includes("级别 === 'error' ? console.error : console.warn"));
  assert.ok(主进程.includes('--gta6-登录路径='));
  assert.ok(预加载.includes("require('./登录存储.cjs')"));
  assert.ok(预加载.includes('读快照(登录路径)'));
  assert.ok(预加载.includes("ipcRenderer.invoke('gta6:登录:读取')"));
  assert.ok(预加载.includes("ipcRenderer.invoke('gta6:登录:保存'"));
  assert.ok(预加载.includes('登录读取失败'));
  assert.ok(!预加载.includes('sendSync'));
  assert.ok(!预加载.includes("require('node:fs')"));
});

test('登录存储_跨端字段契约与上限一致', () => {
  const 桌面 = fs.readFileSync(`${项目根}desktop/登录存储.cjs`, 'utf8');
  const 客户端 = fs.readFileSync(`${项目根}client/ui/账号数据.ts`, 'utf8');
  for (const 片段 of ['令牌', '刷新令牌', '刷新令牌ID', '自动登录', '记住账号', '记住密码', '记住的账号', '4096', '^\\d{1,4}$', '^\\d{1,20}$']) {
    assert.ok(桌面.includes(片段), `桌面缺少契约片段 ${片段}`);
    assert.ok(客户端.includes(片段), `客户端缺少契约片段 ${片段}`);
  }
});
