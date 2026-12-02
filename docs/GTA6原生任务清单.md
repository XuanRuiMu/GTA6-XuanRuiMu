# GTA6 原生任务清单（发售版主线 · 按章节）

> 核验日期：2026-12-02（Asia/Shanghai）
> 范围：只做研究与文档，不改代码、不跑门禁、不起服务。
> 用途：给本项目的任务系统提供一份「照着就能实现」的原生任务表。

## 0. 口径与来源分级

### 0.1 主来源

本清单以 **IGN 官方 GTA 6 攻略**为主干：IGN 为每个主线任务单独建了 `*_Walkthrough` 页，页内有「Starting Objective（起始目标）」「Reward（奖励）」两张数据表，以及按目标拆分的分节步骤正文。本清单逐条读取了这些页面（103 个主线任务页，102 个成功读到正文，`Credit Check` 页本轮返回 403，只读到摘要与目录）。

- IGN 总目录：https://www.ign.com/wikis/gta-6/Walkthrough
- IGN 第 1 章：https://www.ign.com/wikis/gta-6/Chapter_1_Walkthrough_and_Guide
- IGN 第 2 章：https://www.ign.com/wikis/gta-6/Chapter_2_Walkthrough_and_Guide
- IGN 第 3 章：https://www.ign.com/wikis/gta-6/Chapter_3_Walkthrough_and_Guide
- IGN 第 4 章：https://www.ign.com/wikis/gta-6/Chapter_4_Walkthrough_and_Guide
- IGN 第 5 章：https://www.ign.com/wikis/gta-6/Chapter_5_Walkthrough_and_Guide

辅助校对（只用于交叉核对任务名与任务数，不作为步骤依据）：

- Mobalytics《All Missions & Chapters in GTA 6》https://mobalytics.gg/gamebase/guides/grand-theft-auto-6-all-missions-chapters
- Red Bull《GTA 6: Complete mission list and chapter guide》https://www.redbull.com/us-en/gta-6-complete-mission-list
- PC Gamer《Here's every GTA 6 mission and chapter》https://www.pcgamer.com/games/grand-theft-auto/gta-6-mission-list/
- GTABase《GTA 6 Missions List》https://www.gtabase.com/gta-6/missions/
- Skycoach《GTA 6 All Missions List》https://skycoach.gg/blog/gta-6/articles/all-missions-list

### 0.2 任务数口径冲突（并列保留，不合并）

| 来源 | 第 1 章 | 第 2 章 | 第 3 章 | 第 4 章 | 第 5 章 | 合计 |
| --- | --- | --- | --- | --- | --- | --- |
| IGN 攻略（本清单采用） | 23 | 18 | 27 | 27 | 8 | **103** |
| Red Bull | 22 | 11 | 26 | 25 | 7 | 91 |
| Skycoach | 22 | 11 | 26 | 25 | 7 | 91 |
| GTABase（主线 + 可选分列） | 24 | 18 | 30 | 27 | 9 | 109 主线 + 26 可选 |
| 项目旧文档《04-实测细节》 | — | — | — | — | — | 91–107（区间） |

差异原因（据各站正文）：第 2 章分歧最大，Red Bull/Skycoach 把旅馆期的若干生活任务当成「支线」，IGN 与 GTABase 计入主线；GTABase 另把部分任务算作可选。**本清单采用 IGN 的 103 条**，因为它对每条主线都有独立攻略页，能逐条给出目标与奖励。顺序也按 IGN 的 Story Recap 顺序。

### 0.3 译名

任务英文名取 IGN 页标题；中文名为本项目翻译（非官方中文名）。项目旧文档已用过的译名（如「从零开始」「野性荣耀行动」）优先沿用。

### 0.4 「失败条件」这一栏的局限

IGN 的任务页**不单列失败条件**，只在少数任务的正文里写「会失败 / 需要重来」。因此：

- 正文明确写了的，本清单照抄并注明；
- 正文没写的，一律写「未单列」，**不拿 GTA5 的通用规则冒充 GTA6**，也不自行推导。

### 0.5 地点说明

任务里的地名（Key Lento、Port Gellhorn、Vice City、Ocean Beach 等）都是 GTA6 原生地名，本项目当前是纽约底图，**没有对应坐标**。第 6 节给的是「按设施类型映射」的建议，不含坐标。

---

## 一、第 1 章 Just Like Paradise（23 个主线任务）

| # | 任务 | 中文 | 发布者 | 接取地点 |
| --- | --- | --- | --- | --- |
| 1 | Prologue | 序章 | 无（开场剧情） | 哈姆雷特惩教所 |
| 2 | Gone Fishing | 去钓鱼 | 唐尼（Donnie） | 雷奥奈达群岛近海 |
| 3 | Gear Up | 备好装备 | 布莱恩（Brian） | Key Lento · Chuck's Tackle & Shot |
| 4 | Just a Scratch | 擦伤而已 | 无（自选） | Key Lento 南部 · Coastal Auto Care |
| 5 | Lab Fees | 实验室费用 | 布莱恩 | Moonstone Boutique |
| 6 | Pipework | 管道工程 | 布莱恩 | 曼迪（Mandy）家 |
| 7 | Unwanted Attention | 不必要的关注 | 布莱恩 | Corsair Key 钓点 |
| 8 | Hey Arnold! | 嘿，阿诺德！ | 布莱恩 | Crastenburg Hotel |
| 9 | Island Dreams | 海岛梦 | 肯顿（Kenton） | Key Lento · 肯顿家 |
| 10 | Feng Shui | 风水 | 卡尔（Cal） | 杰森家 |
| 11 | Coming Home | 回家 | 剧情（接露西娅） | 哈姆雷特惩教所 |
| 12 | Clean Up After Donnie | 给唐尼善后 | 唐尼 | 哈姆雷特西南钓点 |
| 13 | Buck Me | 巴克米开户 | 露西娅（Lucia） | 附近 Fleeca 银行 |
| 14 | Down to Earth | 脚踏实地 | 布莱恩 | Brian's Marina |
| 15 | Clear Skies | 晴空 | 布莱恩 | Southwind |
| 16 | Building a Life | 建立生活 | 露西娅 | 杰森家客厅 |
| 17 | Day Release | 放风日 | 马蒂亚与凯特（Mattia & Kat） | The Rusty Anchor |
| 18 | Swamped | 陷入沼泽 | 布莱恩 | Brian's Marina |
| 19 | Don Gone | 唐尼不见了 | 布莱恩 | 唐尼的拖车 |
| 20 | Recalibration | 重新校准 | 卡尔 | 杰森家 |
| 21 | Tourist Trap | 游客陷阱 | 马蒂亚 | Key Lento · 游客中心 |
| 22 | Home Sweet Home | 温馨的家 | 剧情（露西娅回家取物） | 杰森家 |
| 23 | Discharge Time | 出院时间 | 剧情 | 医院 |

### 1.1 Prologue / 序章

- **章节/顺序**：第 1 章 · 第 1 个
- **发布者**：无（开场剧情任务）
- **接取地点**：哈姆雷特惩教所（Hamlet Correctional Facility，露西娅的牢房）
- **前置**：无
- **目标步骤**：
  1. 开场过场交代两年前杰森与露西娅的初遇；随后操作露西娅在牢房里走动。
  2. 狱警 Wilson 到牢门提人，跟着他走过走廊去会见室。
  3. 与辅导员 Stefanie Gates 对话，谈「监督释放计划」的资格。
  4. 结束后到停车场，靠近自己的车，按 △/Y 三次依次拿取（手枪、健身包等）。
- **失败条件**：未单列（纯剧情/教学段）
- **奖励**：无（IGN 面板未给值）
- **来源**：https://www.ign.com/wikis/gta-6/Prologue_Walkthrough

### 1.2 Gone Fishing / 去钓鱼

- **章节/顺序**：第 1 章 · 第 2 个
- **发布者**：唐尼（Donnie）的走私活，杰森与卡尔（Cal）执行
- **接取地点**：雷奥奈达群岛（Leonida Keys）近海，在船上开始
- **前置**：序章
- **目标步骤**：
  1. 开船靠近漂浮的可卡因砖：R2 前进、L2 减速/倒车，让卡尔把第一包捞上来。
  2. 跟随唐尼的飞机，按十字键「下」在小地图上看粉色箭头，依次捞起第 2、3 包。
  3. 开船穿过群岛与桥洞，到 Cottonmouth Lake 的房车营地外，用望远镜（L2）看唐尼与 Kingfishers 交易。
  4. 上岸潜入营地找唐尼：可蹲伏（○/B）从左侧拖车偷听，也可直接开打；强攻会有敌人增援。
  5. 到岸边涡轮旁的小屋（地图粉标）救出唐尼；可选：进拖车拿现金（屋内有人持刀伏击）。
  6. 带唐尼冲向水上飞机，起飞时引擎会受损，尽快拉高脱离。
  7. 飞回 Brian's Marina，在水面降落（L2 减速），滑行到码头。
  8. 开车送卡尔回家，再回杰森家；离开房子后到信箱领取报酬。
- **失败条件**：未单列
- **奖励**：$100–$220（按任务完成度浮动）
- **来源**：https://www.ign.com/wikis/gta-6/Gone_Fishing_Walkthrough

### 1.3 Gear Up / 备好装备

- **章节/顺序**：第 1 章 · 第 3 个
- **发布者**：布莱恩（Brian）
- **接取地点**：Key Lento 的 Chuck's Tackle & Shot（本地 Ammu-Nation，距杰森家约 0.10 英里）
- **前置**：Gone Fishing
- **目标步骤**：
  1. 走进 Chuck's Tackle & Shot，靠近收银员 Andrew。
  2. 对准 Andrew 按 △/Y 打开武器与改装菜单。
  3. 买一把长枪（正文举例：$450 的 Hawk & Little Mediator 战术步枪，或霰弹枪）。
  4. 购买后进入改装菜单，可选项改装，完成即可离开。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Gear_Up_Walkthrough

### 1.4 Just a Scratch / 擦伤而已

- **章节/顺序**：第 1 章 · 第 4 个
- **发布者**：无（自选，为露西娅出狱做准备）
- **接取地点**：Key Lento 南部「Fix Your Car」标记的 Coastal Auto Care 改装店
- **前置**：Gone Fishing
- **目标步骤**：
  1. 在地图上选「Fix Your Car」为目的地，把 Ganado 皮卡开到改装店。
  2. 缓慢驶入白色与蓝色相间的车间。
  3. 让 Joey 先修引擎，再按 L1/LB 左滑两次进入外观（Cosmetics）菜单。
  4. 选喷漆/改装，确认后离开车间。
- **失败条件**：未单列
- **奖励**：免费维修与喷漆（Jason 的 Vapid '70 Ganado）
- **来源**：https://www.ign.com/wikis/gta-6/Just_a_Scratch_Walkthrough

### 1.5 Lab Fees / 实验室费用

- **章节/顺序**：第 1 章 · 第 5 个
- **发布者**：布莱恩（收租）
- **接取地点**：Moonstone Boutique（地图「Collect Brian's Rent」标记）
- **前置**：Gear Up
- **目标步骤**：
  1. 开车到 Moonstone Boutique，进店与店员对话。
  2. 拿到后门/暗门密码 **0420**，进入店后的实验室。
  3. 处理实验室里的人与货。
  4. 把酸液搬到布莱恩的仓库（lockup，约 0.23 英里）。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Lab_Fees_Walkthrough

### 1.6 Pipework / 管道工程

- **章节/顺序**：第 1 章 · 第 6 个
- **发布者**：布莱恩（收租）
- **接取地点**：曼迪（Mandy）家，杰森家同街的蓝色房子
- **前置**：Lab Fees
- **目标步骤**：
  1. 把车停到曼迪家门口，触发她与邻居争吵的过场。
  2. 曼迪以「先修厨房水管」为条件才肯付租；进她家。
  3. 到浴室拿皮搋子，带到厨房；再用扳手反复操作修管。
  4. 修好后触发过场；门外传来撞击声，曼迪跑出去。
  5. 可选：离开时在草坪上捡曼迪扔出的雪茄盒。
- **失败条件**：未单列
- **奖励**：3 支 Macizo 雪茄
- **来源**：https://www.ign.com/wikis/gta-6/Pipework_Walkthrough

### 1.7 Unwanted Attention / 不必要的关注

- **章节/顺序**：第 1 章 · 第 7 个
- **发布者**：布莱恩
- **接取地点**：Corsair Key 北侧的钓点（卡尔在钓鱼）
- **前置**：Pipework
- **目标步骤**：
  1. 开车到 Corsair Key 找卡尔，上车同去哈姆雷特（Hamlet）。
  2. 进扣押场（Impound）找凤凰牌（Phoenix）肌肉车；用 WAiNK（十字键上）扫描定位。
  3. 到蓝色集装箱顶取断线钳（cut-off tool），开车离开时触发通缉。
  4. 甩掉警察（看地图判断追捕状态）。
  5. 把 Phoenix 开到 Pay 'n' Spray 喷漆改色。
  6. 把车送到布莱恩的车库，进办公室拿现金。
  7. 到隔壁 Big Shots（Ammu-Nation）买一套换装。
- **失败条件**：正文只写「可从最近检查点重试或整关重开」，未说明具体失败触发
- **奖励**：$200，任务中另有 $150
- **来源**：https://www.ign.com/wikis/gta-6/Unwanted_Attention_Walkthrough

### 1.8 Hey Arnold! / 嘿，阿诺德！

- **章节/顺序**：第 1 章 · 第 8 个
- **发布者**：布莱恩
- **接取地点**：Crastenburg Hotel（Key Lento 东南侧）
- **前置**：Unwanted Attention
- **目标步骤**：
  1. 开车到 Crastenburg Hotel 见布莱恩，触发过场。
  2. 按卡尔给的模糊线索找人（Arnold）。
  3. 发现 Arnold 后追他，一路追到码头尽头。
  4. 杰森自动拔枪处理 Arnold（正文给出开枪/放过的分支）。
