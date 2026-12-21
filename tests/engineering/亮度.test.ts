import { test } from 'node:test';
import assert from 'node:assert/strict';

class 假存储 {
  private readonly 数据 = new Map<string, string>();
  getItem(键: string): string | null { return this.数据.get(键) ?? null; }
  setItem(键: string, 值: string): void { this.数据.set(键, String(值)); }
  removeItem(键: string): void { this.数据.delete(键); }
  清空(): void { this.数据.clear(); }
  键集(): string[] { return [...this.数据.keys()]; }
}

const 本地存储 = new 假存储();
Object.defineProperty(globalThis, 'localStorage', { value: 本地存储, configurable: true, writable: true });

const 亮度属性 = new Map<string, string>();
const 亮度样式 = new Map<string, string>();
const 根节点 = {
  getAttribute: (名: string): string | null => 亮度属性.get(名) ?? null,
  setAttribute: (名: string, 值: string): void => { 亮度属性.set(名, String(值)); },
  removeAttribute: (名: string): void => { 亮度属性.delete(名); },
  hasAttribute: (名: string): boolean => 亮度属性.has(名),
  style: {
    getPropertyValue: (名: string): string => 亮度样式.get(名) ?? '',
    setProperty: (名: string, 值: string): void => { 亮度样式.set(名, String(值)); },
    removeProperty: (名: string): void => { 亮度样式.delete(名); }
  }
} as unknown as HTMLElement;
Object.defineProperty(globalThis, 'document', { value: { documentElement: 根节点 }, configurable: true, writable: true });

const 设置 = await import('../../client/ui/设置数据.js');
const 键 = 'leonida.brightness';

test('亮度默认_键缺失时读出默认50_不许被Number(null)折成0', () => {
  本地存储.清空();
  assert.equal(设置.读取亮度(), 设置.亮度范围.默认, '缺失键必须读默认 50，而不是 Number(null)=0');
});

test('亮度默认_默认档应用后html不得挂亮度滤镜属性_系数为1', () => {
  本地存储.清空();
  const 应用 = 设置.应用亮度();
  assert.equal(应用, 设置.亮度范围.默认, '默认档应用走中性');
  assert.equal(设置.亮度系数(设置.亮度范围.默认), 1, '默认档亮度系数必须正好是 1（不压暗）');
  assert.ok(!根节点.hasAttribute('data-亮度'), `默认档不许挂 data-亮度，实测为 ${根节点.getAttribute('data-亮度')}`);
  assert.equal(根节点.style.getPropertyValue('--亮度-值'), '1');
});

test('亮度默认_空串与缺失同态_回默认50', () => {
  本地存储.setItem(键, '');
  assert.equal(设置.读取亮度(), 设置.亮度范围.默认, '空串读数必须回默认，不许被 Number("") 折成 0');
  本地存储.removeItem(键);
});

test('亮度已存值_合法值不被改写_应用亮度尊重旧值', () => {
  本地存储.setItem(键, '70');
  assert.equal(设置.读取亮度(), 70, '已存合法值必须原样读出');
  设置.应用亮度();
  assert.equal(本地存储.getItem(键), '70', '默认应用不许改写已存的合法亮度值');
  assert.equal(根节点.getAttribute('data-亮度'), '70');
  assert.equal(根节点.style.getPropertyValue('--亮度-值'), '1.16');
  本地存储.removeItem(键);
});

test('亮度滑条边界_0与100对应0.6与1.4系数', () => {
  assert.equal(设置.亮度系数(0), 0.6);
  assert.equal(设置.亮度系数(100), 1.4);
});