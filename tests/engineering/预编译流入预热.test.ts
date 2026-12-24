import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { 创建预编译调度, 读取预编译清单, 清单键 } from '../../client/world/js/预编译调度.js';
import { 建首帧预热 } from '../../client/world/js/首帧预热.js';

const 造存储 = () => {
  const 表 = new Map<string, string>();
  return { getItem: (键: string) => 表.get(键) ?? null, setItem: (键: string, 值: string) => { 表.set(键, 值); }, removeItem: (键: string) => { 表.delete(键); } };
};

const 造相机 = () => {
  const 相机 = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  相机.position.set(0, 2, 0);
  相机.lookAt(0, 2, -10);
  相机.updateMatrixWorld(true);
  return 相机;
};

const 造网格 = (名: string, z: number) => {
  const 材质 = new THREE.MeshBasicNodeMaterial();
  const 网格 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  网格.name = 名;
  网格.position.set(0, 0, z);
  return 网格;
};

test('预编译调度_流入组先隐藏再逐帧预热恢复可见', () => {
  const 场景 = new THREE.Scene();
  const 静态 = 造网格('静态', -20);
  场景.add(静态);
  场景.updateMatrixWorld(true);
  const 可见记录: string[][] = [];
  const 事件: string[] = [];
  const 渲染器 = {
    render: (场景参数: THREE.Scene) => {
      const 可见: string[] = [];
      场景参数.traverseVisible((对象) => { if ((对象 as THREE.Mesh).isMesh) 可见.push(对象.name); });
      可见记录.push(可见);
    }
  };
  const 调度 = 创建预编译调度({
    渲染器: 渲染器 as never,
    场景,
    相机: 造相机(),
    档位: 'medium',
    存储: 造存储() as never,
    签名: '测试',
    准备: () => { 事件.push('准备'); },
    恢复: () => { 事件.push('恢复'); }
  });
  调度.收集();
  const 组 = new THREE.Group();
  const 甲 = 造网格('流入甲', -30);
  const 乙 = 造网格('流入乙', -40);
  组.add(甲, 乙);
  场景.add(组);
  场景.updateMatrixWorld(true);
  可见记录.length = 0;
  assert.equal(调度.登记流入(组), 2);
  assert.equal(甲.visible, false, '新流入网格预热前必须隐藏，避免首帧同步上传');
  assert.equal(乙.visible, false);
  assert.equal(调度.流入统计.登记网格, 2);
  assert.equal(调度.流入统计.剩余, 2);
  assert.equal(调度.登记流入(组), 0, '同一组只登记一次');
  const 首片 = 调度.流入预热(5, 20);
  assert.ok(首片 >= 0);
  assert.equal(可见记录.length, 1);
  assert.deepEqual(可见记录[0], ['流入甲'], '预热渲染只暴露当前一片网格');
  assert.ok(事件.includes('准备') && 事件.includes('恢复'));
  assert.equal(调度.流入统计.完成, 1);
  assert.equal(调度.流入预热(40, 20), 0, '拥堵帧不得继续预热');
  assert.equal(调度.流入统计.完成, 1);
  assert.ok(调度.流入预热(5, 20) >= 0);
  assert.equal(甲.visible, true);
  assert.equal(乙.visible, true, '逐片预热完成后真实渲染可见');
  assert.equal(调度.流入统计.完成, 2);
  assert.equal(调度.流入统计.剩余, 0);
});

test('预编译调度_清单首屏键含首屏半径内任务', () => {
  const 场景 = new THREE.Scene();
  const 近 = 造网格('近', -30);
  const 远 = 造网格('远', -900);
  场景.add(近, 远);
  场景.updateMatrixWorld(true);
  const 存储 = 造存储();
  const 调度 = 创建预编译调度({
    渲染器: { render() {} } as never,
    场景,
    相机: 造相机(),
    档位: 'medium',
    存储: 存储 as never,
    签名: '测试'
  });
  调度.收集();
  const 清单 = 读取预编译清单(存储, 清单键('medium'), 调度.统计.签名);
  assert.ok(清单, '首次收集必须写入清单');
  assert.equal(清单!.首屏键.some((键: string) => 键.includes('|近')), true, '首屏半径内任务必须进首屏键');
  assert.equal(清单!.首屏键.some((键: string) => 键.includes('|远')), false, '远距任务不得进首屏键');
  const 首屏对象 = 调度.首屏对象();
  assert.equal(首屏对象.includes(近), true);
  assert.equal(首屏对象.includes(远), false);
  assert.equal(调度.剩余().length >= 1, true, '首屏之外的任务仍保留为后台待办');
});