- **失败条件**：未单列
- **奖励**：$1,200（含前面几单的欠款）
- **来源**：https://www.ign.com/wikis/gta-6/Hey_Arnold!_Walkthrough

### 1.9 Island Dreams / 海岛梦

- **章节/顺序**：第 1 章 · 第 9 个
- **发布者**：肯顿（Kenton，寻宝人）
- **接取地点**：Key Lento 的肯顿家
- **前置**：Hey Arnold!
- **目标步骤**：
  1. 到肯顿家接活：带一队单身派对客人去沉船点，做寻宝掩护。
  2. 开船带客人到沉船海域。
  3. 下水/靠近沉船，按指引找到宝物。
  4. 把客人安全带回来交差。
- **失败条件**：未单列
- **奖励**：$400
- **来源**：https://www.ign.com/wikis/gta-6/Island_Dreams_Walkthrough

### 1.10 Feng Shui / 风水

- **章节/顺序**：第 1 章 · 第 10 个
- **发布者**：卡尔
- **接取地点**：杰森家
- **前置**：Island Dreams
- **目标步骤**：
  1. 卡尔来家里串门，两人合力搬家具、调整摆放。
  2. 按提示逐件把家具移到指定位置。
  3. 摆完后触发对话，任务结束。
- **失败条件**：未单列
- **奖励**：解锁 JoySystem（IGN 面板原文）
- **来源**：https://www.ign.com/wikis/gta-6/Feng_Shui_Walkthrough

### 1.11 Coming Home / 回家

- **章节/顺序**：第 1 章 · 第 11 个
- **发布者**：剧情（接露西娅出狱）
- **接取地点**：哈姆雷特惩教所（Hamlet Correctional）
- **前置**：Feng Shui
- **目标步骤**：
  1. 在限定时间内开车到监狱接露西娅（正文提示：拖太久会影响关系）。
  2. 接到人后不去家里，改去 The Rusty Anchor 酒吧。
  3. 若之前从 Andy 处拿了换洗衣物，露西娅会带着进酒吧。
  4. 在酒吧与众人聊天、喝酒、打台球，完成两轮自由活动。
- **失败条件**：正文只写「限时任务，接人太慢会影响与露西娅的关系」，未写直接失败
- **奖励**：与露西娅的关系提升（潜力）
- **来源**：https://www.ign.com/wikis/gta-6/Coming_Home_Walkthrough

### 1.12 Clean Up After Donnie / 给唐尼善后

- **章节/顺序**：第 1 章 · 第 12 个
- **发布者**：唐尼
- **接取地点**：哈姆雷特西南、水边的钓点
- **前置**：Coming Home
- **目标步骤**：
  1. 开车到唐尼发来的坐标（哈姆雷特西南水边）。
  2. 在钓点发现包裹被人拿走，跳上码头的船追踪。
  3. 靠近小屋，看到三名 Kingfishers；可打爆红色气罐快速解决一人。
  4. 清掉敌人后爬上小屋甲板，在蓝色冷藏箱上拿到可卡因。
  5. 把货交给唐尼。
- **失败条件**：未单列
- **奖励**：解锁唐尼为销赃人（Fence）
- **来源**：https://www.ign.com/wikis/gta-6/Clean_Up_After_Donnie_Walkthrough

### 1.13 Buck Me / 巴克米开户

- **章节/顺序**：第 1 章 · 第 13 个
- **发布者**：露西娅
- **接取地点**：附近的 Fleeca 银行（ATM）
- **前置**：Coming Home
- **目标步骤**：
  1. 到 Fleeca 与露西娅碰面，用 ATM 开户。
  2. 把口袋现金存入 BuckMe 支票账户。
  3. 在 App 里选支票账户 →「Buck Yourself」，把 $100 转入家庭储蓄（Family Savings）。
  4. 完成「存 $5,000 进家庭储蓄」的长期目标追踪。
- **失败条件**：未单列
- **奖励**：与露西娅的关系提升（可能）
- **来源**：https://www.ign.com/wikis/gta-6/Buck_Me_Walkthrough

### 1.14 Down to Earth / 脚踏实地

- **章节/顺序**：第 1 章 · 第 14 个
- **发布者**：布莱恩
- **接取地点**：Brian's Marina
- **前置**：Buck Me
- **目标步骤**：
  1. 到 Brian's Marina 进屋内，卡尔在门口。
  2. 与布莱恩谈完，跟唐尼上水上飞机，飞往 Bobcat Bay。
  3. 取货后完成三处空投/交付（按地图标记逐点飞）。
  4. 交完货飞回，把露西娅送回家。
- **失败条件**：未单列
- **奖励**：$500，任务结束时把可卡因卖给唐尼另得 $800
- **来源**：https://www.ign.com/wikis/gta-6/Down_to_Earth_Walkthrough

### 1.15 Clear Skies / 晴空

- **章节/顺序**：第 1 章 · 第 15 个
- **发布者**：布莱恩
- **接取地点**：Southwind（建议开皮卡等大车前往）
- **前置**：Down to Earth
- **目标步骤**：
  1. 开车向西去 Southwind，路上会被 Kingfishers 摩托追袭，边开边清。
  2. 到 Southwind 的 tiki 酒吧找布莱恩。
  3. 飞到东南方约 2.3 英里的 Leonida Straits 上空，追上 Pete 的飞机并压到它正上方。
  4. 拦截成功后把飞机降落回场。
- **失败条件**：正文明确：唐尼的审讯不会一直持续，太久不去打断 Final Chapter 成员，唐尼会被杀、任务失败
- **奖励**：布莱恩给 $600（BuckMe）+ 唐尼给 $800（信箱）
- **来源**：https://www.ign.com/wikis/gta-6/Clear_Skies_Walkthrough

### 1.16 Building a Life / 建立生活

- **章节/顺序**：第 1 章 · 第 16 个
- **发布者**：露西娅
- **接取地点**：杰森家客厅地板
- **前置**：Clear Skies
- **目标步骤**：
  1. 坐到客厅地板上，按 △/Y 与茶几互动，和露西娅一起组装家具。
  2. 按提示上螺丝，和露西娅比谁先装完自己那一侧。
  3. 完成后播放两人日常蒙太奇，露西娅出门上班，任务结束。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Building_a_Life_Walkthrough

### 1.17 Day Release / 放风日

- **章节/顺序**：第 1 章 · 第 17 个
- **发布者**：马蒂亚与凯特（Mattia & Kat）
- **接取地点**：The Rusty Anchor（在吧台点一杯酒开始，酒免费）
- **前置**：Building a Life
- **目标步骤**：
  1. 进酒吧点酒，触发过场。
  2. 换装后操作露西娅去找马蒂亚。
  3. 场景切到 Granforma Zorrusso 超跑，开车载众人兜风。
  4. 按剧情推进完成夜晚聚会，回到住处。
- **失败条件**：未单列
- **奖励**：露西娅的墨镜（可错过）
- **来源**：https://www.ign.com/wikis/gta-6/Day_Release_Walkthrough

### 1.18 Swamped / 陷入沼泽

- **章节/顺序**：第 1 章 · 第 18 个
- **发布者**：布莱恩
- **接取地点**：Brian's Marina
- **前置**：Day Release
- **目标步骤**：
  1. 到码头见布莱恩，随即遭袭；拿武器清掉正面敌人。
  2. 与布莱恩一起去救洛里（Lori）：红皮卡上下来的三人，利用掩体打。
  3. 上直升机（操作与飞机相同）飞去救洛里。
  4. 落地后掩护、救出洛里并撤离。
- **失败条件**：未单列
- **奖励**：$1,000
- **来源**：https://www.ign.com/wikis/gta-6/Swamped_Walkthrough

### 1.19 Don Gone / 唐尼不见了

- **章节/顺序**：第 1 章 · 第 19 个
- **发布者**：布莱恩
- **接取地点**：唐尼的拖车
- **前置**：Swamped
- **目标步骤**：
  1. 按布莱恩的吩咐，把唐尼的住处布置成「收拾东西跑路」的样子。
  2. 搜刮：车后备箱有 H&L .38 左轮，浴室架上有飞行员墨镜（都可错过）。
  3. 布置完离开。
- **失败条件**：未单列
- **奖励**：$200；唐尼的飞行员墨镜、唐尼的 H&L .38 左轮（可错过）
- **来源**：https://www.ign.com/wikis/gta-6/Don_Gone_Walkthrough

### 1.20 Recalibration / 重新校准

- **章节/顺序**：第 1 章 · 第 20 个
- **发布者**：卡尔
- **接取地点**：杰森家
- **前置**：Don Gone
- **目标步骤**：
  1. 回家触发过场：露西娅担心卡尔的状态。
  2. 带卡尔去钓鱼，完成钓鱼教学（抛竿、收线、上钩判定）。
  3. 回来后烤鱼、装盘做三明治，陪卡尔吃完。
- **失败条件**：未单列
- **奖励**：钓鱼教学解锁
- **来源**：https://www.ign.com/wikis/gta-6/Recalibration_Walkthrough

### 1.21 Tourist Trap / 游客陷阱

- **章节/顺序**：第 1 章 · 第 21 个
- **发布者**：马蒂亚
- **接取地点**：Key Lento 游客中心（依时间可能在露西娅上班处或杰森家碰头）
- **前置**：Recalibration
- **目标步骤**：
  1. 与露西娅碰头后进游客中心，上二楼找储物柜。
  2. 取走柜里的东西，触发警方包围。
  3. 操作杰森边打边撤（波次由少到多），露西娅负责掩护。
  4. 杰森在桌边倒下后，切换到露西娅继续掩护。
  5. 退到船上开走，脱离包围。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Tourist_Trap_Walkthrough

### 1.22 Home Sweet Home / 温馨的家

- **章节/顺序**：第 1 章 · 第 22 个
- **发布者**：剧情（露西娅回杰森家取东西）
- **接取地点**：杰森家
- **前置**：Tourist Trap
- **目标步骤**：
  1. 操作露西娅在家打包，先给好友 Andy 打电话叫车（也可不打，自己想办法离开 Key Lento）。
  2. 收好杰森的物件（含 Andy 的夹克，可错过）。
  3. 若等 Andy：流程更长、更危险；若自行离开：路线更直接。
  4. 逃出 Key Lento，任务结束。
- **失败条件**：正文只写「第二个男人倒下后要立刻从前门跑，没时间拿赃物」，未写具体失败判定
- **奖励**：Andy 的夹克（可错过）
- **来源**：https://www.ign.com/wikis/gta-6/Home_Sweet_Home_Walkthrough

### 1.23 Discharge Time / 出院时间

- **章节/顺序**：第 1 章 · 第 23 个（章末）
- **发布者**：剧情
- **接取地点**：医院二楼（杰森术后病房）
- **前置**：Home Sweet Home
- **目标步骤**：
  1. 露西娅冲进病房，发现两名可疑男子在找杰森和包。
  2. 推着杰森撤出病房，沿走廊边打边退。
  3. 到黑暗的急诊区发生枪战，守住位置。
  4. 上救护车逃离，露西娅在车上拿到一把 SMG。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Discharge_Time_Walkthrough

---

## 二、第 2 章 Paradise Lost（18 个主线任务）

| # | 任务 | 中文 | 发布者 | 接取地点 |
| --- | --- | --- | --- | --- |
| 1 | What's in the Bag? | 袋子里是什么？ | 剧情（露西娅） | Starlet Motel 房间 |
| 2 | Overnight Charges | 过夜费 | 琳达（Linda，旅馆经理） | Starlet Motel 前台 |
| 3 | Just Moved In | 刚搬进来 | 剧情（露西娅） | Alpha 便利店 |
| 4 | Got Pills? | 有止痛药吗？ | 剧情（丹尼 → 薇琪） | Starlet Motel 8 号房 |
| 5 | Girls' Trip | 闺蜜出行 | 薇琪（Vicki） | Starlet Motel 10 号房 |
| 6 | Moses | 摩西 | 薇琪（介绍） | 摩西的修车厂 |
| 7 | Ambulance Chaser | 追救护车的人 | 剧情（可错过） | 旅馆附近 |
| 8 | New Look | 新造型 | 无（自选） | Pearl House 理发店 |
| 9 | How Do I Look? | 我看起来怎么样？ | 无（自选） | Bargain World 等服装店 |
| 10 | Play Nurse | 扮演护士 | 无（自选） | Starlet Motel 房间 |
| 11 | Behind on Payments | 拖欠付款 | 琳达 | Starlet Motel 前台 |
| 12 | Daily Driver | 日常用车 | 摩西（Moses） | 旧 Trader's Union 楼旁 |
| 13 | Slam Dunk | 灌篮 | 邓克（Dunk） | 邓克的拖车 |
| 14 | Breakfast Run | 早餐行动 | 剧情 | Hank's Waffles 及沿线店铺 |
| 15 | Coffee Break | 咖啡休息 | 剧情（露西娅） | 旅馆厨房 |
| 16 | Thrillbillies | 泥地飙车 | 怀曼（Wyman） | Thrillbilly 泥地俱乐部 |
| 17 | Afternoon Delight | 午后欢愉 | 薇琪 | Delights 夜店 |
| 18 | Checking Out | 退房 | 剧情（德雷奎恩在罪恶城） | Starlet Motel |

### 2.1 What's in the Bag? / 袋子里是什么？

- **章节/顺序**：第 2 章 · 第 1 个
- **发布者**：剧情（露西娅）
- **接取地点**：Port Gellhorn 的 Starlet Motel 房间
- **前置**：Discharge Time
- **目标步骤**：
  1. 露西娅在房间里检查那只惹祸的包：可旋转查看雕像，转到背面能读到刻字「From my collection she reminded me of someone」。
  2. 检查包里的硬盘等其他物品。
  3. 杰森睡下后，视角回到露西娅，可自由在旅馆区域活动。
  4. 按提示去见经理琳达（推荐先做「See Linda, The Manager」）。
- **失败条件**：未单列
- **奖励**：无（IGN 面板未给值）
- **来源**：https://www.ign.com/wikis/gta-6/What%27s_In_the_Bag%3F_Walkthrough

