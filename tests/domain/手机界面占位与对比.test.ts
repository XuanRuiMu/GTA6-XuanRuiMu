import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 图片数据可用, 应用品牌表, 相册容量, 规整相册 } from '../../client/gameplay/手机数据.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string) => readFileSync(`${项目根}${路径}`, 'utf8');

function 规则(样式: string, 选择器: string): string {
  const 起 = 样式.indexOf(`${选择器} {`);
  assert.notEqual(起, -1, `缺少选择器：${选择器}`);
  return 样式.slice(起, 样式.indexOf('}', 起) + 1);
}

function 亮度(颜色: string): number {
  const 值 = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(颜色);
  assert.ok(值, `无法解析颜色：${颜色}`);
  const 通道 = [值[1], 值[2], 值[3]].map(文本 => {
    const 归一 = Number(文本) / 255;
    return 归一 <= .03928 ? 归一 / 12.92 : ((归一 + .055) / 1.055) ** 2.4;
  });
  return 通道[0] * .2126 + 通道[1] * .7152 + 通道[2] * .0722;
}

function 对比度(前景: string, 背景: string): number {
  const 甲 = 亮度(前景);
  const 乙 = 亮度(背景);
  return (Math.max(甲, 乙) + .05) / (Math.min(甲, 乙) + .05);
}

test('相册占位_伪图像数据不进原生图', () => {
  assert.equal(图片数据可用('data:image/jpeg;base64,' + 'A'.repeat(500)), false);
  assert.equal(图片数据可用('data:image/jpeg;base64,/9j/4AAQSkZJRg'), true);
  assert.equal(图片数据可用(''), false);
  assert.equal(图片数据可用(null), false);
  const 条目 = Array.from({ length: 40 }, (_, 序号) => ({
    id: `占位-${序号}`,
    image: 'data:image/jpeg;base64,' + 'A'.repeat(500),
    createdAt: Date.now() - 序号 * 1000,
    title: '手机.木兰纪元',
    地点键: '地点.海滨'
  }));
  const 规整 = 规整相册(条目);
  assert.equal(规整.length, 相册容量);
  assert.ok(规整.every(项 => !图片数据可用(项.image)));
});

test('相册渲染_图像先占位后解码且不留原生裂图与alt', () => {
  const 源码 = 读('client/gameplay/手机系统.ts');
  const 起 = 源码.indexOf('function 建相册图像');
  assert.notEqual(起, -1);
  const 段 = 源码.slice(起, 源码.indexOf('\nfunction 建铃铛图标', 起));
  assert.ok(段.includes("建节点('div', `phone-photo-media"));
  assert.ok(段.includes('框.appendChild(建照片占位(照片))'));
  assert.ok(段.includes("图.alt = ''"), '图像不得携带玩家可见 alt');
  assert.ok(段.includes("图.addEventListener('error', () => { 图.remove(); })"), '解码失败必须移除图像保留占位');
  assert.ok(段.includes("框.classList.add('phone-photo-loaded')"));
  assert.ok(!段.includes("图.alt = 取文本"), '占位文字不得作为 alt 裸露');
  assert.ok(!源码.includes("缩略.alt ="), '相册缩略图不得回退原生 alt');
  const 泡起 = 源码.indexOf('建相册图像(照片, \'phone-bubble-photo\')');
  assert.notEqual(泡起, -1, '短信照片也必须走占位包装');
  assert.ok(!源码.includes("图.className = 'phone-bubble-photo'"));
});

test('相册渲染_满格时每格都有占位或图像', () => {
  const 源码 = 读('client/gameplay/手机系统.ts');
  const 相册起 = 源码.indexOf('private 渲染相册(');
  const 段 = 源码.slice(相册起, 源码.indexOf('private 删除照片', 相册起));
  assert.ok(段.includes('for (let 序号 = 0; 序号 < 相册容量; 序号++)'), '满格也必须铺满全部格位');
  assert.ok(段.includes('const 缩略 = 建相册图像(照片, \'\')'), '每个缩略图都走占位包装');
  assert.ok(段.includes("拍.disabled = !有画布 || 已满"));
});

test('相册样式_图像未解码前不可见且占位可辨', () => {
  const 样式 = 读('client/ui/手机界面.css');
  const 媒体 = 规则(样式, '.phone-photo-media img');
  assert.match(媒体, /opacity:\s*0;/);
  const 加载 = 规则(样式, '.phone-photo-media.phone-photo-loaded img');
  assert.match(加载, /opacity:\s*1;/);
  const 占位 = 规则(样式, '.phone-photo-placeholder');
  assert.match(占位, /background-image:\s*repeating-linear-gradient/);
  assert.match(占位, /aspect-ratio:\s*16 \/ 10;/);
});

test('品牌标题_字距不挤压且允许换行', () => {
  const 样式 = 读('client/ui/手机界面.css');
  const 标题 = 规则(样式, '#phone-title');
  const 字距 = /letter-spacing:\s*(-?[\d.]+)em/.exec(标题);
  assert.ok(字距);
  assert.ok(Number(字距[1]) >= 0, '字距不得为负');
  assert.match(标题, /overflow-wrap:\s*anywhere/);
  assert.match(标题, /line-height:/);
  const 基础 = 读('client/ui/gameplay.css');
  assert.match(基础, /\.phone-shell h2 \{[^}]*letter-spacing:\s*-\.05em[^}]*\}/, '基础样式仍含负字距，覆盖必须保留');
});

test('钱包分层_粉色卡面文字对比达标', () => {
  const 样式 = 读('client/ui/手机界面.css');
  const 余额卡 = 规则(样式, '.phone-bank-assets .phone-bank-asset dd');
  assert.match(余额卡, /color:\s*var\(--外观-面-01\)/);
  const 待领卡 = 规则(样式, '.phone-bank-asset.pending dd');
  assert.match(待领卡, /color:\s*var\(--外观-面-01\)/);
  const 旧白字 = 对比度('rgb(255, 255, 255)', 'rgb(255, 117, 191)');
  const 新墨字 = 对比度('rgb(16, 24, 32)', 'rgb(255, 117, 191)');
  assert.ok(旧白字 < 4.5, `修前白字对比度过低：${旧白字.toFixed(2)}`);
  assert.ok(新墨字 >= 4.5, `修后墨字对比度不足：${新墨字.toFixed(2)}`);
});

test('相册格位_点亮与空位可区分', () => {
  const 样式 = 读('client/ui/手机界面.css');
  const 点亮 = 规则(样式, ".phone-album-slot[aria-current='true']");
  assert.match(点亮, /background:\s*var\(--外观-字-114\)/);
  const 空位 = 规则(样式, '.phone-album-slot');
  assert.match(空位, /background:\s*var\(--外观-面-180\)/);
});

test('品牌图标_纯矩形剪影不出白块', () => {
  for (const 编号 of ['bank', 'mail', 'camera']) {
    const 品牌 = 应用品牌表.find(项 => 项.编号 === 编号);
    assert.ok(品牌, 编号);
    assert.equal(品牌.图标.形态, '线框', `${编号} 必须是线框，剪影纯矩形会显示成白块`);
  }
  assert.ok(应用品牌表.some(项 => 项.图标.形态 === '剪影'));
  assert.ok(应用品牌表.some(项 => 项.图标.形态 === '线框'));
});
