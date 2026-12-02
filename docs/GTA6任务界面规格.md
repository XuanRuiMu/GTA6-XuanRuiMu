# GTA6 任务界面规格（2026-12-02 联网调查）

调查人：CAPY-7。纯研究，只新建这一份文档，未改代码、未改现有文档、未跑门禁、未起服务、未提交 git。
目的：为任务简报 / 完成 / 失败 / 目标 HUD / 任务日志 / 字幕六个界面找可核验的 GTA6 规格，并给出本项目落地方案。

## 零、来源等级与统计

| 等级 | 含义 |
|---|---|
| **A 一手** | Rockstar 官方页面，或 Rockstar 开发者本人的公开发言（含其访谈中引用的游戏元素）。 |
| **B 二手实机** | 媒体/玩家自己从 PS5 / Xbox 截的图或上手稿，且文中说明是自己采集。 |
| **C 低可信** | 内容农场、聚合站、AI 生成站；只当线索，**细节一律不采信**。 |
| **未找到** | 本轮确实搜过但没有任何可用来源，明写查询词与打开过的页面。 |

统计：六个界面里 **A 级 0 个画面**（一手只到「设置项文字」与「开发者说法」）、**B 级 4 个**（失败、目标 HUD、日志/菜单、字幕）、**只有间接证据 1 个**（完成）、**未找到 1 个**（接任务前的独立简报页）。

**先说一件必须说清的事**：`开发文档/GTA6游戏图片/` 里那三张（30-皮卡后斗储物与任务目标、35-日落海岸驾驶任务字幕、5-夜间郊区住宅双行字幕）本轮**没能读取像素**。`read` 在本线路对图片只返回文件元数据，然后附一句 `this route does not support image tool results`；换模型（含多模态线路）复测同样被拒，这是工具线路层面的限制。所以本文件**不给这三张图的画面描述、不给百分比、不给取色**——编一份看起来很像的描述比不给更糟。替代路径写在第八节。

## 一、本地三张图：能确认与不能确认的

能确认（文件系统层面，已实测）：

- `30-皮卡后斗储物与任务目标.png`：177,774 字节，实际内容是 JPEG。
- `35-日落海岸驾驶任务字幕.jpg`：81,601 字节，JPEG。
- `5-夜间郊区住宅双行字幕.png`：106,993 字节，实际内容是 JPEG。

不能确认：画面里的文案、元素位置、字号、配色、图标。**本轮一律不写**，等第八节的办法补。

## 二、任务简报界面（接任务之前）

**结论：本轮未找到「独立的任务简报页」实机证据。** GTA6 的任务入口看起来不是一张全屏简报，而是「地图/Index 上的任务标记 + 任务卡 + 开始提示」。三条证据指向同一个形状：