### 2.2 Overnight Charges / 过夜费

- **章节/顺序**：第 2 章 · 第 2 个
- **发布者**：琳达（Linda，Starlet Motel 经理）
- **接取地点**：Starlet Motel 前台大厅
- **前置**：What's in the Bag?
- **目标步骤**：
  1. 走进旅馆大厅找琳达；她正和 Chester 说话，见你来了就把人打发走。
  2. 问清房费欠多少；琳达要求抵押，露西娅交出项链。
  3. 离开前可顺手拿：门右侧的传单、墙上的寻人启事（解锁支线「Gellhorn's Missing Tourists」）、窗边桌上的书、大厅卫生间的收藏卡。
  4. 出办公室后解锁「Behind on Payments」欠款追踪。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Overnight_Charges_Walkthrough

### 2.3 Just Moved In / 刚搬进来

- **章节/顺序**：第 2 章 · 第 3 个
- **发布者**：剧情（露西娅）
- **接取地点**：旅馆对面的 Alpha 便利店
- **前置**：Overnight Charges（先见琳达能省钱）
- **目标步骤**：
  1. 进便利店，店里用粉色路径点标出要买的物品。
  2. 按清单逐件拿取（食物、饮水、日用品）。
  3. 结账后回旅馆房间。
  4. 与杰森对话，直接接上下一关「Got Pills?」。
- **失败条件**：未单列
- **奖励**：杰森与露西娅的关系成长
- **来源**：https://www.ign.com/wikis/gta-6/Just_Moved_In_Walkthrough

### 2.4 Got Pills? / 有止痛药吗？

- **章节/顺序**：第 2 章 · 第 4 个
- **发布者**：剧情（丹尼 → 薇琪）
- **接取地点**：Starlet Motel 8 号房（丹尼在打扫），线索指向 10 号房的薇琪
- **前置**：Just Moved In
- **目标步骤**：
  1. 进 8 号房找丹尼，他让露西娅去找 10 号房的薇琪。
  2. 在旅馆院子里可摸猫（会加专注值）。
  3. 到 10 号房敲薇琪的门，进入下一关「Girls' Trip」。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Got_Pills%3F_Walkthrough

### 2.5 Girls' Trip / 闺蜜出行

- **章节/顺序**：第 2 章 · 第 5 个
- **发布者**：薇琪（Vicki）
- **接取地点**：Starlet Motel 10 号房门口
- **前置**：Got Pills?
- **目标步骤**：
  1. 与薇琪进屋谈，她答应帮忙找止痛药。
  2. 开车带薇琪进城，路上聊各自的过去。
  3. 到 Dunk 的拖车（Delights 附近拐角）找人。
  4. 再去船厂（距拖车约 0.51 英里）。
  5. 最后到洗车店，两人继续交心，任务结束。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Girls%27_Trip_Walkthrough

### 2.6 Moses / 摩西

- **章节/顺序**：第 2 章 · 第 6 个
- **发布者**：薇琪介绍，机械师摩西（Moses）
- **接取地点**：摩西的修车厂（开一辆低调的车去）
- **前置**：Girls' Trip
- **目标步骤**：
  1. 开一辆不显眼的车到摩西的修车厂。
  2. 与摩西谈，把车交给他处理。
  3. 完成他要求的登记/喷漆流程。
- **失败条件**：未单列
- **奖励**：免费车辆登记与喷漆、升级版 WAiNK 扫描仪、Slim Jim 撬车工具、摩西成为销赃人、Scooter Bros App 解锁
- **来源**：https://www.ign.com/wikis/gta-6/Moses_Walkthrough

### 2.7 Ambulance Chaser / 追救护车的人

- **章节/顺序**：第 2 章 · 第 7 个（**可错过**）
- **发布者**：剧情
- **接取地点**：旅馆附近，之前逃出医院用的救护车停放处
- **前置**：Moses（须在 Slam Dunk 之前完成）
- **目标步骤**：
  1. 到救护车停放点，发现有人（瘾君子）开着它要走。
  2. 骑旁边留下的红色四轮摩托（Nagasaki Street Blazer）追。
  3. 追上后把救护车毁掉（多种方式）。
- **失败条件**：正文明确：本任务可错过——若在开始「Slam Dunk」前没做完，救护车会被警方发现，目标消失
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Ambulance_Chaser_Walkthrough

### 2.8 New Look / 新造型

- **章节/顺序**：第 2 章 · 第 8 个
- **发布者**：无（自选）
- **接取地点**：Pearl House 理发店（建议带约 $150）
- **前置**：Moses
- **目标步骤**：
  1. 与店员对话，选「Hair and Makeup」。
  2. 选发型（店内 9 种标准发型）、发色（6 种）、妆容。
  3. 至少换一个发型即可完成任务。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/New_Look_Walkthrough

### 2.9 How Do I Look? / 我看起来怎么样？

- **章节/顺序**：第 2 章 · 第 9 个
- **发布者**：无（自选）
- **接取地点**：Bargain World 等服装店
- **前置**：New Look
- **目标步骤**：
  1. 进任意服装店，买一件上衣 + 一条裤子/短裤。
  2. 想省钱可直接买模特身上的整套（正文举例 $46）。
  3. 换上新衣完成任务。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/How_Do_I_Look%3F_Walkthrough

### 2.10 Play Nurse / 扮演护士

- **章节/顺序**：第 2 章 · 第 10 个
- **发布者**：无（自选，照顾杰森）
- **接取地点**：Starlet Motel 房间
- **前置**：Slam Dunk 之后回旅馆触发
- **目标步骤**：
  1. 回旅馆房间触发过场，查看杰森的恢复情况。
  2. 若拖太久才回来，会播另一段露西娅状态更差的过场。
  3. 过场结束，露西娅打电话问邓克止痛药的进展。
- **失败条件**：未单列（拖太久只影响过场，不判失败）
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Play_Nurse_Walkthrough

### 2.11 Behind on Payments / 拖欠付款

- **章节/顺序**：第 2 章 · 第 11 个
- **发布者**：琳达
- **接取地点**：Starlet Motel 前台
- **前置**：Overnight Charges
- **目标步骤**：
  1. 在地图 Story 栏悬停「Behind on Payments」查看欠款。
  2. 基线租金取决于第 2 章开头的玩法：若先完成采购、由琳达在房间见面，租金为 **$1,080**。
  3. 凑钱：完成 Moses 后可扫描车辆估值卖车，是最快的来钱方式。
  4. 到前台用**现金**付清（琳达只收现金）。
  5. 付清后取回露西娅的项链。
- **失败条件**：未单列（正文提示：最迟要在去见 Dunk 找医生前付掉）
- **奖励**：露西娅的项链归还
- **来源**：https://www.ign.com/wikis/gta-6/Behind_on_Payments_Walkthrough

### 2.12 Daily Driver / 日常用车

- **章节/顺序**：第 2 章 · 第 12 个
- **发布者**：摩西
- **接取地点**：旧 Trader's Union 楼旁的院子（看起来像营地而非停车场）
- **前置**：Behind on Payments、Moses
- **目标步骤**：
  1. 按摩西给的坐标到营地，观察守卫分布。
  2. 选路线：清掉全部敌人（车况更好、卖价更高）或潜行偷车。
  3. 用 Slim Jim 开门，尽快热车（hotwire）。
  4. 快速开回摩西处；若在街上开枪会招警察。
- **失败条件**：未单列
- **奖励**：现金（按交付时车况浮动）、Port Gellhorn Station 车库、Vice City Real Estate App
- **来源**：https://www.ign.com/wikis/gta-6/Daily_Driver_Walkthrough

### 2.13 Slam Dunk / 灌篮

- **章节/顺序**：第 2 章 · 第 13 个
- **发布者**：邓克（Dunk）
- **接取地点**：邓克的拖车
- **前置**：Daily Driver
- **目标步骤**：
  1. 到拖车找邓克，他说约了医生，等到约 18:00 医生才来。
  2. 开车带邓克去码头见医生。
  3. 情况失控：更多人围上来，开车甩掉追兵（屏幕两侧出现黄光表示仍被追）。
  4. 出现「Wait for the deal」目标即甩掉了 Kolts；邓克逼医生下车。
  5. 停车接医生，完成交易拿到强效止痛药。
- **失败条件**：未单列
- **奖励**：$1,700（邓克给）；邓克成为销赃人
- **来源**：https://www.ign.com/wikis/gta-6/Slam_Dunk_Walkthrough

### 2.14 Breakfast Run / 早餐行动

- **章节/顺序**：第 2 章 · 第 14 个
- **发布者**：剧情
- **接取地点**：旅馆房间出门后，导航到 Hank's Waffles（约 0.82 英里）
- **前置**：Slam Dunk
- **目标步骤**：
  1. 进房间触发过场，杰森一天天恢复。
  2. 开车去 Hank's Waffles 吃早餐。
  3. 抢餐厅：限时 1 分钟，露西娅负责收钱。
  4. 抢酒类店：限时 35 秒。
  5. 抢二手店：换杰森动手、露西娅控场。
  6. 抢加油站：30 秒内搞定；其中一家店员掏霰弹枪，演变成枪战。
  7. 在 Watson Bay 的酒类店外被警察堵住，甩掉警察结束。
- **失败条件**：未单列
- **奖励**：现金（按各次抢劫成功情况浮动）；解锁角色切换；杰森的 Declasse Tulip
- **来源**：https://www.ign.com/wikis/gta-6/Breakfast_Run_Walkthrough

### 2.15 Coffee Break / 咖啡休息

- **章节/顺序**：第 2 章 · 第 15 个
- **发布者**：剧情（露西娅提议）
- **接取地点**：旅馆厨房
- **前置**：Breakfast Run
- **目标步骤**：
  1. 操作杰森进厨房找露西娅（路上可按住 R2 牵手）。
  2. 与怀曼说完话，进厨房商量下一步。
  3. 三选一：保龄球馆（最难）、抢当铺、泥地俱乐部（Mud Club）。
  4. 上车出发；路上杰森给罪恶城的 old friend 德雷奎恩打电话。
- **失败条件**：未单列
- **奖励**：BuckMe Silver 支票账户
- **来源**：https://www.ign.com/wikis/gta-6/Coffee_Break_Walkthrough

### 2.16 Thrillbillies / 泥地飙车

- **章节/顺序**：第 2 章 · 第 16 个
- **发布者**：怀曼（Wyman）
- **接取地点**：Thrillbilly 泥地俱乐部大门
- **前置**：Coffee Break
- **目标步骤**：
  1. 到门口，杰森给怀曼打电话；到 merch 摊位买一套装备。
  2. 见 Billy 的队伍，到 Rooster's 租越野摩托。
  3. 参加泥地赛，按赛道跑完。
  4. 按名次结算奖金。
- **失败条件**：未单列
- **奖励**：最高 $2,500（按名次）
- **来源**：https://www.ign.com/wikis/gta-6/Thrillbillies_Walkthrough

### 2.17 Afternoon Delight / 午后欢愉

- **章节/顺序**：第 2 章 · 第 17 个
- **发布者**：薇琪
- **接取地点**：Delights 夜店
- **前置**：Coffee Break
- **目标步骤**：
  1. 开车到 Delights 开始；只带一个主角，另一个会在任务开始时加入。
  2. 操作杰森沿建筑直走，翻过右侧金属围栏进后台。
  3. 遇到 Frankie 与 Mario：可选择帮忙或拒绝（影响后续剧情与收益）。
  4. 操作露西娅甩掉 Final Chapter 的摩托追兵。
  5. 到废弃碰碰车场后方见薇琪，分钱。
- **失败条件**：未单列（正文建议开打前存档，以便重选分支）
- **奖励**：帮忙/办公室路线最少 $1,800；薇琪给 $10,000
- **来源**：https://www.ign.com/wikis/gta-6/Afternoon_Delight_Walkthrough

### 2.18 Checking Out / 退房

- **章节/顺序**：第 2 章 · 第 18 个（章末）
- **发布者**：剧情（德雷奎恩在罪恶城等）
- **接取地点**：Starlet Motel
- **前置**：Afternoon Delight（另：支票账户有 $15,000 会解锁额外内容，正文未展开）
- **目标步骤**：
  1. 收拾行李，从床上拿 Moreland 850 霰弹枪。
  2. 旅馆遭袭，在厨房掩体后切换杰森/露西娅防守。
  3. 路清后跟杰森出门。
  4. 杰森在街上抢车，露西娅上车后接过步枪，甩掉摩托枪手与警察。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Checking_Out_Walkthrough

---

## 三、第 3 章 Tits Ass Drug Money（27 个主线任务）

> IGN 的章节标题原文为「Tits Ass Drugs Money」（页面标题）/「Tits Ass Drug Money」（目录），两个写法都出现过，此处保留目录写法。