test('首帧预热_对象集异步编译只暴露代表网格', async () => {
  const 事件: string[] = [];
  const 场景 = new THREE.Scene();
  const 甲 = 造网格('甲', -30);
  const 乙 = 造网格('乙', -40);
  场景.add(甲, 乙);
  场景.updateMatrixWorld(true);
  const 渲染器 = {
    compileAsync: async (场景参数: THREE.Scene) => {
      const 可见: string[] = [];
      场景参数.traverseVisible((对象) => { if ((对象 as THREE.Mesh).isMesh) 可见.push(对象.name); });
      事件.push('编译:' + 可见.join(','));
    },
    render: () => { 事件.push('默认渲染'); }
  };
  const 预热 = 建首帧预热({
    渲染器: 渲染器 as never,
    场景,
    相机: 造相机(),
    准备: () => { 事件.push('准备'); },
    恢复: () => { 事件.push('恢复'); },
    预热渲染: () => { 事件.push('管线'); },
    记录: null
  });
  预热.设置首屏对象([甲]);
  await 预热.首屏编译();
  assert.ok(事件.includes('编译:甲'), '只编译对象集内的代表网格');
  assert.equal(事件.includes('编译:甲,乙'), false);
  assert.equal(事件.includes('默认渲染'), false, '对象集路径必须走 compileAsync');
  assert.ok(事件.includes('管线'), '编译后仍走完整预热渲染');
  assert.equal(乙.visible, true, '编译后恢复原有可见性');
  assert.equal(预热.统计.对象, 1);
});

test('预编译调度_已卸载流入区块清理网格表与剩余引用', () => {
  const 场景 = new THREE.Scene();
  const 静态 = 造网格('静态', -30);
  const 远材质 = new THREE.MeshBasicNodeMaterial();
  (远材质 as unknown as { customProgramCacheKey: () => string }).customProgramCacheKey = () => '远';
  const 远 = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), 远材质);
  远.name = '远';
  远.position.set(0, 0, -900);
  场景.add(静态, 远);
  场景.updateMatrixWorld(true);
  const 调度 = 创建预编译调度({
    渲染器: { render() {} } as never,
    场景,
    相机: 造相机(),
    档位: 'medium',
    存储: 造存储() as never,
    签名: '测试'
  });
  调度.收集();
  const 组 = new THREE.Group();
  const 甲 = 造网格('卸载甲', -35);
  组.add(甲);
  场景.add(组);
  场景.updateMatrixWorld(true);
  assert.equal(调度.登记流入(组), 1);
  assert.equal(调度.网格表().includes(甲), true, '登记后网格表持有流入网格');
  assert.equal(调度.剩余().some((项: { 对象: THREE.Object3D }) => 项.对象 === 远), true, '远距任务位于剩余');
  场景.remove(组);
  const 清理前 = 调度.流入统计.清理;
  assert.equal(调度.流入预热(5, 20), 0, '已卸载区块不得触发预热渲染');
  assert.equal(调度.网格表().includes(甲), false, '已卸载区块网格必须从网格表剔除');
  assert.equal(调度.流入统计.剩余, 0);
  assert.ok(调度.流入统计.清理 > 清理前, '清理计数递增');
  场景.remove(远);
  调度.清理卸载();
  assert.equal(调度.剩余().some((项: { 对象: THREE.Object3D }) => 项.对象 === 远), false, '已卸载区块任务必须从剩余剔除');
});

