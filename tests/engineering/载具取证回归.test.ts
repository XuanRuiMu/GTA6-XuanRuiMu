import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import os from 'node:os';

const 证据目录 = resolve(process.env.GTA6_取证目录 || resolve(process.env.USERPROFILE || os.homedir(), '.capy/drive/captain-gta6/renders/CAPY-53'));
const 结果文件 = resolve(process.env.GTA6_取证结果 || '临时文件/载具取证/结果.json');
const 跳变判据 = 0.25;
const 画面偏移判据 = 10;

function 读JSON<T>(路径: string, 说明: string): T {
  assert.ok(existsSync(路径), `缺证据文件 ${路径}：先跑 node scripts/载具取证.mjs 再跑本回归（${说明}）`);
  return JSON.parse(readFileSync(路径, 'utf8')) as T;
}

function 取项<T extends { 名称: string }>(项们: T[], 名称: string): T {
  const 项 = 项们.find(项 => 项.名称 === 名称);
  assert.ok(项, `结果 JSON 里没有「${名称}」这一项`);
  return 项;
}

function 读CSV(名: string): Array<Record<string, string>> {
  const 路径 = resolve(证据目录, 名);
  assert.ok(existsSync(路径), `缺证据文件 ${路径}：先跑 node scripts/载具取证.mjs 再跑本回归`);
  const 行 = readFileSync(路径, 'utf8').replace(/^\ufeff/, '').split(/\r?\n/).filter(行 => 行.length > 0);
  const 头 = 行.shift()!.split(',');
  const 行们 = 行.map(文 => {
    const 格 = 文.split(',');
    const 项: Record<string, string> = {};
    头.forEach((列, 序) => { 项[列] = 格[序] ?? ''; });
    断言列对齐(名, 头, [项]);
    return 项;
  });
  return 行们;
}

function 断言列对齐(名: string, 头: string[], 行们: Array<Record<string, string>>): void {
  assert.deepEqual(Object.keys(行们[0]).length, 头.length, `${名} 表头 ${头.length} 列、数据行 ${Object.keys(行们[0]).length} 列，必须逐列相等`);
  for (const 项 of 行们) assert.equal(Object.keys(项).length, 头.length, `${名} 有数据行落列数与表头不等`);
}

function 跳变帧数(行们: Array<Record<string, string>>, 列: string): number {
  let 数 = 0;
  for (let 序 = 1; 序 < 行们.length; 序++) if (Math.abs(Number(行们[序][列]) - Number(行们[序 - 1][列])) > 跳变判据) 数 += 1;
  return 数;
}

function 最大单帧增量(行们: Array<Record<string, string>>, 列: string): number {
  let 最大 = 0;
  for (let 序 = 1; 序 < 行们.length; 序++) 最大 = Math.max(最大, Math.abs(Number(行们[序][列]) - Number(行们[序 - 1][列])));
  return 最大;
}

test('取证回归_台地断面过渡宽度实测 4.5 米、台阶高差 1.319 米', () => {
  const 断面 = 读JSON<{ 断面: Array<{ 距: number; 高: number }> }>(resolve(证据目录, 'car-ramp.json'), '断面采样');
  assert.equal(断面.断面.length, 641, '断面应按 0.25 米步长采到 641 点');
  const 高列 = 断面.断面.map(点 => 点.高);
  const 低 = Math.min(...高列);
  const 顶 = Math.max(...高列);
  assert.ok(Math.abs(低) < 1e-6, `底线高应为 0，实测 ${低}`);
  assert.ok(Math.abs(顶 - 1.3192) < 1e-3, `顶线高应为 1.3192，实测 ${顶}`);
  const 低阈 = 低 + (顶 - 低) * 0.05;
  const 高阈 = 低 + (顶 - 低) * 0.95;
  const 起 = 断面.断面.filter(点 => 点.高 <= 低阈).pop()!;
  const 止 = 断面.断面.filter(点 => 点.高 >= 高阈)[0];
  const 宽 = 止.距 - 起.距;
  assert.ok(Math.abs(宽 - 4.5) < 0.05, `过渡宽度应为 4.5 米（修前 1.0 米），实测 ${宽}`);
});