| # | 任务 | 中文 | 发布者 | 接取地点 |
| --- | --- | --- | --- | --- |
| 1 | Welcome to Vice City | 欢迎来到罪恶城 | 德雷奎恩（Dre'Quan） | Jack of Hearts 夜店 |
| 2 | Dealer's Choice | 毒贩的选择 | 德雷奎恩 / 布比（Boobie） | Jack of Hearts |
| 3 | Dubious Provenance | 来路不明 | 剧情（哈利法克斯） | 卡普里（Capri）古董店 |
| 4 | Mami Knows Best | 妈妈最懂 | 米娅（Mia） | Peacock Bay · Los Bollos |
| 5 | Tyrone | 泰隆 | 布比（供货人泰隆） | 泰隆的公寓 |
| 6 | Here, Kitty Kitty | 小猫小猫 | 泰隆 / 杜克 | Rockridge 公寓 209 |
| 7 | Boobie Time | 布比时间 | 布比 | Jack of Hearts |
| 8 | Meet the Heders | 见赫德一家 | 布莱恩与洛里 | Effluvia 屋顶酒吧 |
| 9 | Car Service | 汽车服务 | 布莱恩 / 劳尔 | Salton 的拆车厂 |
| 10 | Top Billing | 头牌 | 德雷奎恩 | Jack of Hearts |
| 11 | Yasmani's Jewelry Jobs | 亚斯曼尼的珠宝活 | 亚斯曼尼（Yasmani） | 三家珠宝店 |
| 12 | First Impressions | 第一印象 | 劳尔（Raul） | Ocean Beach |
| 13 | Clonin' Keys, Makin' Gs | 复制钥匙，赚大钱 | 兰迪（Randy） | Hathaway Apartments（Ocean Beach） |
| 14 | Crosstown Traffic | 穿城车流 | 劳尔 / 卡里姆（Karim） | Courtyard 酒吧（Stockyard）/ La Perle 码头 |
| 15 | Credit Check | 信用检查 | 劳尔 | Stockyard · 劳尔的据点 |
| 16 | Ride or Die | 生死与共 | 德雷奎恩 | Jack of Hearts 前角 |
| 17 | Sinfrontera National Bank | 辛弗龙特拉国家银行 | 劳尔 | Tequesta · 银行大堂 |
| 18 | Security Expert | 安保专家 | 劳尔 | 妮可（Nicole）的住处 |
| 19 | Caught Slipping | 被抓现行 | 剧情（公寓被闯） | 公寓 |
| 20 | Company Property | 公司财产 | 布莱恩 / 劳尔 | Skeeters |
| 21 | Cooties | 小屁孩 | 德雷奎恩 | Crosstown 空地 |
| 22 | South Leonida Real Estate | 南雷奥奈达房地产 | 米娅 | 米娅的办公室 |
| 23 | The Missing Link | 缺失的一环 | 安德烈娅（Andrea） | Sloppy Molly's 海鲜店后廊 |
| 24 | Safe Word | 安全词 | 妮可 | 豪宅 |
| 25 | Hidden Charges | 隐藏费用 | 卡里姆 | 劳尔的策划室 |
| 26 | Bricked Up | 砖头到位 | 布比 | 公寓 / Venture Apartments |
| 27 | The Cartel Heist | 卡特尔大劫案 | 劳尔 | 劳尔的策划室 |

### 3.1 Welcome to Vice City / 欢迎来到罪恶城

- **章节/顺序**：第 3 章 · 第 1 个
- **发布者**：德雷奎恩（Dre'Quan）
- **接取地点**：罪恶城（Vice City）的 Jack of Hearts 夜店
- **前置**：Checking Out
- **目标步骤**：
  1. 开偷来的车进罪恶城，停到 Jack of Hearts。
  2. 跟德雷奎恩进夜店，到楼梯处他会给「玩钱」：接受（多一段夜店互动）或拒绝（流程更短）。
  3. 跟德雷奎恩上二楼，穿过走廊见布比。
  4. 布比把一套公寓借给两人，走到不远处的公寓单元。
  5. 进屋触发过场，任务结束；次日两人分头行动。
- **失败条件**：未单列
- **奖励**：罪恶城安全屋；Pay 'n' Spray 开始接收赃车
- **来源**：https://www.ign.com/wikis/gta-6/Welcome_to_Vice_City_Walkthrough

### 3.2 Dealer's Choice / 毒贩的选择

- **章节/顺序**：第 3 章 · 第 2 个
- **发布者**：德雷奎恩（布比要谈事）
- **接取地点**：Jack of Hearts 楼上
- **前置**：Welcome to Vice City
- **目标步骤**：
  1. 回 Jack of Hearts 找德雷奎恩（可先在夜店消费）。
  2. 跟德雷奎恩穿过公寓楼，上楼梯到拐角处的公寓见泰隆。
  3. 选交易方式：卖纯货（最顺）或掺货（风险与收益不同）。
  4. 按选择完成交易，回布比处交差。
- **失败条件**：未单列
- **奖励**：布比付钱，按任务成败浮动（纯货交易为 $1,500）
- **来源**：https://www.ign.com/wikis/gta-6/Dealer%27s_Choice_Walkthrough

### 3.3 Dubious Provenance / 来路不明

- **章节/顺序**：第 3 章 · 第 3 个
- **发布者**：剧情（古董商哈利法克斯）
- **接取地点**：卡普里（Capri）的古董店
- **前置**：Welcome to Vice City
- **目标步骤**：
  1. 带着雕像开车去 Capri 的古董店（路很长，车上两人会聊）。
  2. 古董商 Halifax 对雕像很感兴趣，提出代为鉴定。
  3. 选择：把雕像交给 Halifax（默认）或拒绝带走。
  4. 若拒绝，约一天后 Halifax 会发短信；可再约见、把雕像带回去鉴定。
- **失败条件**：未单列
- **奖励**：可错过：Crowex Octane「Bobby Ambrose」手表
- **来源**：https://www.ign.com/wikis/gta-6/Dubious_Provenance_Walkthrough

### 3.4 Mami Knows Best / 妈妈最懂

- **章节/顺序**：第 3 章 · 第 4 个
- **发布者**：米娅（Mia，露西娅的母亲）
- **接取地点**：Peacock Bay 的 Los Bollos 咖啡店
- **前置**：Welcome to Vice City
- **目标步骤**：
  1. 开车到罪恶城东南侧的 Los Bollos 见米娅。
  2. 过场：米娅介绍她的新房地产生意。
  3. 跟米娅去看她要卖的房子，发现房子与照片完全不符。
  4. 帮米娅清理前院垃圾（按 △/Y 拾取后扔进垃圾袋）。
  5. 进屋帮忙搬床垫；床垫搬到一半露西娅失手。
  6. 确认米娅安全后，母女谈心，任务结束。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Mami_Knows_Best_Walkthrough

### 3.5 Tyrone / 泰隆

- **章节/顺序**：第 3 章 · 第 5 个
- **发布者**：布比（供货人泰隆有额外活）
- **接取地点**：泰隆的公寓
- **前置**：Dealer's Choice
- **目标步骤**：
  1. 到泰隆公寓敲门，等一会儿被让进去。
  2. 泰隆的态度取决于「Dealer's Choice」的处理方式。
  3. 屋里给泰隆做头发的女人提供一条线索：查「Kitty Litter」的来源。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Tyrone_Walkthrough

### 3.6 Here, Kitty Kitty / 小猫小猫

- **章节/顺序**：第 3 章 · 第 6 个
- **发布者**：泰隆 / 杜克（Dook）
- **接取地点**：Rockridge 的公寓楼 209 室
- **前置**：Tyrone
- **目标步骤**：
  1. 出泰隆家门后杜克发来地址与 Charles 的照片，去 Rockridge。
  2. 上二楼到 209；可跟楼里的本地人说话（给 $20 买情报）或直接闯入找线索。
  3. 线索指向 Le Perle 一栋未完工的多层楼营地。
  4. 在楼里追 Charles，一路追到高层。
  5. 追上后按提示把包放回原处。
  6. 事后杰森给露西娅发短信：又多了一个销赃人。
- **失败条件**：未单列
- **奖励**：泰隆成为销赃人；解锁 Kitty Litter 支线
- **来源**：https://www.ign.com/wikis/gta-6/Here%2C_Kitty_Kitty_Walkthrough

### 3.7 Boobie Time / 布比时间

- **章节/顺序**：第 3 章 · 第 7 个
- **发布者**：布比
- **接取地点**：Jack of Hearts
- **前置**：Tyrone
- **目标步骤**：
  1. 本关仅杰森可做；若露西娅同行，先按方向键拆伙。
  2. 过场后跟布比到店门口上他的 Albany '85 Emperor。
  3. 依次跑三个点：0.21 英里外的 Rockridge 取货点、Salton 一家新开业夜店。
  4. 途中有人抢走布比的钱袋，跳上 Seashark 摩托艇追三名窃贼。
  5. 打倒拿钱袋的人，开过去捡起钱袋。
  6. 回夜店找布比，跟他进门看结尾过场。
- **失败条件**：未单列
- **奖励**：亚斯曼尼（Yasmani）成为销赃人
- **来源**：https://www.ign.com/wikis/gta-6/Boobie_Time_Walkthrough

### 3.8 Meet the Heders / 见赫德一家

- **章节/顺序**：第 3 章 · 第 8 个
- **发布者**：布莱恩与洛里
- **接取地点**：Effluvia 屋顶酒吧
- **前置**：Boobie Time
- **目标步骤**：
  1. 在公寓换好衣服，跟露西娅进楼、穿大堂坐电梯上屋顶酒吧。
  2. 与布莱恩、洛里叙旧。
  3. 回程路上露西娅接到陌生号码来电，转去码头（dockyard）。
  4. 开进码头，用专注模式找出装 Scoop 集装箱的位置。
  5. 从集装箱里偷车，卡车会冲上高速并有后援。
  6. 甩掉警察后，把 Pegassi 送到 La Perle 的神秘买家仓库。
- **失败条件**：未单列
- **奖励**：断线钳（Cut-off Tool）
- **来源**：https://www.ign.com/wikis/gta-6/Meet_the_Heders_Walkthrough

### 3.9 Car Service / 汽车服务

- **章节/顺序**：第 3 章 · 第 9 个
- **发布者**：布莱恩（劳尔的联系人）
- **接取地点**：Salton 的拆车厂
- **前置**：Meet the Heders
- **目标步骤**：
  1. 按劳尔给的坐标到拆车厂；到场会收到提示：北边有辆车后备箱里有枪。
  2. 目标车是 Schafter v12，停在车棚中段。
  3. 选路线进厂：翻墙绕到主门守卫背后击倒，或正面清场。
  4. 需要补给时，主车库敞开的门附近有急救包（Zombix / 肾上腺素）。
  5. 得手后开出区域，甩掉追兵。
  6. 送到目的地，触发过场，见到兰迪。
- **失败条件**：未单列
- **奖励**：兰迪线开启；$3,000
- **来源**：https://www.ign.com/wikis/gta-6/Car_Service_Walkthrough

### 3.10 Top Billing / 头牌

- **章节/顺序**：第 3 章 · 第 10 个
- **发布者**：德雷奎恩
- **接取地点**：Jack of Hearts
- **前置**：Car Service
- **目标步骤**：
  1. 到 Jack of Hearts；只带一个主角也行，另一个会在开场后到。
  2. 过场：德雷奎恩介绍 Real Dimez 组合。
  3. 到后场吧台问酒保找 Dimez。
  4. 之后 Roxy 生气开车离开，杰森与德雷奎恩追上。
  5. 追丢 Roxy 也没关系；跟到餐厅吃饭。
  6. 席间有陌生人上前讨钱，选择会影响这段剧情走向（不影响大局）。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Top_Billing_Walkthrough

### 3.11 Yasmani's Jewelry Jobs / 亚斯曼尼的珠宝活

- **章节/顺序**：第 3 章 · 第 11 个
- **发布者**：亚斯曼尼
- **接取地点**：三处珠宝店（目标点分别在三个店铺）
- **前置**：Boobie Time（亚斯曼尼成为销赃人后）
- **目标步骤**：
  1. 选一家目标店，先踩点收集情报（进店后地图会显示房间布局）。
  2. 注意上锁的侧门与安保系统。
  3. 备好逃跑车辆。
  4. 带长枪进店会立刻惊动所有人，建议短枪/近战控场。
  5. 找到并销毁监控录像。
  6. 拿取三件独特珠宝，逐店清空。
  7. 每次得手后离开现场、甩掉警察，再去找亚斯曼尼交货。
- **失败条件**：未单列
- **奖励**：Snap Gun；现金
- **来源**：https://www.ign.com/wikis/gta-6/Yasmani%27s_Jewelry_Jobs_Walkthrough

### 3.12 First Impressions / 第一印象

- **章节/顺序**：第 3 章 · 第 12 个
- **发布者**：劳尔
- **接取地点**：Ocean Beach（Schafter 停在楼下车库）
- **前置**：Car Service
- **目标步骤**：
  1. 到 Ocean Beach，进楼下车库取 Schafter（车门锁着）。
  2. 开车去 Ocean Beach 见劳尔；路上露西娅表达对劳尔的不信任。
  3. 劳尔让杰森到车后座拿步枪顶住追兵。
  4. 用劳尔给的突击步枪（无限弹药）打退前后夹击的警察，注意杰森血量。
  5. 露西娅开进暗巷暂时脱身，任务结束。
- **失败条件**：未单列
- **奖励**：$3,000
- **来源**：https://www.ign.com/wikis/gta-6/First_Impressions_Walkthrough

### 3.13 Clonin' Keys, Makin' Gs / 复制钥匙，赚大钱

- **章节/顺序**：第 3 章 · 第 13 个
- **发布者**：兰迪
- **接取地点**：Ocean Beach 的 Hathaway Apartments 车库
- **前置**：Car Service、First Impressions
- **目标步骤**：
  1. 单人/双人都可做；到公寓车库东侧阴影处找红色 Granforma Zorrusso。
  2. 用钥匙克隆器（Key Cloner）开车门：按住不放，解锁后可直接开走，不用热车。
  3. 车上有高级追踪器：只能靠开快车甩掉；小地图上方图标会脉冲、圆圈逐渐变红。
  4. 尽快驶离区域；触发追踪器只会招来 2 星通缉，跨区/跨县后压力会下降。
  5. 把车交给兰迪。
- **失败条件**：未单列
- **奖励**：解锁钥匙克隆器；最高 $33,375
- **来源**：https://www.ign.com/wikis/gta-6/Clonin%27_Keys%2C_Makin%27_Gs_Walkthrough

### 3.14 Crosstown Traffic / 穿城车流