test('预编译调度_持续拥堵时流入隐藏超时强制预热', async () => {
  const 场景 = new THREE.Scene();
  const 静态 = 造网格('静态', -30);
  场景.add(静态);
  场景.updateMatrixWorld(true);
  const 调度 = 创建预编译调度({
    渲染器: { render() {} } as never,
    场景,
    相机: 造相机(),
    档位: 'medium',
    存储: 造存储() as never,
    签名: '测试',
    流入隐藏上限毫秒: 30
  });
  调度.收集();
  const 组 = new THREE.Group();
  const 甲 = 造网格('流入甲', -35);
  const 乙 = 造网格('流入乙', -45);
  组.add(甲, 乙);
  场景.add(组);
  场景.updateMatrixWorld(true);
  assert.equal(调度.登记流入(组), 2);
  assert.equal(调度.流入预热(40, 20), 0, '拥堵且未超时不得预热');
  assert.equal(甲.visible, false);
  assert.equal(调度.流入统计.强制, 0);
  await new Promise((完成) => setTimeout(完成, 60));
  assert.ok(调度.流入预热(40, 20) >= 0, '超过隐藏上限后拥堵帧仍强制预热一片');
  assert.equal(调度.流入统计.完成, 1);
  assert.equal(调度.流入统计.强制, 1);
  assert.equal(甲.visible, true, '超时强制预热的网格必须恢复可见');
  await new Promise((完成) => setTimeout(完成, 60));
  assert.ok(调度.流入预热(40, 20) >= 0);
  assert.equal(调度.流入统计.完成, 2);
  assert.equal(乙.visible, true);
  assert.equal(调度.流入统计.剩余, 0);
});

test('预编译调度_剩余排空后周期清理仍剔除已卸载引用', () => {
  const 原性能 = globalThis.performance;
  let 假时 = 0;
  globalThis.performance = { now: () => 假时 } as unknown as Performance;
  try {
    const 场景 = new THREE.Scene();
    const 静态 = 造网格('静态', -30);
    const 远材质 = new THREE.MeshBasicNodeMaterial();
    (远材质 as unknown as { customProgramCacheKey: () => string }).customProgramCacheKey = () => '远';
    const 远 = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), 远材质);
    远.name = '远';
    远.position.set(0, 0, -900);
    场景.add(静态, 远);
    场景.updateMatrixWorld(true);
    const 调度 = 创建预编译调度({
      渲染器: { render() {} } as never,
      场景,
      相机: 造相机(),
      档位: 'medium',
      存储: 造存储() as never,
      签名: '测试'
    });
    调度.收集();
    const 组 = new THREE.Group();
    const 甲 = 造网格('卸载甲', -35);
    组.add(甲);
    场景.add(组);
    场景.updateMatrixWorld(true);
    assert.equal(调度.登记流入(组), 1);
    assert.equal(调度.流入预热(5, 20), 0);
    assert.equal(调度.流入统计.剩余, 0, '流入队列已排空');
    assert.equal(调度.剩余().some((项: { 对象: THREE.Object3D }) => 项.对象 === 远), true, '远距任务仍在剩余');
    场景.remove(组);
    场景.remove(远);
    假时 = 3000;
    for (let i = 0; i < 30; i += 1) {
      假时 += 200;
      调度.每帧(5, 20);
    }
    assert.equal(调度.剩余().some((项: { 对象: THREE.Object3D }) => 项.对象 === 远), false, '周期清理必须剔除已卸载剩余任务');
    assert.equal(调度.网格表().includes(甲), false, '流入队列排空后周期清理仍须剔除已卸载流入网格');
    const 组二 = new THREE.Group();
    const 乙 = 造网格('卸载乙', -36);
    组二.add(乙);
    场景.add(组二);
    场景.updateMatrixWorld(true);
    assert.equal(调度.登记流入(组二), 1);
    assert.equal(调度.流入预热(5, 20), 0);
    场景.remove(组二);
    假时 += 3000;
    for (let i = 0; i < 30; i += 1) {
      假时 += 200;
      调度.每帧(5, 20);
    }
    assert.equal(调度.剩余().length, 0, '剩余已排空');
    assert.equal(调度.网格表().includes(乙), false, '剩余为空时周期清理仍须运行');
  } finally {
    globalThis.performance = 原性能;
  }
});