| 规格 | 内容 | 等级 | 来源 |
|---|---|---|---|
| 任务入口位置 | 地图（触控板打开）上显示已发现的任务/机会；Index 侧栏里 `Story`（日记图标）集中列全部任务，另有一组 `Optional` 可随时做 | B | [GamesRadar：GTA 6 Index](https://www.gamesradar.com/games/grand-theft-auto/gta-6-index-how-to-find-your-missions-objectives/) |
| 任务卡元素 | 任务开始时地图上出现任务卡：**联系人头像在名字旁边**、一行目标、可勾选的「可选目标」（例：从拖车里找回现金） | B | [GTA6 Fans：launch screenshots](https://gta6fans.net/gta-6/news/gta-6-launch-screenshots-first-look/) |
| 任务名提示 | HUD 设置 `Mission Update` 原文：*"Displays the mission name when you start a new task and a confirmation check when it's completed."* —— 任务名是「开始新任务时」以 HUD 通知出现，不是先弹简报页 | B | [Leonida Notebook：UI/ HUD settings](https://leonidanotebook.com/guides/gta-6-ui-hud-settings/) |
| 目标召回 | 玩家忘记目标时按 D-pad Down 让 HUD 与当前目标重新出现 | B | [Six Star Intel：controls](https://sixstarintel.com/guides/gta-6-controls-whats-new) |

**未找到的部分**：包含「任务名 + 发布者 + 目标列表 + 地图预览 + 开始按钮」的整页简报。搜过的词：`GTA 6 mission briefing screen`、`GTA 6 mission card contact portrait UI screenshot`、`GTA 6 Index story tab`。打开过 GamesRadar、GTA6 Fans、Six Star Intel、Leonida Notebook、Six.mics UI art 目录，均无整页简报。

## 三、任务完成界面

**结论：本轮没有找到 GTA6「Mission Passed」全屏结算页的实机证据，而且有反向证据——GTA6 取消了 GTA5 的任务金牌与任务回放。**

| 规格 | 内容 | 等级 | 来源 |
|---|---|---|---|
| 无金牌 / 无评分 | GTA6 **没有**任务金牌（金/银/铜）目标，也不是任务回放菜单；挑战是独立系统 | B（PowerPyx 专门页面）+ B（Engadget 报道） | [PowerPyx](https://www.powerpyx.com/gta-6-are-there-mission-gold-medals/)、[Engadget](https://www.engadget.com/2321965/you-wont-find-this-fan-favorite-feature-in-gta-6/)、[GameLuster](https://gameluster.com/gta-6-mission-replay-medals-removed/) |
| 完成反馈的形态（推断） | 完成时是 HUD 通知里的一次「打勾」+ 奖励 ticker，而不是全屏大字。依据：`Mission Update` 设置原文（见上）+ 传统 Wasted 界面仍保留的开发者说法（下条），但**没有一张完成画面的实机证据** | 推断，标注为推断 | 同上 |
| 传统视觉签名仍在 | Rockstar 艺术副总裁 Stuart Petri 原话把「iconic Pricedown font、familiar minimap、wanted stars、unmistakable Wasted screen」列为延续的视觉签名 | A（开发者引述） | [Creative Bloq 访谈](https://www.creativebloq.com/news/how-gta-6s-interface-kept-the-classic-pricedown-font-but-still-managed-to-feel-modern) |

**未找到的部分**：完成页的元素、奖励金额的呈现位置、是否有完成时间/评价。搜过的词：`GTA 6 mission passed screen`、`"GTA 6" "mission complete" OR "mission passed" screen what it shows cash`、`GTA 6 mission end "Mission Passed" overlay photo PS5`。打开过 GTA Wiki（Missions 页只写了系列通用描述）、Instagram/Facebook 的整活视频、Etsy 的「GTA 6 HUD overlay pack」（这是自制素材，不能当证据）。

## 四、任务失败界面

**结论：有二手实机证据，而且细节足够落地：整屏变红 + 居中大白「Failed」+ 冻结失败瞬间，随后给重试/跳过/重开/退出。**

| 规格 | 内容 | 等级 | 来源 |
|---|---|---|---|
| 失败瞬间 | 画面整体转红，「Failed」以**大号白字**出现在**画面中央**，定格在失败那一刻；作者当次是车落水导致失败 | B（自采 PS5 截图） | [Neon Atlas：Mission Failed](https://neonatlasguide.com/gameplay/gta-6-mission-failed/) |
| 失败后的选项 | `Retry Checkpoint`（回到最近检查点）、`Restart Mission`（从任务开头重来）、`Quit Mission`（放弃回自由模式）；**同一段反复失败后**才追加 `Skip Checkpoint` | B | [Dot Esports](https://dotesports.com/gta/guides/gta-6-pause-retry-cancel-mission)、[Beebom](https://beebom.com/gta-6-cancel-or-restart-mission/) |
| 选项排布 | 在暂停菜单里时：**当前章节与任务名出现在屏幕右侧**，三个选项列在其下方 | B | [Dot Esports](https://dotesports.com/gta/guides/gta-6-pause-retry-cancel-mission) |
| 任务中不能存盘 | 任务进行中无法保存，因此无法靠读档改结果 | B | [Dot Esports](https://dotesports.com/gta/guides/gta-6-pause-retry-cancel-mission) |

## 五、目标 HUD（屏幕上的当前目标）

**结论：有设置层的一手/准一手证据（Rockstar 支持页 + 一份逐行抄录的设置稿），但**目标的屏幕位置与字号本轮未找到**。**

| 规格 | 内容 | 等级 | 来源 |
|---|---|---|---|
| 目标开关 | UI → HUD Notifications → `Objective`，默认 On，原文：*"Displays your current objective on the HUD. Can be recalled by pressing D-pad Down"* | B（逐行抄录，有截图；Xbox Series S 自采） | [Leonida Notebook](https://leonidanotebook.com/guides/gta-6-ui-hud-settings/) |
| 任务名/完成勾 | `Mission Update`：开始新任务时显示任务名，完成时显示确认勾 | B | 同上 |
| 世界内目标标记 | `In-World Markers` 有 `Objectives` 档：**只为任务目标与手动设置的目的地**显示标记；按住 Reveal HUD 可召回 | B | [GTA VI Wiki：HUD and Map Settings](https://gta.mtwildwood.net/settings/hud-and-map/) |
| 导航 | 小地图有转弯指示（GPS turn indicator），设置可只在高速、或全部道路显示 | B | 同上 |
| HUD 会自己隐藏 | 原文标题即「The HUD hides itself」：多数条子平时不显示，按 D-pad 才召回 | B | [Six Star Intel](https://sixstarintel.com/guides/gta-6-controls-whats-new) |
| HUD 随相机变化 + 单键召回 | Rockstar 艺术副总裁：「它需要的时候在，不干扰」「按一个键拿到你要的，然后回到游戏它就消失」；HUD 会随相机选择变化 | A | [Creative Bloq](https://www.creativebloq.com/news/how-gta-6s-interface-kept-the-classic-pricedown-font-but-still-managed-to-feel-modern) |
| 定位辅助 | `Focus`（L3 + R3）帮助找目标 | B | [Six Star Intel](https://sixstarintel.com/guides/gta-6-controls-whats-new) |

**未找到的部分**：目标文字在屏幕上的确切位置、字号、是否带距离数字、是否带勾选样式。搜过的词：`GTA 6 objective HUD mission text screenshot`、`GTA 6 HUD layout objective text position top right money minimal`。打开过的页面里，能确认的只有「可开关、可召回、默认开」，位置类信息全部缺失。

## 六、任务日志 / 暂停菜单

**结论：GTA6 把「任务列表」放在 Index（地图侧栏）而不是暂停菜单；暂停菜单是六个功能页。**

| 规格 | 内容 | 等级 | 来源 |
|---|---|---|---|
| Index 入口与分栏 | 按 D-pad Right 打开 Index，共九类：Personal（箭头牌）、**Story（日记图标）= 全部任务**、Robberies（钱袋）、Activities（哑铃）、Exploration（放大镜）、Vehicles（车）、Weapons（枪）、Style（衣服）、Food（刀叉）；Story 下分主线与 `Optional` 两组 | B | [GamesRadar](https://www.gamesradar.com/games/grand-theft-auto/gta-6-index-how-to-find-your-missions-objectives/) |
| 暂停菜单 | Map、Game、Store、Help、Photo Studio、Settings 六项；粉色描边 VI 在上，纵向菜单，图标 + 文字，选中项是宽的半透明高亮条，插画背景仍可见 | B（自采 PS5 截图，ViceManual）+ B（截图逐张解读） | [ViceManual](https://vicemanual.com/gta-6-screenshots)、[UX News](https://ux-news.com/gta-vi-ui-screenshots-navigation-feedback/) |
| 任务中暂停 | 右侧出现任务面板：章节 + 任务名 + 重试/重开/退出 | B | [Dot Esports](https://dotesports.com/guides/gta-6-pause-retry-cancel-mission) |
| 不能回放已完成任务 | 完成的主线任务无法从菜单重放，只能读早期手动存档 | B | [GameSpot](https://www.gamespot.com/articles/can-you-replay-missions-in-gta-6/) |
| 进度通知 | `Progress Notifications` 覆盖收藏、挑战、新发现地点/任务；其中 `Basketball` 一条是「在新地点第一次投进篮筐时提示」 | B | [Leonida Notebook](https://leonidanotebook.com/guides/gta-6-ui-hud-settings/) |
| 另有 Progress 菜单 | 设置原文提到通知会跟踪「Progress 菜单」里的更新（收藏、挑战、新地点/任务），说明另有一个进度页；它具体挂在哪一层、是否含任务进度，本轮未确认 | B（原文）+ 未确认 | 同上 |

## 七、字幕样式

**结论：字幕的「设置规格」有硬证据（四件套 + 默认值），「屏幕位置与字号比例」本轮未找到。**

| 规格 | 内容 | 等级 | 来源 |
|---|---|---|---|
| 显示时机 | `Subtitles`：Off / **Mission Only（默认）** / On；Mission Only = 只在剧情与玩法关键台词显示 | B | [Leonida Notebook](https://leonidanotebook.com/guides/gta-6-ui-hud-settings/)、[GTA VI Wiki](https://gta.mtwildwood.net/settings/subtitles-and-accessibility/) |
| 大小 | `Size`：Small（默认）/ Medium / Large 三档 | B | 同上 |
| 说话人名 | `Speaker Names`：默认 Off，可开，用于标明说话人（含镜头外语音） | B + A（支持页确认有这项） | 同上、[Rockstar 支持页](https://support.rockstargames.com/articles/5g5CmDTne3WcpK7nsWsMR8/grand-theft-auto-vi-accessibility-features) |
| 背景 | `Background`：Off（默认，无底）/ Transparent（半透明）/ Solid（不透明） | B | 同上 |
| 无障碍 | 文本大小可在整块 HUD 与 UI 上调整；HUD 尺寸（小地图、图标、世界内标记）可调；字幕/闭路字幕的字号与背景可调 | A | [Rockstar 支持页](https://support.rockstargames.com/articles/5g5CmDTne3WcpK7nsWsMR8/grand-theft-auto-vi-accessibility-features) |
| 位置 | **未找到**。唯一提到位置的一篇是剪辑站的文章，它自己写的是「如果 GTA VI 保持 GTA V 的位置（底部居中）」，属推测，不采信 | C | [cut.pro](https://cut.pro/en/blog/gta-6-captions-clip-gameplay-2026) |

## 八、字体与配色（跨界面）

| 项 | 内容 | 等级 | 来源 |
|---|---|---|---|
| 字体 | Rockstar UI 团队保留 **Pricedown** 作为 HUD 与 logo 字体，整体「更锐利、更克制」 | A | [Creative Bloq](https://www.creativebloq.com/news/how-gta-6s-interface-kept-the-classic-pricedown-font-but-still-managed-to-feel-modern) |
| 字体（社区整理） | 社区帖子称标题用自绘 `GTA Art Deco Condensed`、正文用 `GTA Art Deco`、HUD/logo 用 Pricedown。该帖我这侧 403 打不开，无法核对，只当线索 | C | [r/GTAVI](https://www.reddit.com/r/GTAVI/comments/1y529c7/all_the_fonts_used_in_gta_6/) |
| 地图配色 | 暗紫地图 + 青色路线，左侧窄分类栏，选中项给描述/分类/距离 | B | [UX News](https://ux-news.com/gta-vi-ui-screenshots-navigation-feedback/) |
| 菜单配色 | 粉色描边 VI、白色文字、宽的半透明高亮条 | B | 同上 |
| 默认 HUD 基调 | 「小地图、克制的警察评级、小号状态条」 | A | [Creative Bloq](https://www.creativebloq.com/news/how-gta-6s-interface-kept-the-classic-pricedown-font-but-still-managed-to-feel-modern) |

## 九、本项目落地方案

### 9.1 现有锚点（从代码里量出来的，不是估的）

| 元素 | 位置/尺寸 | 出处 |
|---|---|---|
| 玩家状态条（生命/护甲/专注） | `position: fixed`，`top: clamp(18px, 2.6vh, 32px)`，`left: clamp(18px, 1.6vw, 34px)` | `client/ui/实机HUD.css:198`（`.player-status`） |
| 金钱/通缉/武器 | `fixed`，`top: clamp(16px, 2.4vh, 30px)`，`right: clamp(18px, 1.6vw, 34px)`，右对齐 | `client/ui/实机HUD.css:239`（`.wanted-hud`） |
| 雷达 | 宽 `clamp(230px, 16vw, 330px)`、高 `clamp(132px, 15.2vh, 184px)`；圆形档 `clamp(148px, 17.6vh, 208px)` | `client/ui/实机HUD.css:80`、`:93` |
| 世界提示条 | `fixed`，底部 `clamp(88px, 13vh, 150px)`，居中，最大宽 `min(640px, 100vw−36px)`，19px Barlow Condensed 700 | `client/ui/gameplay.css:101`（`.world-hint`） |
| 过场字幕层 | `fixed`，`bottom: 13vh`，宽 `min(760px, 92vw)`，居中，`text-align: center` | `client/ui/gameplay.css:153`（`.heist-cinematic-caption`） |
| 任务目标小字（任务面板内） | 11px、青色 `#8fffd7`、上方 1px 分隔线 | `client/ui/gameplay.css:53`（`.mission-objective`） |

字体沿用项目现有的 `'Barlow Condensed', Impact, sans-serif`（Pricedown 没有可分发授权，不引入）。

### 9.2 目标 HUD（有来源的还原 + 我定的部分）

- **位置（我定）**：右上 `.wanted-hud` 正下方，间隔 8px（`top: calc(clamp(16px,2.4vh,30px) + 88px)`），右对齐，最大宽 `min(420px, 34vw)`。理由：GTA6 的目标默认开、可召回，而项目右上已有金钱与武器，竖排延长比再开一个新角更省版面。
- **内容（有来源）**：第一行任务名（`Mission Update` 语义），第二行当前目标，第三行可选目标（`可选 1/2`）。字号 15px / 13px / 12px，颜色 `#fff` + `text-shadow: 0 2px 3px rgba(0,0,0,.8)`（沿用 `.wanted-hud` 的手法）；可选目标用 `#8fffd7` 与任务面板一致。
- **行为（有来源 + 我定）**：默认常显；按 `Tab`（项目现有「显示/隐藏 HUD」键位之外的备选，落地时确认）召回 6 秒；切换目标时 `opacity` 0→1 250ms。
- **无来源说明**：位置、召回键与 6 秒时长都是我定的，GTA6 的实际位置本轮未找到。

### 9.3 任务完成（按「无全屏结算」的推断落地）

- 不做全屏 `MISSION PASSED`。完成时：目标区第三行替换为「✓ 任务名」，保留 2.5 秒后淡出；金钱数字做一次 1.2 秒的 `+$X` 上浮（复用现有 ticker 位）。
- 不给金牌/评分（有来源：GTA6 无任务金牌）。
- 如果后续确认 GTA6 确实有全屏结算，再补一个：屏幕下方 18% 高度处、字号 `clamp(48px, 9vh, 110px)`、金色 `#ffd34e`、2px 暗棕描边、淡入 400ms / 停留 1.6s / 淡出 500ms——这一段明确标为**无来源的备选设计**。

### 9.4 任务失败（有来源，照做）

- 覆盖层：`fixed inset:0`，背景 `rgba(140, 12, 18, .55)`，250ms 渐入，先定格 1.2 秒（保留失败那一帧可见）。
- 居中文字：`FAILED`，`font: 800 clamp(64px, 12vh, 140px)/1 'Barlow Condensed', Impact`，白色，`text-shadow: 0 4px 18px rgba(0,0,0,.85), 0 0 2px #7a0d12`。
- 选项（竖排、居中、按钮宽 `min(360px, 60vw)`、间距 10px）：`重试检查点` / `重开任务` / `退出任务`；同一检查点失败 3 次后插入 `跳过检查点`（有来源：反复失败才出现）。
- 键盘：↑↓ 选择，Enter 确认，Esc 取消（回到暂停）。
- 暂停菜单里的等价入口：沿用右侧任务面板，显示「章节 · 任务名」+ 同样四个选项（有来源：右侧任务名 + 三选项）。

### 9.5 任务日志 / 简报（把 Index 的语义搬进现有暂停菜单）

- 暂停菜单新增第 7 项「任务」，页面两栏：左列任务列表（每项：40px 圆形联系人头像、任务名 15px、目标 11px 青色，复用 `.mission-objective`），右列详情（任务名、发布者、目标清单可勾选、可选目标、地图缩略 220×160、「开始」按钮）。
- 大地图左侧竖排分类若扩展到 GTA6 的九类，优先补 `任务`（现有五类已有任务筛选，只需提到第一组）。
- 已完成任务不可回放（有来源），因此列表里已完成项只显示「已完成 · 奖励 $X」，不给「重玩」。

### 9.6 字幕

- 复用 `.heist-cinematic-caption` 的定位（底部 13vh、居中、宽 min(760px, 92vw)），字号 `clamp(18px, 2.4vh, 28px)`、行高 1.35、白色、无底默认。
- 按 GTA6 的设置语义在设置页给三项：显示时机（关 / 仅任务 / 全部，默认「仅任务」）、大小（小/中/大，默认小）、背景（关 / 半透明 / 实心，默认关）、说话人名（默认关）。
- 位置说明：底部居中这一点在 GTA6 上**未确认**，沿用项目现有过场字幕层是工程选择，不是还原。

### 9.7 优先级

1. 失败覆盖层（证据最硬、影响最大，玩家每天都会遇到）。
2. 目标 HUD 三行（有设置语义支撑，位置自定）。
3. 暂停菜单「任务」页 + 简报详情（复用现有面板，成本低）。
4. 字幕设置四项（设置页加行即可）。
5. 完成反馈的 HUD 版（最便宜），全屏版等有证据再说。

## 十、本轮搜过但没找到的（如实记录）

| 想找的 | 结果 | 搜过的词 | 打开过 |
|---|---|---|---|
| 接任务前的完整简报页 | 未找到 | `GTA 6 mission briefing screen`、`GTA 6 mission card contact portrait UI screenshot` | GamesRadar、GTA6 Fans、Six Star Intel、Leonida Notebook、Six.mics UI art |
| Mission Passed 全屏结算实机 | 未找到（且 GTA6 取消金牌/回放） | `GTA 6 mission passed screen`、`"GTA 6" "mission complete" OR "mission passed" screen what it shows cash`、`GTA 6 mission end "Mission Passed" overlay photo PS5` | GTA Wiki、PowerPyx、Engadget、GameLuster、Etsy/Instagram（自制素材） |
| 目标文字的确切屏幕位置与字号 | 未找到 | `GTA 6 objective HUD mission text screenshot`、`GTA 6 HUD layout objective text position top right money minimal` | Leonida Notebook、GTA VI Wiki、UX News、Beebom |
| 字幕的屏幕位置与字号比例 | 未找到（只有推测） | `GTA 6 subtitles style trailer`、`GTA 6 subtitles bottom center speaker names on screen screenshot` | cut.pro（明确是推测）、mtwildwood、Leonida Notebook |
| 官方 UI 截图页 | 找到但只有无 HUD 的宣传图 | `Rockstar Newswire Grand Theft Auto VI screenshots official` | [Rockstar Launch Gallery](https://www.rockstargames.com/VI/launch-gallery)、[官方截图页](https://www.rockstargames.com/VI/media/screenshots) |

## 十一、待补：三张本地实机图怎么读

1. 最省事：把这三张图直接作为消息附件贴进对话（而不是给路径），多模态线路就能真看。
2. 或者在这台机器上跑一个只读取色的脚本（Python/PIL 或 sharp），量出字幕块的 bbox、字号高度、主色；语义（哪段是任务目标）仍需人判。
3. 或者人工口述一遍文案与版式，我按原文整理，不脑补。

在此之前，本文件对这三张图一个字都不描述。