- **章节/顺序**：第 3 章 · 第 14 个
- **发布者**：劳尔 / 卡里姆
- **接取地点**：两条入口——露西娅去 Stockyard 的 Courtyard 酒吧找劳尔；杰森去 La Perle 码头找卡里姆
- **前置**：First Impressions
- **目标步骤**：
  1. 选一条线开始，过场会在两队之间切换。
  2. 杰森线：盯住 Guardia 兄弟的船，跟到 Heal Your Keel 小船厂；跟丢只挨骂，不重罚。
  3. 露西娅线：追目标 Pineapples 上楼梯，门在眼前关上；任选交通工具赶到下一站，把车丢在站底。
  4. 露西娅再次追上并制服对方（他抢枪时被摔倒在地）。
  5. 杰森线：在船厂接近 Guardia 的人，跟摩托追击，清掉掩体后的两人。
  6. 两线汇合完成交货。
- **失败条件**：未单列（跟丢船不判失败）
- **奖励**：IGN 面板原文「Key Cloner unlocked, up to $33,375 in payment」——与上一关完全相同，疑为攻略站复制错误，**未核实**
- **来源**：https://www.ign.com/wikis/gta-6/Crosstown_Traffic_Walkthrough

### 3.15 Credit Check / 信用检查

- **章节/顺序**：第 3 章 · 第 15 个
- **发布者**：劳尔
- **接取地点**：Stockyard · 劳尔的据点（按门铃进入）
- **前置**：Crosstown Traffic；需要双主角（Requires Partner）
- **目标步骤**：
  1. 到 Stockyard 劳尔的据点，按对讲机进门。
  2. 听劳尔介绍下一个机会，认识他的团队。
  3. 按任务给出的三个目标点侦察 Fleeca 银行：Washington Beach 一家、Ocean Beach 两家。
  4. 进店观察布局、安保与柜台位置，标记可抢目标。
  5. 得手/暴露后甩掉警察撤离。
- **失败条件**：未单列
- **奖励**：待补充（IGN 页面本轮 403，未能读到奖励单元格）
- **来源**：https://www.ign.com/wikis/gta-6/Credit_Check_Walkthrough ｜备用：https://www.ign.com/wikis/gta-6/Chapter_3_Walkthrough_and_Guide

### 3.16 Ride or Die / 生死与共

- **章节/顺序**：第 3 章 · 第 16 个
- **发布者**：德雷奎恩
- **接取地点**：Jack of Hearts 前角
- **前置**：Credit Check
- **目标步骤**：
  1. 到 Jack of Hearts 前角，杰森给德雷奎恩发短信，触发过场。
  2. 找一双 DWNPLY 球鞋（四个地点/人物可拿）。
  3. 跟德雷奎恩去 Jagua Club 的 VIP  lounge。
  4. DWNPLY 会让杰森靠近（无论有没有拿到鞋）。
  5. 到停车场找 DWNPLY 的车，开走。
  6. 有人跳上引擎盖时，左右急打方向把人甩下去。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Ride_or_Die_Walkthrough

### 3.17 Sinfrontera National Bank / 辛弗龙特拉国家银行

- **章节/顺序**：第 3 章 · 第 17 个
- **发布者**：劳尔
- **接取地点**：Tequesta 的 Sinfrontera National Bank 大堂
- **前置**：Credit Check
- **目标步骤**：
  1. 与露西娅一起进银行，劳尔立刻来电，要求「表现得自然」。
  2. 在大堂走动时可能被盘问，别久留。
  3. 用专注模式找出 **5 个安保点位**逐一确认给劳尔。
  4. 注意穿粉色西装的人以及其他便衣可疑人物。
  5. 五点确认完，劳尔请两人上楼；结果妮可不在办公室。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Sinfrontera_National_Bank_Walkthrough

### 3.18 Security Expert / 安保专家

- **章节/顺序**：第 3 章 · 第 18 个
- **发布者**：劳尔
- **接取地点**：妮可（Nicole）的住处
- **前置**：Sinfrontera National Bank
- **目标步骤**：
  1. 去妮可家，路上杰森提醒劳尔要求「安静解决」。
  2. 选打法：强攻（前门两人、后门一人、增援陆续到）或潜行。
  3. 控制住妮可，把她带走。
  4. 送到劳尔处交人。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Security_Expert_Walkthrough

### 3.19 Caught Slipping / 被抓现行

- **章节/顺序**：第 3 章 · 第 19 个
- **发布者**：剧情（公寓被闯）
- **接取地点**：公寓
- **前置**：Security Expert
- **目标步骤**：
  1. 公寓被破门，杰森与露西娅分头追两名窃贼。
  2. 杰森线追到当铺，跟对方打斗拿回包。
  3. 露西娅线追到一辆停着的车。
  4. 搜包发现两样东西：鞋和内衣。
  5. 开车去 Big House Storage 仓库继续查。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Caught_Slipping_Walkthrough

### 3.20 Company Property / 公司财产

- **章节/顺序**：第 3 章 · 第 20 个
- **发布者**：布莱恩（劳尔欠他人情）
- **接取地点**：Skeeters
- **前置**：Caught Slipping
- **目标步骤**：
  1. 到 Skeeters 见布莱恩取货；可双人也可单人（同行者会被锁在某处直到剧情点）。
  2. 上车后遇袭，尽快进掩体，带 Pete 撤离。
  3. 视角切到卡车后厢的露西娅，守住货物。
  4. 最后把飞机降落。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Company_Property_Walkthrough

### 3.21 Cooties / 小屁孩

- **章节/顺序**：第 3 章 · 第 21 个
- **发布者**：德雷奎恩
- **接取地点**：Crosstown 的一块空地
- **前置**：Company Property
- **目标步骤**：
  1. 到空地见德雷奎恩与 Dimez；只带一个主角也可以，另一个会在开场时加入。
  2. 拍 MV 过程中有需要即时反应的桥段，手柄别放下。
  3. 在空地上砸车后，DWNPLY 的人赶到。
  4. 甩掉追兵，把车开去摄影棚。
- **失败条件**：未单列
- **奖励**：Bae-Luxe 的球棒；现金（按社媒表现结算）
- **来源**：https://www.ign.com/wikis/gta-6/Cooties_Walkthrough

### 3.22 South Leonida Real Estate / 南雷奥奈达房地产

- **章节/顺序**：第 3 章 · 第 22 个
- **发布者**：米娅
- **接取地点**：米娅的办公室（购物中心内）
- **前置**：Mami Knows Best
- **目标步骤**：
  1. 到米娅办公室，门上只留了一张便条。
  2. 追 M7 的车（跟丢也没关系，很难跟）。
  3. 给 M7 老板看米娅手上的房源；对方不满意。
  4. M7 的人开枪，露西娅捡起掉落的枪保护米娅。
  5. 屋外还有六名以上 M7 成员持各种武器围攻，清场并找到 Viper。
- **失败条件**：未单列
- **奖励**：$2,000（延期支付）
- **来源**：https://www.ign.com/wikis/gta-6/South_Leonida_Real_Estate_Walkthrough

### 3.23 The Missing Link / 缺失的一环

- **章节/顺序**：第 3 章 · 第 23 个
- **发布者**：安德烈娅（Andrea）
- **接取地点**：Sloppy Molly's 海鲜店后廊
- **前置**：South Leonida Real Estate
- **目标步骤**：
  1. 到 Sloppy Molly's 后廊找安德烈娅，触发介绍过场。
  2. 为安德烈娅清出一条路（对手是卡特尔，火力很猛）。
  3. 把 Monty 带到劳尔指定的地点审问。
  4. 审问时操作吊车（crane）控制高度/位置。
- **失败条件**：未单列
- **奖励**：Monty 的 1922 手枪
- **来源**：https://www.ign.com/wikis/gta-6/The_Missing_Link_Walkthrough

### 3.24 Safe Word / 安全词

- **章节/顺序**：第 3 章 · 第 24 个
- **发布者**：妮可
- **接取地点**：目标豪宅
- **前置**：Security Expert
- **目标步骤**：
  1. 到豪宅外，露西娅留在外面，杰森找路进去。
  2. 可选：跟 Rodney 周旋（打他一拳）。
  3. 进屋，把保险箱送到 Felipe 处（或按分支走）。
  4. 撬保险箱环节只能露西娅 + 妮可做，杰森会在场外离开。
  5. 练手完成后把保险箱/内容处理掉。
- **失败条件**：未单列
- **奖励**：Gil 的 Kalinga .50；$1,500
- **来源**：https://www.ign.com/wikis/gta-6/Safe_Word_Walkthrough

### 3.25 Hidden Charges / 隐藏费用

- **章节/顺序**：第 3 章 · 第 25 个
- **发布者**：卡里姆
- **接取地点**：劳尔的策划室（先按对讲机，再上二楼办公室找卡里姆）
- **前置**：Safe Word
- **目标步骤**：
  1. 进策划室，上二楼找卡里姆，看过场。
  2. 分头去三座手机信号塔安装炸药：东塔、南塔、西塔。
  3. 每座塔按提示放置炸药并撤离。
  4. 三处装完回撤，为银行劫案做准备。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Hidden_Charges_Walkthrough

### 3.26 Bricked Up / 砖头到位

- **章节/顺序**：第 3 章 · 第 26 个
- **发布者**：布比
- **接取地点**：公寓（等布比来）
- **前置**：Hidden Charges
- **目标步骤**：
  1. 出发前把两位主角的属性补满，最好在 Ammu-Nation 买防弹衣放包里。
  2. 到 Venture Apartments，进屋问 Raymond 在哪，被指向红色电梯前的人。
  3. 拿到货，从公寓楼突围（有可选挑战目标）。
  4. 去 Jack of Hearts 找布比；他对你的态度取决于有没有拿回他的货。
- **失败条件**：未单列
- **奖励**：送货费 $3,500
- **来源**：https://www.ign.com/wikis/gta-6/Bricked_Up_Walkthrough

### 3.27 The Cartel Heist / 卡特尔大劫案

- **章节/顺序**：第 3 章 · 第 27 个（章末）
- **发布者**：劳尔
- **接取地点**：劳尔的策划室
- **前置**：Bricked Up、Hidden Charges、Safe Word
- **目标步骤**：
  1. 到策划室桌前触发全员过场。
  2. 按计划分工进入 Sinfrontera National Bank。
  3. 下到地下室，露西娅与妮可开金库。
  4. 装钱、撤离银行。
  5. 按预定路线甩掉警察，完成分赃。
- **失败条件**：未单列
- **奖励**：现金（按劫案成败结算）
- **来源**：https://www.ign.com/wikis/gta-6/The_Cartel_Heist_Walkthrough

---

## 四、第 4 章 Vice City, Baby（27 个主线任务）

| # | 任务 | 中文 | 发布者 | 接取地点 |
| --- | --- | --- | --- | --- |
| 1 | Ocean Beach | 大洋海滩 | 瓦伦蒂娜（Valentina） | 公寓 → Y Hotel |
| 2 | Another Life | 另一种生活 | 剧情（露西娅的梦） | Y Hotel 房间 |
| 3 | Pool Day | 泳池日 | 圣蒂诺（Santino）/ 露西娅 | Y Hotel 泳池 |
| 4 | Company Cars | 公司车辆 | 圣蒂诺 | Y Hotel 大堂 |
| 5 | Lawyer Up | 请律师 | 瓦伦蒂娜 | 市区 · Abe Gonzalez 律师事务所 |
| 6 | Party Hard | 派对狂欢 | 瓦伦蒂娜 | 机场 → Megamundo HQ |
| 7 | Heavy Lifting | 重活 | 劳尔 | Ajax Gym 一带 / 仓库 |
| 8 | Photo/Shoot | 拍照/射击 | 德雷奎恩 | 酒店 → 屋顶 |
| 9 | Making Gainz | 练肌肉 | 劳尔 | Stockyard 策划室 → Ajax Gym |
| 10 | Blood Sweat and Gear | 血汗与装备 | 科德尔（Kordell） | Ajax Gym · Trauma Floor |
| 11 | Watch It | 注意点 | 德雷奎恩 | 德雷奎恩的公寓 |
| 12 | Cash Injections | 现金注射 | 内特（Nate） | 交易小巷 |
| 13 | Amateur Hour | 业余时间 | 科德尔的团队（弗朗西斯科） | Ajax Gym |
| 14 | Dirty Work | 脏活 | 安德烈娅 | 策划室 → Velvet Palm Motel |
| 15 | Too Much Baggage | 行李太多 | 安德烈娅 | 机场北门 |
| 16 | Adventures in Babysitting | 保姆历险记 | 安德烈斯（Andrés） | 安德烈斯的豪宅 |
| 17 | Fresh Evidence | 新鲜证据 | 德雷奎恩 | Jack of Hearts → 但丁的豪宅 |
| 18 | Power Play | 强攻 | 科德尔 | 水务与污水公司大楼 |
| 19 | Child's Play | 儿戏 | 安德烈斯 / 纳瓦罗家 | Megamundo HQ → 水泥厂 |
| 20 | Headliners | 头条阵容 | 德雷奎恩 | Club VYB |
| 21 | Close Surveillance | 近距离监视 | 卡里姆 | Ocean Beach 停车楼 |
| 22 | Delivery Method | 交付方式 | 安德烈娅 | 策划室 → TSS 办公楼 |
| 23 | Team Building | 团队建设 | 科德尔 | Ajax Gym |
| 24 | Fully Catered | 全包餐饮 | 劳尔 | 罪恶城国际机场西北区 |
| 25 | VCIA Takedown | 罪恶城机场行动 | 劳尔 / 科德尔 | 策划室 → 机场 |
| 26 | Sunset | 日落 | 剧情（前台留言） | Y Hotel 前台 → 劳尔的船 |
| 27 | Starting From Zero | 从零开始 | 剧情（安德烈娅） | 无固定点（紧接上一关） |

### 4.1 Ocean Beach / 大洋海滩

- **章节/顺序**：第 4 章 · 第 1 个
- **发布者**：瓦伦蒂娜
- **接取地点**：旧公寓（打包）→ Y Hotel
- **前置**：The Cartel Heist
- **目标步骤**：
  1. 收拾公寓，搬去瓦伦蒂娜订好的 Y Hotel 房间。
  2. 到前台办理入住。
  3. 进 701 房安顿，触发过场。
- **失败条件**：未单列
- **奖励**：$150,000；新安全屋（Y Hotel）
- **来源**：https://www.ign.com/wikis/gta-6/Ocean_Beach_Walkthrough

