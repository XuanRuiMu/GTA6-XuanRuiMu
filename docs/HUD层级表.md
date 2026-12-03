# HUD 与面板层级表

一份数：从 1 往上单调整数，中间留空不重排。表在 `shared/domain/界面层级.ts`，用例在 `tests/engineering/界面层级.test.ts`（阶梯递增、面板压浮层、浮层上限、内联层级、样式表实测层级五条）。

| 层 | 谁 | 出处 |
| --- | --- | --- |
| 12 | 顶右组（金钱/通缉/小地图）、坐标 | `client/ui/入口.css` |
| 14 | 通知条 `#hud-notice`、任务目标、抢劫 HUD、玩法 HUD、抢劫过场 | `client/ui/实机HUD.css`、`gameplay.css` |
| 15 | 飘屏提示 `#game-toast` | `client/ui/gameplay.css` |
| 22 | 玩家状态 | `client/ui/实机HUD.css` |
| 23 | 玩法卡片浮层 | `client/ui/玩法样式.ts` 内联 |
| 58 | 经济面板 `.economy-panel` | `client/ui/gameplay.css` |
| 59 | 载具储物提示与面板 | `client/world/js/载具储物.js` 内联 |
| 60 | 世界飘字 `#world-float-layer*`、死亡屏 `.death-screen`、任务失败 `.mission-failed` | `client/world/js/世界飘字.js` 内联、`client/ui/实机HUD.css` |
| 62 | 暂停菜单 `#pause-panel` | `client/ui/实机HUD.css` |
| 66 | 设置面板 `.settings-panel`、教程 `.tutorial-panel` | `client/ui/设置与引导.css`（CAPY-30 实测数） |
| 70 | 登录入口 `#entry-screen` | `client/ui/入口.css` |
| 75 | 认证卡片 `#auth-screen` | `client/ui/认证卡片.css` |
| 90 | 竖屏闸门 `#touch-portrait-gate` | `client/styles/css/style.css` |
| 100 | 加载层 `#loading-overlay` | `client/styles/css/style.css` |
| 120 | 故障注入徽章 `#fault-injection-badge` | `client/world/js/资产容错.js` 内联 |

## 两条硬规矩

1. **游戏浮层一律不高于 60，面板一律不低于 62**。任何面板（暂停 62 / 设置 66 / 入口 70 / 认证 75 / 竖屏闸门 90 / 加载 100）打开时，经济面板 58、载具储物 59、世界飘字 60、死亡屏与任务失败 60 的 computed `z-index` 都必须低于它——不靠 `display:none` 藏提示条，否则排队中的提示会丢。用例 `任何面板打开时游戏浮层都在它下面` 锁死这条。
2. **整屏层严格递增**：入口 70 < 认证 75 < 竖屏闸门 90 < 加载 100。竖屏闸门压住认证与入口，加载压住一切。

## 这一版的结论

「伤员被抬上救护车」压到设置面板上，根因不是飘字写错了数，而是**面板当时只有 48**——飘字 60 站得比面板高。CAPY-30 把设置面板抬到 66 之后，飘字 60 / 储物 59 / 经济 58 这条既有阶梯自然就压在面板下面了，所以**飘字与储物这两个数一个都没改**，我不拿「把飘字压到 30」冒充修好。

实测（1440×900，设置打开时触发「伤员被抬上救护车」）：设置面板 **66**、飘字层 **60**、通知条 **14**，面板中部 200×120 区域提示出现前后像素差 **0 / 24000**，`elementFromPoint` 命中 `settings-panel`。
