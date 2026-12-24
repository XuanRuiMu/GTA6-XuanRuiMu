import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 界面层级, 游戏浮层上限, 面板层下限, 面板层, 游戏浮层 } from '../../shared/domain/界面层级.js';

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');

const 取层 = (文本: string, 标记: string): number => {
  const 序号 = 文本.indexOf(标记);
  assert.ok(序号 >= 0, `找不到 ${标记}`);
  const 段 = 文本.slice(序号, 序号 + 400);
  const 匹配 = 段.match(/z-?[iI]ndex:\s*'?(\d+)/);
  assert.ok(匹配, `${标记} 附近没有 z-index`);
  return Number(匹配![1]);
};

test('阶梯：经济 58 → 储物 59 → 飘字/死亡/任务失败 60 → 暂停 62 → 教程 66 → 入口 70 → 认证 75 → 置顶设置 88 → 闸门 90 → 加载 100 → 置顶齿轮 130', () => {
  const 阶梯 = ['经济面板', '载具储物', '世界飘字', '暂停菜单', '设置与教程', '入口', '认证', '置顶设置面板', '竖屏闸门', '加载', '置顶齿轮'] as const;
  for (let 序 = 1; 序 < 阶梯.length; 序 += 1) {
    assert.ok(界面层级[阶梯[序 - 1]] <= 界面层级[阶梯[序]], `${阶梯[序 - 1]} 没有低于 ${阶梯[序]}`);
  }
  assert.deepEqual([界面层级.世界飘字, 界面层级.死亡屏, 界面层级.任务失败], [60, 60, 60]);
  assert.equal(界面层级.经济面板, 58);
  assert.equal(界面层级.载具储物, 59);
  assert.equal(界面层级.世界飘字, 60);
  assert.equal(界面层级.死亡屏, 60);
  assert.equal(界面层级.任务失败, 60);
  assert.equal(界面层级.暂停菜单, 62);
  assert.equal(界面层级.设置与教程, 66);
  assert.equal(界面层级.置顶设置面板, 88);
  assert.equal(界面层级.竖屏闸门, 90);
  assert.equal(界面层级.加载, 100);
  assert.equal(界面层级.置顶齿轮, 130);
});

test('任何面板打开时游戏浮层都在它下面', () => {
  for (const 面板 of 面板层) {
    assert.ok(界面层级[面板] >= 面板层下限, `${面板} ${界面层级[面板]} 低于面板层下限 ${面板层下限}`);
    for (const 浮层 of 游戏浮层) {
      assert.ok(界面层级[面板] > 界面层级[浮层], `${面板} ${界面层级[面板]} 没有压过 ${浮层} ${界面层级[浮层]}`);
    }
  }
});

test('游戏浮层全部不高于上限', () => {
  for (const 浮层 of 游戏浮层) assert.ok(界面层级[浮层] <= 游戏浮层上限, `${浮层} ${界面层级[浮层]} 超过上限 ${游戏浮层上限}`);
});

test('世界飘字与载具提示的内联层级跟表一致', () => {
  assert.equal(取层(读('client/world/js/世界飘字.js'), 'zIndex:'), 界面层级.世界飘字);
  const 载具层们 = [...读('client/world/js/载具储物.js').matchAll(/zIndex:\s*'(\d+)'/g)].map(项 => Number(项[1]));
  assert.deepEqual(载具层们, [界面层级.载具储物, 界面层级.载具储物]);
});

test('样式表实测层级跟表一致，且都压过游戏浮层', () => {
  const 实测 = [
    ['client/ui/gameplay.css', '.economy-panel', 界面层级.经济面板],
    ['client/ui/实机HUD.css', '.death-screen', 界面层级.死亡屏],
    ['client/ui/实机HUD.css', '.mission-failed', 界面层级.任务失败],
    ['client/ui/实机HUD.css', '#pause-panel', 界面层级.暂停菜单],
    ['client/ui/设置与引导.css', '.settings-panel', 界面层级.置顶设置面板],
    ['client/ui/设置与引导.css', '.tutorial-panel', 界面层级.设置与教程],
    ['client/ui/入口.css', '.置顶设置齿轮', 界面层级.置顶齿轮],
    ['client/ui/入口.css', '#entry-screen', 界面层级.入口],
    ['client/ui/认证卡片.css', 'z-index', 界面层级.认证],
    ['client/ui/基础样式.css', '#touch-portrait-gate', 界面层级.竖屏闸门],
    ['client/ui/基础样式.css', '#loading-overlay', 界面层级.加载]
  ] as const;
  for (const [文件, 选择器, 期望] of 实测) {
    const 层 = 取层(读(文件), 选择器);
    assert.equal(层, 期望, `${选择器} 实际 ${层}，表里 ${期望}`);
  }
  for (const 面板 of ['暂停菜单', '设置与教程', '入口', '认证', '竖屏闸门', '加载'] as const) {
    for (const 浮层 of ['顶右组', '通知条', '飘屏提示', '玩家状态', '玩法卡片', '经济面板', '载具储物', '世界飘字', '死亡屏', '任务失败'] as const) {
      assert.ok(界面层级[面板] > 界面层级[浮层], `${面板} 没有压过 ${浮层}`);
    }
  }
});

test('竖屏闸门覆盖层不改层级且走令牌', () => {
  const 入口样式 = 读('client/ui/入口.css');
  const 闸门规则 = [...入口样式.matchAll(/([^{}]*#touch-portrait-gate[^{}]*)\{([^{}]*)\}/g)];
  assert.ok(闸门规则.length >= 2, `入口.css 必须有竖屏闸门覆盖规则，实际 ${闸门规则.length} 条`);
  for (const 匹 of 闸门规则) {
    assert.ok(匹[2].includes('var(--外观-'), `${匹[1].trim()} 必须走外观令牌`);
    assert.equal(/z-index\s*:/.test(匹[2]), false, `${匹[1].trim()} 不得改 z-index，层级 90 由基础规则保持`);
  }
  assert.equal(取层(读('client/ui/基础样式.css'), '#touch-portrait-gate'), 界面层级.竖屏闸门);
});

test('认证层压住入口层且打开认证时入口层保持可见', () => {
  const 认证层 = 取层(读('client/ui/认证卡片.css'), 'z-index');
  const 入口层 = 取层(读('client/ui/入口.css'), '#entry-screen');
  assert.ok(认证层 > 入口层, `认证层 ${认证层} 必须压住入口层 ${入口层}`);
  const 账号 = 读('client/ui/账号界面.ts');
  const 冻结段 = 账号.slice(账号.indexOf('function 冻结入口'), 账号.indexOf('function 隐藏入口'));
  assert.ok(!冻结段.includes("'hidden'"), '打开认证不许把入口层藏掉，背景要透出');
});