### 4.2 Another Life / 另一种生活

- **章节/顺序**：第 4 章 · 第 2 个
- **发布者**：剧情（露西娅的梦境）
- **接取地点**：Y Hotel 房间（睡下后进入）
- **前置**：Ocean Beach
- **目标步骤**：
  1. 露西娅在梦中被电话铃吵醒，场景是她过去的家。
  2. 给母亲米娅打电话，打不通。
  3. 婴儿房里 Tomás 在哭，去安抚他。
  4. 梦醒，回到 Y Hotel。
- **失败条件**：未单列
- **奖励**：BuckMe Black 支票账户；Y Hotel 用车服务（租车、代客泊车）；Shitzu Squalo 船（仅终极版）
- **来源**：https://www.ign.com/wikis/gta-6/Another_Life_Walkthrough

### 4.3 Pool Day / 泳池日

- **章节/顺序**：第 4 章 · 第 3 个
- **发布者**：圣蒂诺 / 露西娅
- **接取地点**：Y Hotel 泳池
- **前置**：Another Life
- **目标步骤**：
  1. 杰森答应去泳池，触发过场，圣蒂诺接待。
  2. 点一杯 Tequila Sunrise；可选接受派对邀请。
  3. 躺下与露西娅一起看人、聊天。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Pool_Day_Walkthrough

### 4.4 Company Cars / 公司车辆

- **章节/顺序**：第 4 章 · 第 4 个
- **发布者**：圣蒂诺
- **接取地点**：Y Hotel 大堂
- **前置**：Pool Day
- **目标步骤**：
  1. 次日圣蒂诺群发消息，到酒店大堂见他。
  2. 从清单里挑两辆免费车（Pfister Comet S2、'88 Comet、Canis Kamacho、Gallivanter Baller ST-D、Grotti Carbonizzare 等）。
  3. 取车，开回 Y Hotel。
- **失败条件**：未单列
- **奖励**：两辆自选车；Thompson Court 车库
- **来源**：https://www.ign.com/wikis/gta-6/Company_Cars_Walkthrough

### 4.5 Lawyer Up / 请律师

- **章节/顺序**：第 4 章 · 第 5 个
- **发布者**：瓦伦蒂娜
- **接取地点**：市区 · Abe Gonzalez 律师事务所（二楼 201）
- **前置**：Ocean Beach
- **目标步骤**：
  1. 瓦伦蒂娜来电/短信，说约好了律师 Abe Gonzalez。
  2. 开车到市区律所，进大堂自动与前台对话。
  3. 上二楼进 201 室谈。
  4. 律师不接无偿案；杰森返回后谈条件，律师提出需要他帮个忙才接。
  5. 会面结束，任务结束。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Lawyer_Up_Walkthrough

### 4.6 Party Hard / 派对狂欢

- **章节/顺序**：第 4 章 · 第 6 个
- **发布者**：瓦伦蒂娜
- **接取地点**：机场（与瓦伦蒂娜碰头）→ Megamundo HQ
- **前置**：Lawyer Up
- **目标步骤**：
  1. 到机场见瓦伦蒂娜，随安德烈斯进 Megamundo HQ。
  2. 开业现场被劫持，先选潜入或强攻救人。
  3. 操作露西娅潜入房间，处理人质事件。
  4. 操作杰森沿楼梯上屋顶，完成救援。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Party_Hard_Walkthrough

### 4.7 Heavy Lifting / 重活

- **章节/顺序**：第 4 章 · 第 7 个
- **发布者**：劳尔
- **接取地点**：先到 Ajax Gym（开劳尔的跑车送他），后转仓库
- **前置**：Another Life
- **目标步骤**：
  1. 开车送劳尔去 Ajax Gym。
  2. 杰森与露西娅碰面后切到露西娅，混进健身房。
  3. 晚上在餐厅外的车里盯梢那群体型健硕的人。
  4. 跟到仓库取硬盘，交给劳尔。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Heavy_Lifting_Walkthrough

### 4.8 Photo/Shoot / 拍照/射击

- **章节/顺序**：第 4 章 · 第 8 个
- **发布者**：德雷奎恩
- **接取地点**：酒店（DQ 标记），后上屋顶/直升机
- **前置**：Party Hard
- **目标步骤**：
  1. 德雷奎恩发短信约拍宣传照，到酒店。
  2. 坐电梯上楼，触发过场。
  3. 上直升机，按提示取景拍照。
  4. 杰森把直升机移到新位置，再拍一轮。
  5. 德雷奎恩去接 promoter，留下你继续拍。
  6. 用方向键 + R1 切到露西娅，完成后续拍摄。
- **失败条件**：未单列
- **奖励**：$6,000；Nagasaki KD's SFB 1000 摩托
- **来源**：https://www.ign.com/wikis/gta-6/Photo/Shoot_Walkthrough

### 4.9 Making Gainz / 练肌肉

- **章节/顺序**：第 4 章 · 第 9 个
- **发布者**：劳尔
- **接取地点**：Stockyard 的策划室 → Ajax Gym
- **前置**：Heavy Lifting
- **目标步骤**：
  1. 劳尔来电后去策划室，看过场。
  2. 内特是切入点：他记得露西娅在日光浴床事故里「救」过他。
  3. 场景切到 Ajax Gym 女更衣室，操作露西娅。
  4. 走到能听到内特与人争吵的位置，站到他面前等。
  5. 按住 L2/LT 再按 ✕/A 打招呼；在卧推凳两侧按 △/Y 帮他卸杠铃片。
  6. 用他对面的高位下拉或左侧卧推凳练一组，让内特注意到你。
- **失败条件**：未单列
- **奖励**：$7,500
- **来源**：https://www.ign.com/wikis/gta-6/Making_Gainz_Walkthrough

### 4.10 Blood Sweat and Gear / 血汗与装备

- **章节/顺序**：第 4 章 · 第 10 个
- **发布者**：科德尔（通过内特）
- **接取地点**：Ajax Gym · Trauma Floor
- **前置**：Making Gainz
- **目标步骤**：
  1. 回到 Y Hotel 后用方向键切到露西娅，任务开始。
  2. 馆内内特给了她一个柜子，找到贴 Juice Loose 贴纸的柜子按 △/Y。
  3. 回楼梯下找内特，按提示在器械上完成一组。
  4. 完成一组后中央区域再亮出三个选项，继续练。
  5. 练完走到舞台拿起指定物品，赢得团队信任。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Blood_Sweat_and_Gear_Walkthrough

### 4.11 Watch It / 注意点

- **章节/顺序**：第 4 章 · 第 11 个
- **发布者**：德雷奎恩
- **接取地点**：德雷奎恩的公寓（DQ 图标）
- **前置**：Photo/Shoot
- **目标步骤**：
  1. 德雷奎恩发短信后到公寓，按门铃进门。
  2. 出门去取「真表」，GPS 自动导航。
  3. 到 Crowex 经销商所在的车旁交易。
  4. 交易生变，清掉打手，再应付开车赶来的枪手。
  5. 在警察到之前带德雷奎恩离开。
- **失败条件**：未单列
- **奖励**：Nola Refined 或 Nola Relaxed 套装（二选一，另一套错过）
- **来源**：https://www.ign.com/wikis/gta-6/Watch_It_Walkthrough

### 4.12 Cash Injections / 现金注射

- **章节/顺序**：第 4 章 · 第 12 个
- **发布者**：内特
- **接取地点**：电话约出后的小巷（约 0.24 英里外）
- **前置**：Blood Sweat and Gear
- **目标步骤**：
  1. 手机上「Contacts」里给内特打电话。
  2. 到约定地点，内特要卖类固醇给一群人，叫露西娅一起去。
  3. 跟内特走，他叮嘱别让科德尔知道。
  4. 交易时有人用枪顶住露西娅的头；按 ■/X 关后备箱。
  5. 冲上对方的车追击；25 秒内没上车警察就会到。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Cash_Injections_Walkthrough

### 4.13 Amateur Hour / 业余时间

- **章节/顺序**：第 4 章 · 第 13 个
- **发布者**：科德尔的团队（弗朗西斯科）
- **接取地点**：Ajax Gym · Trauma Floor
- **前置**：Cash Injections
- **目标步骤**：
  1. 回 Trauma Floor 继续练。
  2. 弗朗西斯科在后台舞台上对着电话吼，按 L2/LT + ✕/A 问他怎么了。
  3. 他要找人代练，帮他做完这一组。
  4. 露西娅给「Los Coochie Cousins」发消息求带火。
  5. 从右侧出口离开，按定位去接弗朗西斯科，跟他到长椅。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Amateur_Hour_Walkthrough

### 4.14 Dirty Work / 脏活

- **章节/顺序**：第 4 章 · 第 14 个
- **发布者**：安德烈娅
- **接取地点**：策划室 → Velvet Palm Motel（Tequesta）
- **前置**：Amateur Hour、Watch It
- **目标步骤**：
  1. 到策划室见安德烈娅。
  2. 她透露 Raina 私下接客，要拍下证据当把柄。
  3. 到 Tequesta 的 Velvet Palm Motel，进小巷跟杰森走。
  4. 选一个制高点（阳台或屋顶）：阳台可借左侧施工升降机，屋顶找对面带梯子的楼。
  5. 拍下 Raina 房间里的画面。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Dirty_Work_Walkthrough

### 4.15 Too Much Baggage / 行李太多

- **章节/顺序**：第 4 章 · 第 15 个
- **发布者**：安德烈娅
- **接取地点**：机场北门的小岗亭
- **前置**：Dirty Work
- **目标步骤**：
  1. 开车到机场，停在指定车位，走向岗亭。
  2. 见安德烈娅，领取克隆设备、智能眼镜与耳麦。
  3. 跟 Omar 上车巡场，听他介绍机场。
  4. 上停机坪，把行李拖车开到 Omar 处挂接（超时会说不用挂第二个）。
  5. 至少挂上一节后开到飞机旁。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Too_Much_Baggage_Walkthrough

### 4.16 Adventures in Babysitting / 保姆历险记

- **章节/顺序**：第 4 章 · 第 16 个
- **发布者**：安德烈斯
- **接取地点**：安德烈斯的豪宅（门外岗亭）
- **前置**：Party Hard
- **目标步骤**：
  1. 到豪宅岗亭；没穿正装会被要求先去换。
  2. 过场：安德烈斯介绍儿子 Rafa。
  3. 开公司车送 Rafa 去「办公室」（约 1.05 英里）。
  4. 到夜店，护送安德烈斯穿过人群（有人拿直升机视频质问他）。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Adventures_in_Babysitting_Walkthrough

### 4.17 Fresh Evidence / 新鲜证据

- **章节/顺序**：第 4 章 · 第 17 个
- **发布者**：德雷奎恩
- **接取地点**：Jack of Hearts → 但丁（Dante）的豪宅
- **前置**：Watch It
- **目标步骤**：
  1. 与 Royce Jones 谈完后等德雷奎恩来电，到 Jack of Hearts 后办公室。
  2. 跟德雷奎恩出门上车，去但丁的豪宅。
  3. 门口保安认得杰森；但丁离开后，德雷奎恩让杰森把枪留下再翻墙。
  4. 可翻墙或另找入口；进院后用 Snap Gun 开锁进宅。
  5. 进屋找卧室，取证。
- **失败条件**：未单列
- **奖励**：$10,000
- **来源**：https://www.ign.com/wikis/gta-6/Fresh_Evidence_Walkthrough

### 4.18 Power Play / 强攻

- **章节/顺序**：第 4 章 · 第 18 个
- **发布者**：科德尔
- **接取地点**：Vice-Dale 水务与污水公司大楼
- **前置**：Fresh Evidence
- **目标步骤**：
  1. 到水务公司，从蓝色「Staff Only」门进，左绕到标记点。
  2. 内特让露西娅当逃跑司机，弗朗西斯科给反光背心。
  3. 切换到在外等候的杰森，选路线潜入（可绕到楼后多个入口）。
  4. 上到高层，翻过正前方的墙。
  5. 在楼内取得科德尔一伙的劫案计划。
- **失败条件**：未单列
- **奖励**：$40,000
- **来源**：https://www.ign.com/wikis/gta-6/Power_Play_Walkthrough

### 4.19 Child's Play / 儿戏

- **章节/顺序**：第 4 章 · 第 19 个
- **发布者**：安德烈斯 / 纳瓦罗家
- **接取地点**：Megamundo HQ → 水泥厂
- **前置**：Adventures in Babysitting
- **目标步骤**：
  1. 任务出现后尽快开始（有催促短信），但实际不限时。
  2. 进 Megamundo HQ 谈；绑匪索要 2,500 万美元。
  3. 杰森提出帮忙，三人前往水泥厂。
  4. 到场后露西娅让杰森停车；Gustavo 已在，由他出面谈。
  5. 切到露西娅，爬上她指出的塔楼提供狙击/掩护。
- **失败条件**：未单列（正文明确「看着像限时，其实可以慢慢做」）
- **奖励**：$30,000
- **来源**：https://www.ign.com/wikis/gta-6/Child%27s_Play_Walkthrough

### 4.20 Headliners / 头条阵容

- **章节/顺序**：第 4 章 · 第 20 个
- **发布者**：德雷奎恩
- **接取地点**：Club VYB（Doigt d'Or 一带）
- **前置**：Child's Play
- **目标步骤**：
  1. 到俱乐部进后场找德雷奎恩；可单人或双人。
  2. 罗伊斯在场；DJ 求帮忙调设备，德雷奎恩把露西娅推上去。
  3. 在 DJ 台按选项调舞台：方向键左右旋转四根柱子、右摇杆换色、再选特效。
  4. 出现「Done」提示后可长按 ○/B 提前结束调试。
  5. 完成发布派对流程。
- **失败条件**：未单列
- **奖励**：现金（按任务中的选择结算）
- **来源**：https://www.ign.com/wikis/gta-6/Headliners_Walkthrough

