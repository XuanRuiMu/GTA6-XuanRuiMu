import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { 追踪, 无进展超时, 归一无进展秒 } from '../../scripts/载具取证.mjs';

type 点 = { x: number; y: number; z: number };

type 追踪诊断 = {
  触发: string;
  无进展秒数: number;
  位置: 点 | null;
  目标: { x: number; z: number };
  速度: number | null;
  被夹持: boolean;
  日志文件: string;
  诊断文件: string;
};

type 追踪结果 = {
  到达: boolean;
  卡死: boolean;
  距离: number | null;
  步: number;
  帧: number;
  诊断: 追踪诊断 | null;
  诊断文件: string | null;
  日志: string;
};

type 假页 = { evaluate: (...参数: unknown[]) => Promise<unknown>; waitForTimeout: (毫秒: number) => Promise<void> };

const 追踪测 = (页: 假页, 目标: { x: number; z: number }, 段名: string, 无进展秒数 = 8) =>
  追踪(页, 1, 目标, 'swim', 1.9, 40, null, { 段名, 无进展秒数 }) as Promise<追踪结果>;

function 造状态(位置: 点, 控制位置: 点) {
  return {
    自己: { id: 'p', position: { ...位置 }, vehicleId: null, vehicleSeat: null, 本地模式: 'sprint' },
    玩家: [],
    实体: [],
    游戏状态: 'on_foot',
    高度读数: null,
    高度带隐藏: true,
    坐标文本: '',
    提示: '',
    控制模式: 'sprint',
    控制位置: { ...控制位置 }
  };
}

function 造页(每步: () => { 位置: 点; 控制位置: 点 }): 假页 {
  return {
    evaluate: async (...参数: unknown[]) => {
      if (参数.length > 1) return true;
      const 步 = 每步();
      return 造状态(步.位置, 步.控制位置);
    },
    waitForTimeout: (毫秒: number) => new Promise(完成 => setTimeout(完成, 毫秒))
  };
}

test('追踪_原地被夹持超时判定为失败并留下诊断与日志', async () => {
  let 控步 = 0;
  const 页 = 造页(() => {
    控步 += 1;
    return { 位置: { x: 0, y: 1, z: 0 }, 控制位置: { x: 控步 * 0.3, y: 1, z: 0 } };
  });
  const 起 = Date.now();
  const 结果 = await 追踪测(页, { x: 500, z: 0 }, '卡死构造位移停滞', 4);
  const 用时 = Date.now() - 起;
  assert.equal(结果.到达, false, '原地不动不得判到达');
  assert.equal(结果.卡死, true, '原地不动必须判卡死');
  const 诊断 = 结果.诊断;
  assert.ok(诊断, '卡死必须写出诊断');
  assert.equal(诊断.触发, '位移停滞');
  assert.equal(诊断.无进展秒数, 4, '无进展秒数必须写进诊断');
  assert.ok(用时 < 30000, `必须在 30 秒内判定失败，实测 ${用时} 毫秒`);
  assert.deepEqual(诊断.位置, { x: 0, y: 1, z: 0 }, '诊断必须写清当前位置');
  assert.deepEqual(诊断.目标, { x: 500, z: 0 }, '诊断必须写清目标位置');
  assert.ok(Number.isFinite(诊断.速度), '诊断必须写清当步速度');
  assert.equal(诊断.被夹持, true, '控制位置在动而服务端位置不动属于被夹持');
  assert.ok(existsSync(String(结果.诊断文件)), `缺诊断文件 ${String(结果.诊断文件)}`);
  const 诊断文 = JSON.parse(readFileSync(String(结果.诊断文件), 'utf8'));
  assert.equal(诊断文.触发, '位移停滞');
  assert.ok(existsSync(结果.日志), `缺日志文件 ${结果.日志}`);
  const 日志 = readFileSync(结果.日志, 'utf8').trim().split('\n');
  assert.ok(日志.length >= 2, `日志至少要有开始行与判定行，实测 ${日志.length} 行`);
  assert.ok(日志[0].includes('开始 段=卡死构造位移停滞'), `首行要记录起点参数，实测 ${日志[0]}`);
  assert.ok(日志.some(行 => 行.includes('步=') && 行.includes('夹持=')), '日志要按间隔记录关键状态');
});

test('追踪_绕圈不缩小距离同样判定为失败', async () => {
  let 角 = 0;
  const 页 = 造页(() => {
    角 += 0.01;
    const 位置 = { x: 100 + 100 * Math.cos(角), y: 1, z: 100 * Math.sin(角) };
    return { 位置, 控制位置: 位置 };
  });
  const 起 = Date.now();
  const 结果 = await 追踪测(页, { x: 100, z: 0 }, '卡死构造距离不缩', 4);
  const 用时 = Date.now() - 起;
  assert.equal(结果.卡死, true, '距离不再缩小必须判卡死');
  assert.equal(结果.诊断?.触发, '距离不再缩小');
  assert.equal(结果.诊断?.被夹持, false, '位置在变不得判被夹持');
  assert.ok(用时 < 30000, `必须在 30 秒内判定失败，实测 ${用时} 毫秒`);
});

test('追踪_正常靠近不受无进展判定影响', async () => {
  let x = 0;
  const 页 = 造页(() => {
    x = Math.min(30, x + 2);
    return { 位置: { x, y: 1, z: 0 }, 控制位置: { x, y: 1, z: 0 } };
  });
  const 结果 = await 追踪测(页, { x: 30, z: 0 }, '正常靠近');
  assert.equal(结果.到达, true, '正常靠近必须判到达');
  assert.equal(结果.卡死, false);
  assert.equal(结果.距离, 0);
  assert.equal(结果.诊断, null);
});

test('追踪_状态读取挂死不拖住脚本', async () => {
  let 次 = 0;
  const 页: 假页 = {
    evaluate: async (...参数: unknown[]) => {
      if (参数.length > 1) return true;
      次 += 1;
      if (次 > 1) return new Promise(() => {});
      return 造状态({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 });
    },
    waitForTimeout: (毫秒: number) => new Promise(完成 => setTimeout(完成, 毫秒))
  };
  const 起 = Date.now();
  const 结果 = await 追踪测(页, { x: 500, z: 0 }, '卡死构造读状态挂死', 4);
  const 用时 = Date.now() - 起;
  assert.equal(结果.卡死, true);
  assert.equal(结果.诊断?.触发, '状态读取超时');
  assert.ok(用时 < 30000, `读取挂死也必须在 30 秒内判定失败，实测 ${用时} 毫秒`);
});

test('追踪_无进展秒数落在 3 到 60 秒之间', () => {
  assert.equal(归一无进展秒(0), 无进展超时.最小秒);
  assert.equal(归一无进展秒(999), 无进展超时.最大秒);
  assert.equal(归一无进展秒('abc'), 无进展超时.默认秒);
  assert.equal(归一无进展秒(undefined), 无进展超时.默认秒);
  assert.equal(归一无进展秒(12), 12);
  assert.equal(无进展超时.最小秒, 3);
  assert.equal(无进展超时.最大秒, 60);
});