test('取证回归_上坡下坡坡顶单帧抬升低于 0.25 米且没有跳变帧', () => {
  type 坡项 = { 名称: string; 证据: Record<string, { 跳变帧: number; 最大单帧Δy: number; 相机跳变帧: number; 最大单帧Δ相机y: number; 最大速度: number }> };
  const 项们 = 读JSON<坡项[]>(结果文件, '四场景结果');
  const 高度项 = 取项(项们 as unknown as Array<{ 名称: string }>, '上坡高度跳变') as unknown as { 证据: Record<string, unknown> };
  assert.equal(高度项.证据.车体跳变帧合计, 0, '车体跳变帧合计应为 0（修前 3 帧，每帧 1.3192 米）');
  assert.equal(高度项.证据.相机跳变帧合计, 0, '相机跳变帧合计应为 0（修前 1 帧 0.3088 米）');
  assert.ok(Math.abs(Number(高度项.证据.最大单帧Δy米) - 0.1969) < 0.002, `最大单帧 Δ车体y 应为 0.1969 米，实测 ${String(高度项.证据.最大单帧Δy米)}`);
  assert.ok(Number(高度项.证据.最大单帧Δ相机y米) < 跳变判据, `最大单帧 Δ相机y 应低于 0.25 米，实测 ${String(高度项.证据.最大单帧Δ相机y米)}`);
  for (const 名 of ['car-uphill.csv', 'car-downhill.csv', 'car-crest.csv']) {
    const 行们 = 读CSV(名);
    assert.equal(跳变帧数(行们, '车体y'), 0, `${名} 车体 y 出现跳变帧`);
    const 最大 = 最大单帧增量(行们, '车体y');
    assert.ok(最大 > 0.19 && 最大 < 0.25, `${名} 单帧最大 Δ车体y 应落在 0.1969 米附近，实测 ${最大}`);
  }
});

test('取证回归_上坡 CSV 的相机y与x/z三列落在正确列位', () => {
  const 行们 = 读CSV('car-uphill.csv');
  for (const 项 of 行们) {
    const 相机y = Number(项['相机y']);
    const x = Number(项['x']);
    const z = Number(项['z']);
    assert.ok(Number.isFinite(相机y) && 相机y > 0 && 相机y < 40, `相机y 应落在 (0, 40) 米，实测 ${项['相机y']}`);
    assert.ok(Math.abs(x + 200) < 4, `断面线 x 应在 −200 附近，实测 ${项['x']}`);
    assert.ok(z > -44 && z < 124, `断面线 z 应落在 −40 到 120 米之间，实测 ${项['z']}`);
  }
});

test('取证回归_四档急转车辆画面偏移不超过 0.65 度、超阈帧为 0', () => {
  const 项们 = 读JSON<Array<{ 名称: string }>>(结果文件, '四场景结果');
  const 急转项 = 取项(项们, '高速急转视角滞后') as unknown as { 证据: { 档位: Array<{ 档位: string; 保速: number; 角速度: number; 指标: Record<string, number> }> } };
  const 期望: Record<string, { 速: number; 角速: number; 夹角: number; 偏移: number }> = {
    最高速: { 速: 36, 角速: 15, 夹角: 2.735, 偏移: 0.618 },
    中高速: { 速: 24, 角速: 22, 夹角: 3.746, 偏移: 0.629 },
    中速: { 速: 12, 角速: 45, 夹角: 7.776, 偏移: 0.64 },
    低速: { 速: 6, 角速: 85, 夹角: 19.416, 偏移: 0.646 }
  };
  assert.equal(急转项.证据.档位.length, 4, '四档都必须在场');
  for (const 档 of 急转项.证据.档位) {
    const 目标 = 期望[档.档位];
    assert.ok(目标, `多出未预期的档位 ${档.档位}`);
    assert.equal(档.保速, 目标.速, `${档.档位} 保速应为 ${目标.速} m/s`);
    assert.equal(档.角速度, 目标.角速, `${档.档位} 角速度应为 ${目标.角速}°/s`);
    assert.ok(Math.abs(Number(档.指标.最大夹角度) - 目标.夹角) < 0.01, `${档.档位} 相机偏航落后应记录为 ${目标.夹角}°，实测 ${String(档.指标.最大夹角度)}`);
    assert.ok(Math.abs(Number(档.指标.最大画面偏移度) - 目标.偏移) < 0.01, `${档.档位} 车辆画面偏移应记录为 ${目标.偏移}°，实测 ${String(档.指标.最大画面偏移度)}`);
    assert.ok(Number(档.指标.最大画面偏移度) <= 0.65, `${档.档位} 车辆画面偏移必须 ≤ 0.65°`);
    assert.equal(档.指标.画面偏移超阈帧数, 0, `${档.档位} 画面偏移超过 ${画面偏移判据}° 的帧数应为 0`);
  }
});