### 4.21 Close Surveillance / 近距离监视

- **章节/顺序**：第 4 章 · 第 21 个
- **发布者**：卡里姆
- **接取地点**：Ocean Beach 的停车楼顶层（绿色厢车）
- **前置**：Headliners
- **目标步骤**：
  1. 到停车楼顶层找卡里姆。
  2. 他给你 VR 头显与手柄，用来操控无人机。
  3. 起飞后正前方是 The Calique，按粉色标记飞过去。
  4. 接近楼顶，屋顶出现四个白方块，逐个确认。
  5. 盯住内特与弗朗西斯科：他们进电梯、上车离开。
  6. 保持屏幕下方距离条在范围内跟车。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Close_Surveillance_Walkthrough

### 4.22 Delivery Method / 交付方式

- **章节/顺序**：第 4 章 · 第 22 个
- **发布者**：安德烈娅
- **接取地点**：策划室 → Transport Security Services（TSS）办公楼
- **前置**：Too Much Baggage
- **目标步骤**：
  1. 回策划室见安德烈娅。
  2. 露西娅要在机场假扮葡萄酒专家，需要假身份；杰森负责去 TSS 弄资料。
  3. 杰森骑自行车、扮成 Hotbox 外卖员到 TSS。
  4. 到门口，进楼，按 L2/LT 选中前台再按 ✕/A 说话。
  5. 前台打电话无人接，趁机绕到桌后按 △/Y 黑入她的电脑。
  6. 权限不够，需要进主办公室找更高权限的电脑。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Delivery_Method_Walkthrough

### 4.23 Team Building / 团队建设

- **章节/顺序**：第 4 章 · 第 23 个
- **发布者**：科德尔
- **接取地点**：Ajax Gym 的 Trauma Room
- **前置**：Power Play
- **目标步骤**：
  1. 进 Trauma Room 找正在举铁的科德尔。
  2. 跟他出门上他的车，坐驾驶位开去 Jeff's Discount Center。
  3. 下车绕到楼后，找橙色连帽衫男子守的门。
  4. 进地下拳场；有人推露西娅，她当场把人摔倒，引起 Arlo 注意。
  5. 按 ■/X 出拳、按提示 ✕/A 反击、长按 ✕/A 抱摔，打赢这场。
  6. 还有后续对手，继续打到科德尔认可。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Team_Building_Walkthrough

### 4.24 Fully Catered / 全包餐饮

- **章节/顺序**：第 4 章 · 第 24 个
- **发布者**：劳尔
- **接取地点**：罪恶城国际机场西北区
- **前置**：VCIA 相关准备（Too Much Baggage、Delivery Method）
- **目标步骤**：
  1. 到机场西北区的粉色半径内，找白色「Plane & Simple」餐车。
  2. 场内有多辆，任选一辆；砸窗会触发警报。
  3. 得手后按 GPS 开到交货点，卡里姆接车。
  4. 劳尔要一车装满假钞的行李袋：按 △/Y 拿一叠假钞，再按一次放进袋子。
  5. 装完快进到次日早晨。
- **失败条件**：未单列（报警后警察会来，但正文未写直接失败）
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Fully_Catered_Walkthrough

### 4.25 VCIA Takedown / 罪恶城机场行动

- **章节/顺序**：第 4 章 · 第 25 个
- **发布者**：劳尔 / 科德尔
- **接取地点**：劳尔的策划室 → 机场
- **前置**：Fully Catered、Team Building
- **目标步骤**：
  1. 内特联系露西娅后，她通知劳尔，两人到策划室开始。
  2. 劳尔给露西娅耳麦，她出去与科德尔的队伍会合。
  3. 露西娅与内特扮成普通旅客过安检进机场。
  4. 跟着内特走，听两人对流程。
  5. 杰森开着「Fully Catered」偷来的餐车走另一条线，按 GPS 开到货运航站。
  6. 切回露西娅：内特假装把咖啡洒在 Janice 身上，跟 Janice 进洗手间。
  7. 从背后按 R2/RT 抓住并迷晕她，换上她的身份。
- **失败条件**：未单列
- **奖励**：$250,000；Francisco 的 LMG 独特变体（可错过）；内特的礼物
- **来源**：https://www.ign.com/wikis/gta-6/VCIA_Takedown_Walkthrough

### 4.26 Sunset / 日落

- **章节/顺序**：第 4 章 · 第 26 个
- **发布者**：剧情（Y Hotel 前台的留言）
- **接取地点**：Y Hotel 前台 → 劳尔的船
- **前置**：VCIA Takedown
- **目标步骤**：
  1. 到前台取留言，按线索去码头找劳尔的船。
  2. 上船后发现异常：床角有血、地板有血迹。
  3. 在浴室找到劳尔。
  4. 谈完后船外有警员喊话；码头上有重甲敌人。
  5. 清掉第一波，直升机加入，用两名主角互相掩护射击。
- **失败条件**：未单列（正文建议开打前存档）
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Sunset_Walkthrough

### 4.27 Starting From Zero / 从零开始

- **章节/顺序**：第 4 章 · 第 27 个（章末）
- **发布者**：剧情（安德烈娅）
- **接取地点**：紧接 Sunset，无固定接取点
- **前置**：Sunset
- **目标步骤**：
  1. 开场过场：两人跌到谷底，全城追捕、账户被冻结。
  2. 做关键选择：继续在一起，还是分开（选项受关系等级影响）。
  3. 拖太久不选，杰森会自动选择「留在一起」。
  4. 无论怎么选，两人都会联系安德烈娅，进入第 5 章。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Starting_From_Zero_Walkthrough

---

## 五、第 5 章 Top of the World, Ma（8 个主线任务）

| # | 任务 | 中文 | 发布者 | 接取地点 |
| --- | --- | --- | --- | --- |
| 1 | Bird in the Hand | 一鸟在手 | 乔治（Giorgio） | 顶层公寓 |
| 2 | Taking Liberties | 肆意妄为 | 乔治 | 顶层公寓 |
| 3 | VC Baby | 罪恶城宝宝 | 马蒂亚与凯特 | 顶层公寓一楼 |
| 4 | Doggie Bag | 打包袋 | 文尼（Vinny） | 顶层公寓三楼 |
| 5 | Operation Savage Glory | 野性荣耀行动 | 文尼 / 乔治 | 顶层公寓三楼 → 西桥 |
| 6 | Honest Abe | 诚实的亚伯 | 乔治（安排见 Abe） | Abe 的律师事务所 |
| 7 | Protective Custody | 保护性监禁 | Abe | Abe 的律师事务所 |
| 8 | The End of the Road | 路的尽头 | 剧情（乔治背叛） | 顶层公寓 |

### 5.1 Bird in the Hand / 一鸟在手

- **章节/顺序**：第 5 章 · 第 1 个
- **发布者**：乔治（Giorgio）
- **接取地点**：顶层公寓（醒来后）
- **前置**：Starting From Zero
- **目标步骤**：
  1. 起床后可先洗澡换衣；浴室台面上有肾上腺素与 Zombix。
  2. 听到乔治在训斥马蒂亚，过去见他。
  3. 杰森被派开直升机送众人去附近的海岸警卫队基地。
  4. 飞到基地另一侧，找下一个目标点。
  5. 乔治说明目标：把被扣的货偷回来，才谈条件。
  6. 场景切到机舱外悬吊，准备行动。
  7. 开车去 Mile Zero Air Station。
  8. 跟文尼下水，游到栅栏处，按指示切开栅栏。
  9. 切开上下两处栏杆后，众人搬开障碍；文尼让杰森带队，之后按你的路线推进。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Bird_in_the_Hand_Walkthrough

### 5.2 Taking Liberties / 肆意妄为

- **章节/顺序**：第 5 章 · 第 2 个
- **发布者**：乔治
- **接取地点**：顶层公寓
- **前置**：Bird in the Hand（一天后）
- **目标步骤**：
  1. 到顶层公寓见乔治。
  2. 谈话被马蒂亚打断：有人在外面等乔治。
  3. 按剧情推进，任务结束。
- **失败条件**：未单列
- **奖励**：顶层公寓自由探索
- **来源**：https://www.ign.com/wikis/gta-6/Taking_Liberties_Walkthrough

### 5.3 VC Baby / 罪恶城宝宝

- **章节/顺序**：第 5 章 · 第 3 个
- **发布者**：马蒂亚与凯特
- **接取地点**：顶层公寓一楼（先听到两人争吵才会出现）
- **前置**：Taking Liberties
- **目标步骤**：
  1. 在公寓一楼听到马蒂亚与凯特大声说话，靠近触发。
  2. 跟两人和同伴走到拐角电梯。
  3. 凯特临产，马蒂亚要去医院：选帮忙（✕/A）或拒绝（■/X）；拒绝会提前结束任务。
  4. 帮忙则先从 Dardan 处偷到车钥匙卡（key fob）。
  5. 回马蒂亚处，坐电梯下到空中车库。
  6. 开车送马蒂亚去西北方约 2 英里的医院；走高速最快。
  7. 在计时结束前到医院门口即成功。
- **失败条件**：未单列（正文明确：超时则任务失败）
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/VC_Baby_Walkthrough

### 5.4 Doggie Bag / 打包袋

- **章节/顺序**：第 5 章 · 第 4 个
- **发布者**：文尼（Vinny）
- **接取地点**：顶层公寓三楼
- **前置**：VC Baby
- **目标步骤**：
  1. 到三楼找文尼听计划：把 Rocco 绑走。
  2. 按文尼的方案走；路上若惊动人，要打服 Rocco。
  3. 上船有几条路线，可从仓库走：穿第一间房，往后面的门走。
  4. 仓库里有补给：桌上急救包（Zombix）、架子上创伤包（肾上腺素）、储藏室有突击步枪。
  5. 从储藏室后面的任意车库门离开，上船。
  6. 全程用专注模式看敌人位置。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Doggie_Bag_Walkthrough

### 5.5 Operation Savage Glory / 野性荣耀行动

- **章节/顺序**：第 5 章 · 第 5 个
- **发布者**：文尼 / 乔治
- **接取地点**：顶层公寓三楼（文尼复盘计划后出发）
- **前置**：Doggie Bag
- **目标步骤**：
  1. 到三楼与文尼碰头，听完整计划后整队出发。
  2. 操作露西娅开车把爆破组送到西桥指定点。
  3. 桥上用磁铁固定第一处炸药；第二处要装在第一处上方更高处。
  4. 装第二处时文尼报告海岸警卫队船只接近。
  5. 装完最后一处，爬梯子上到 Alpha 队位置。
  6. 切到杰森：与 Kevin、Rocco 一起行动，Kevin 放慢速度让你先狙掉巡逻的卡特尔成员。
  7. 清出空档后杰森与 Rocco 下到船上，向上推进。
- **失败条件**：未单列
- **奖励**：新安全屋；$50,000
- **来源**：https://www.ign.com/wikis/gta-6/Operation_Savage_Glory_Walkthrough

### 5.6 Honest Abe / 诚实的亚伯

- **章节/顺序**：第 5 章 · 第 6 个
- **发布者**：乔治（安排与 Abe 谈）
- **接取地点**：Abe 的律师事务所
- **前置**：Operation Savage Glory
- **目标步骤**：
  1. 离开顶层公寓，开车到 Abe 的律所，推门触发过场。
  2. 谈完出来，杰森与露西娅讨论「这笔交易」对他们的意义。
  3. 罪恶城与雷奥奈达重新开放自由探索。
  4. 想继续主线，要先付 Abe 的费用：**$150,000**。
  5. 付钱后再去见 Abe，进入下一步（Protective Custody）。
- **失败条件**：未单列
- **奖励**：雷奥奈达全境自由探索
- **来源**：https://www.ign.com/wikis/gta-6/Honest_Abe_Walkthrough

### 5.7 Protective Custody / 保护性监禁

- **章节/顺序**：第 5 章 · 第 7 个
- **发布者**：Abe
- **接取地点**：Abe 的律师事务所
- **前置**：Honest Abe（已付 $150,000）
- **目标步骤**：
  1. 到律所敲定交易细节；签字后无法回头。
  2. 过场结尾 Abe 让两人回顶层公寓见乔治。
  3. 开枪后切到杰森：与 Dardan 一起到艺术博物馆。
  4. 走回车上时触发过场；电梯里有一名衣着考究的女子加入。
  5. 切回杰森，被关进牢房；再切到露西娅，她在 SWAT 车里。
  6. 同时按住两个扳机，再快速连按 ✕/A 挣断锁链，及时脱身。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/Protective_Custody_Walkthrough

### 5.8 The End of the Road / 路的尽头

- **章节/顺序**：第 5 章 · 第 8 个（最终任务）
- **发布者**：剧情（乔治背叛）
- **接取地点**：顶层公寓
- **前置**：Protective Custody
- **目标步骤**：
  1. 开场取决于「Protective Custody」结尾的选择。
  2. 在准备室挑武器，出发做最后一战。
  3. 过场把两人送到乔治的顶层公寓。
  4. 先操作露西娅用炮塔扫射冲出来的保安。
  5. 继续拆楼、清人；进室内找掩体。
  6. 火力不够可下楼捡重武器。
  7. 穿过废墟推进，清空后进乔治的办公室。
  8. 操作露西娅拖住 Dardan 的直升机，完成任务。
- **失败条件**：未单列
- **奖励**：无
- **来源**：https://www.ign.com/wikis/gta-6/The_End_of_the_Road_Walkthrough

---

## 六、移植到当前纽约底图的映射建议

### 6.1 图例

当前项目已有的设施/场所（据 `shared/domain/商店实体.ts`、`shared/domain/罪恶都市世界.ts`、`shared/domain/玩法领域.ts`、`shared/domain/任务领域.ts`）：

