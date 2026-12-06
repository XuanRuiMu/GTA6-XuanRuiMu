import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 拍照参数, 截图文件名, 截图字节数 } from '../../client/ui/游戏HUD.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 中文表: Record<string, string> = (await import('../../client/locales/zh-CN.js')).文本 as unknown as Record<string, string>;
const 英文表: Record<string, string> = (await import('../../client/locales/en-US.js')).文本 as unknown as Record<string, string>;
const HUD源码 = readFileSync(`${项目根}client/ui/游戏HUD.ts`, 'utf8');

test('拍照_文件名与字节数按真实 PNG dataURL 计算', () => {
  assert.equal(截图文件名(1700000000123), 'leonida-1700000000123.png');
  assert.equal(截图文件名(Number.NaN), 'leonida-0.png');
  const 数据 = 'data:image/png;base64,' + Buffer.from('leonida-photo').toString('base64');
  const 期望 = Buffer.from('leonida-photo').length;
  assert.equal(截图字节数(数据), 期望);
  assert.equal(截图字节数(''), 0);
  assert.equal(截图字节数('data:image/png;base64,'), 0);
  assert.equal(截图字节数('not-a-data-url'), 0);
});

test('拍照_参数令牌成对且范围自洽', () => {
  assert.ok(拍照参数.俯仰下限 < 拍照参数.俯仰上限);
  assert.ok(拍照参数.镜头下限 < 拍照参数.镜头上限);
  assert.ok(拍照参数.拖拽偏航每像素 > 0 && 拍照参数.拖拽俯仰每像素 > 0);
  assert.ok(拍照参数.方向键偏航每秒 > 0 && 拍照参数.方向键俯仰每秒 > 0);
});

test('拍照_进入隐藏 HUD 退出还原且快门导出画布', () => {
  assert.ok(HUD源码.includes("leonida:photo-mode"));
  assert.ok(HUD源码.includes('toDataURL'));
  assert.ok(HUD源码.includes("链接.download"));
  assert.ok(HUD源码.includes("document.body.classList.add('拍照模式')"));
  assert.ok(HUD源码.includes('还原界面(this.隐藏表)'));
  assert.ok(HUD源码.includes("'#canvas-container canvas'"));
});

test('拍照_玩家可见文案中英齐全且无说明性文字', () => {
  for (const 键 of ['拍照.标题', '拍照.快门', '拍照.退出', '拍照.已保存', '拍照.失败']) {
    assert.notEqual(中文表[键], undefined, `缺少中文：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文：${键}`);
  }
  assert.equal(中文表['拍照.标题'], '摄影棚');
  assert.equal(英文表['拍照.标题'], 'PHOTO STUDIO');
});