| 标记 | 设施/场所 | 代码里的标识 |
| --- | --- | --- |
| ✅ 便利店 | 便利店 | `bianli-dian` |
| ✅ 当铺 | 当铺 | `dangpu` |
| ✅ 珠宝店 | 珠宝店 | `zhubao-dian` |
| ✅ 小银行 | 小银行 | `xiaoyinhang` |
| ✅ 大金库 | 大金库 | `dajinku` |
| ✅ 赌场 | 赌场（21 点/轮盘/老虎机） | `casino-table` |
| ✅ 码头 | 目的地「码头」 | `matou` |
| ✅ 机场 | 目的地「机场」 | `jichang` |
| ✅ 停机坪 | 目的地「停机坪」 | `helipad` |
| ✅ 市区/海滨/公园/郊区 | 目的地类别 | `shizhongxin` / `haibin` / `gongyuan` / `jiaowai` |
| ✅ 钓点/靶场/台球/迷你高尔夫/传统高尔夫/无人机/竞速/电子游戏 | 玩法场地 | `玩法领域.ts` 场地表 |

需要新建（当前没有对应设施）：

| 标记 | 需新建的设施类型 | 用途 |
| --- | --- | --- |
| 🆕 住宅 | 可进入的住宅/公寓室内 | 接任务、剧情、换装、休息 |
| 🆕 酒店 | 酒店大堂/房间/泳池 | 第 4 章主要据点 |
| 🆕 夜店 | 夜店/酒吧室内 | Jack of Hearts、Delights 类任务 |
| 🆕 车行 | 修车/改装店 | Just a Scratch、Pay 'n' Spray 类 |
| 🆕 武器店 | Ammu-Nation 室内 | Gear Up、补给 |
| 🆕 服装/理发 | 服装店、理发店 | New Look、How Do I Look? |
| 🆕 医院 | 医院室内 | Discharge Time、VC Baby |
| 🆕 监狱 | 监狱会见室 | Prologue |
| 🆕 警局/扣押场 | 扣押场 + 警局 | Unwanted Attention 类 |
| 🆕 仓库 | 仓库/集装箱堆场 | 取货、交货、藏货 |
| 🆕 信号塔 | 可攀爬的信号塔 | Hidden Charges |
| 🆕 停车场 | 多层停车楼 | 监视、追击 |
| 🆕 拳馆 | 地下拳场 | Team Building |
| 🆕 机场货运区 | 航站楼/货运站 | Too Much Baggage、VCIA |

### 6.2 第 1 章映射

| # | 任务 | 建议映射的主设施 |
| --- | --- | --- |
| 1 | Prologue | 🆕 监狱（会见室） |
| 2 | Gone Fishing | ✅ 码头 + 水域（船） |
| 3 | Gear Up | 🆕 武器店 |
| 4 | Just a Scratch | 🆕 车行 |
| 5 | Lab Fees | ✅ 便利店（伪装店面）+ 🆕 仓库 |
| 6 | Pipework | 🆕 住宅 |
| 7 | Unwanted Attention | 🆕 扣押场 + 🆕 车行（喷漆）+ 🆕 武器店 |
| 8 | Hey Arnold! | 🆕 酒店（大堂）+ ✅ 码头 |
| 9 | Island Dreams | ✅ 码头 + 水域（沉船点） |
| 10 | Feng Shui | 🆕 住宅 |
| 11 | Coming Home | 🆕 监狱 + 🆕 夜店（酒吧） |
| 12 | Clean Up After Donnie | ✅ 码头 + 水域 |
| 13 | Buck Me | ✅ 小银行（ATM） |
| 14 | Down to Earth | ✅ 机场/停机坪（水上飞机） |
| 15 | Clear Skies | ✅ 停机坪 + 空中 |
| 16 | Building a Life | 🆕 住宅 |
| 17 | Day Release | 🆕 夜店 + ✅ 市区道路 |
| 18 | Swamped | ✅ 码头 + ✅ 停机坪（直升机） |
| 19 | Don Gone | 🆕 住宅（拖车） |
| 20 | Recalibration | 🆕 住宅 + ✅ 钓点 |
| 21 | Tourist Trap | ✅ 市区（游客中心）+ ✅ 码头 |
| 22 | Home Sweet Home | 🆕 住宅 + ✅ 市区道路 |
| 23 | Discharge Time | 🆕 医院 + ✅ 市区道路 |

### 6.3 第 2 章映射

| # | 任务 | 建议映射的主设施 |
| --- | --- | --- |
| 1 | What's in the Bag? | 🆕 酒店（旅馆房间） |
| 2 | Overnight Charges | 🆕 酒店（前台） |
| 3 | Just Moved In | ✅ 便利店 |
| 4 | Got Pills? | 🆕 酒店（客房走廊） |
| 5 | Girls' Trip | 🆕 车行（拖车）+ ✅ 码头 + 🆕 车行（洗车） |
| 6 | Moses | 🆕 车行 |
| 7 | Ambulance Chaser | ✅ 市区道路 + 🆕 医院（来源载具） |
| 8 | New Look | 🆕 理发店 |
| 9 | How Do I Look? | 🆕 服装店 |
| 10 | Play Nurse | 🆕 酒店（房间） |
| 11 | Behind on Payments | 🆕 酒店（前台） |
| 12 | Daily Driver | 🆕 仓库/营地 + 🆕 车行 |
| 13 | Slam Dunk | 🆕 住宅（拖车）+ ✅ 码头 |
| 14 | Breakfast Run | ✅ 便利店 + 🆕 餐厅（可用便利店替代）+ 市区道路 |
| 15 | Coffee Break | 🆕 酒店（厨房） |
| 16 | Thrillbillies | ✅ 竞速场地（越野赛道） |
| 17 | Afternoon Delight | 🆕 夜店 |
| 18 | Checking Out | 🆕 酒店 + ✅ 市区道路 |

### 6.4 第 3 章映射

| # | 任务 | 建议映射的主设施 |
| --- | --- | --- |
| 1 | Welcome to Vice City | 🆕 夜店 + 🆕 住宅（公寓） |
| 2 | Dealer's Choice | 🆕 住宅（公寓） |
| 3 | Dubious Provenance | ✅ 当铺（古董店） |
| 4 | Mami Knows Best | 🆕 住宅（待售房）+ 咖啡店（可用便利店替代） |
| 5 | Tyrone | 🆕 住宅（公寓） |
| 6 | Here, Kitty Kitty | 🆕 住宅（公寓楼）+ 🆕 仓库（未完工楼） |
| 7 | Boobie Time | 🆕 夜店 + ✅ 码头（摩托艇） |
| 8 | Meet the Heders | 🆕 夜店（屋顶酒吧）+ ✅ 码头（集装箱） |
| 9 | Car Service | 🆕 车行（拆车厂） |
| 10 | Top Billing | 🆕 夜店 + 🆕 餐厅 |
| 11 | Yasmani's Jewelry Jobs | ✅ 珠宝店 ×3 |
| 12 | First Impressions | 🆕 住宅（车库）+ ✅ 市区道路 |
| 13 | Clonin' Keys, Makin' Gs | 🆕 停车场（公寓车库） |
| 14 | Crosstown Traffic | 🆕 夜店（酒吧）+ ✅ 码头 |
| 15 | Credit Check | ✅ 小银行 ×3（侦察） |
| 16 | Ride or Die | 🆕 夜店（VIP 厅）+ 🆕 停车场 |
| 17 | Sinfrontera National Bank | ✅ 小银行（大堂侦察） |
| 18 | Security Expert | 🆕 住宅 |
| 19 | Caught Slipping | 🆕 住宅 + ✅ 当铺 + 🆕 仓库 |
| 20 | Company Property | 🆕 仓库 + ✅ 机场（飞机） |
| 21 | Cooties | ✅ 市区空地 + 🆕 摄影棚（可用仓库替代） |
| 22 | South Leonida Real Estate | 🆕 住宅（待售房） |
| 23 | The Missing Link | 🆕 餐厅（海鲜店）+ 🆕 仓库（审问点） |
| 24 | Safe Word | 🆕 住宅（豪宅） |
| 25 | Hidden Charges | 🆕 信号塔 ×3 |
| 26 | Bricked Up | 🆕 住宅（公寓楼）+ 🆕 夜店 |
| 27 | The Cartel Heist | ✅ 小银行（内部金库用 ✅ 大金库逻辑） |

### 6.5 第 4 章映射

| # | 任务 | 建议映射的主设施 |
| --- | --- | --- |
| 1 | Ocean Beach | 🆕 酒店 |
| 2 | Another Life | 🆕 住宅（梦境）+ 🆕 酒店 |
| 3 | Pool Day | 🆕 酒店（泳池） |
| 4 | Company Cars | 🆕 酒店（大堂）+ 🆕 车行（车库） |
| 5 | Lawyer Up | 🆕 办公楼（律所） |
| 6 | Party Hard | ✅ 机场 + 🆕 办公楼（HQ） |
| 7 | Heavy Lifting | 🆕 健身房 + 🆕 仓库 |
| 8 | Photo/Shoot | 🆕 酒店屋顶 + ✅ 停机坪（直升机） |
| 9 | Making Gainz | 🆕 健身房（策划室可用 🆕 仓库） |
| 10 | Blood Sweat and Gear | 🆕 健身房 |
| 11 | Watch It | 🆕 住宅（公寓）+ 街道交易点 |
| 12 | Cash Injections | 🆕 停车场/小巷 |
| 13 | Amateur Hour | 🆕 健身房 + 街道 |
| 14 | Dirty Work | 🆕 酒店（汽车旅馆）+ 制高点 |
| 15 | Too Much Baggage | ✅ 机场（货运区 🆕） |
| 16 | Adventures in Babysitting | 🆕 住宅（豪宅）+ 🆕 夜店 |
| 17 | Fresh Evidence | 🆕 夜店 + 🆕 住宅（豪宅） |
| 18 | Power Play | 🆕 办公楼（水务公司） |
| 19 | Child's Play | 🆕 办公楼 + 🆕 仓库（水泥厂） |
| 20 | Headliners | 🆕 夜店 |
| 21 | Close Surveillance | 🆕 停车场（顶层）+ 无人机（✅ 玩法场地） |
| 22 | Delivery Method | 🆕 办公楼（TSS） |
| 23 | Team Building | 🆕 健身房 + 🆕 拳馆 |
| 24 | Fully Catered | ✅ 机场（货运区 🆕） |
| 25 | VCIA Takedown | ✅ 机场（航站楼/货运站 🆕） |
| 26 | Sunset | 🆕 酒店 + ✅ 码头（船） |
| 27 | Starting From Zero | —（纯剧情，无场地） |

### 6.6 第 5 章映射

| # | 任务 | 建议映射的主设施 |
| --- | --- | --- |
| 1 | Bird in the Hand | 🆕 住宅（顶层公寓）+ ✅ 停机坪 + 海岸警卫队基地（🆕 码头） |
| 2 | Taking Liberties | 🆕 住宅（顶层公寓） |
| 3 | VC Baby | 🆕 住宅 + 🆕 医院 |
| 4 | Doggie Bag | 🆕 仓库 + ✅ 码头（船） |
| 5 | Operation Savage Glory | ✅ 码头 + 桥（✅ 路网）+ ✅ 停机坪（直升机） |
| 6 | Honest Abe | 🆕 办公楼（律所） |
| 7 | Protective Custody | 🆕 办公楼（律所）+ 🆕 医院/警局（过场） |
| 8 | The End of the Road | 🆕 住宅（顶层公寓） |

### 6.7 映射时的三条硬约束

1. **不要编坐标**：上表只给设施类型。具体点位等在纽约底图上选点后由服务端权威写入；在那之前，运行时只能用 `shared/domain/任务绑定表.ts` 的派生锚点（105 个 `玩家出生坐标(种子)` 人行道点，登记在 `docs/D19-证据缺口.md` 第 22 条），并明确标为「当前街区派生的可玩数据」，不得当作真实地点。
2. **现有 8 条任务不与原生任务混用**：`任务领域.ts` 里已有 `welcome-vice-city`、`heist-shop` 等 8 条自定义任务，id 与原生任务不同名；移植时应新增定义，不要改现有 id。
3. **原生地点名不可直接当坐标用**：Key Lento、Port Gellhorn、Ocean Beach 等是 Leonida 地名，本项目的「海滨/码头/机场/郊区」只是类别近似，不是同一地点。

---

## 七、待补充与未核实清单

| 项 | 现状 | 本轮做过什么 |
| --- | --- | --- |
| `Credit Check` 的奖励 | **待补充**。IGN 页面本轮返回 403，只读到摘要与目录，奖励单元格没读到 | 用 curl 直取 403；用 web_fetch 只拿到 1000 字摘要；已在条目里注明 |
| 各任务的失败条件 | 绝大多数**未单列**。IGN 任务页不写失败条件，只在少数任务正文提到「失败/重来」 | 逐页抓取并检索 `fail / restart / game over` 关键词（27 个页面命中），逐条人工判断：**3 条有明确失败/可错过表述，2 条只提到重试条件，其余 98 条标「未单列」** |
| 部分任务的「发布者」 | 少数是**推断**而非原文点名（如 Clean Up After Donnie、Cooties 等），条目里写的是剧情关系 | 以 IGN 的 Starting Objective 与章节列表为准；推断处未标「据原文」 |
| 官方中文任务名 | **无官方中文名**，本表中文名为项目翻译 | 未找到 Rockstar 官方中文任务名来源 |
| 任务地点坐标 | **不存在可核验坐标**，Leonida 地图数据不可授权（见 `docs/D19-证据缺口.md` 第 11 条） | 只写地名与设施类型，不写坐标 |
| 任务总数 | 各站口径冲突（91 / 103 / 109） | 见 0.2 节，采用 IGN 的 103 |
| 可选/陌生人任务 | 本清单**只收主线**；IGN 另有约 20 个 Optional Missions（Get Shirley's Rum、Skunk Apeology 101、McKittrick Farm、UFO Abduction 等） | 未逐条整理，留待单独文档 |
| 奖杯触发点 | 项目旧文档《01-主开发文档》里的奖杯表与本清单章节有出入（如「过个家家」未出现在 IGN 的 103 条主线里） | 以 IGN 任务名为准，旧文档差异未合并 |
