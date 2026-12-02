# GTA6 死亡（Wasted）与被捕（Busted）惩罚

> 核验日期：2026-12-02（Asia/Shanghai）
> 范围：只做研究与文档，不改代码、不跑门禁、不起服务。
> 结论先行：**死亡与被捕扣的是同一套钱**——口袋现金全丢、BuckMe 支票账户扣一笔「小额维护费」、家庭储蓄（Family Savings）一分不动。区别主要在车：被捕会把车拖去扣押场，死亡则可能丢掉车里的赃物袋。

## 一、官方口径（游戏内 Help 菜单）

Rockstar 在游戏内 `暂停 → 帮助（Help） → WANTED & HEAT → Wasted & Busted` 页写的是同一句话，覆盖死亡与被捕两种情况。AllThingsHow 在正文里转引了这段帮助文本，并配了游戏内截图：

> “If you're wasted or busted by the cops, you'll lose your pocket cash plus a small BuckMe maintenance fee.”
> “You'll also lose any unowned weapons, and stash bags you were carrying will most likely be lost.”
> “Recover owned weapons from the trunk of your personal vehicle or from an Ammu-Nation weapon locker.”
> “To lessen the risk of losing cash, deposit it at an ATM.”

同一页还有一条和抢劫有关的提示：

> “Tip: Stash bags in your trunk may be lost if you don't escape the cops after hitting a location.”

来源：AllThingsHow《How Much Money Do You Lose When You Die in GTA 6?》https://allthings.how/gta-6-how-much-money-do-you-lose-when-you-die/ （2026-11-25 更新，正文实读，含多张游戏内截图）

**这段是本文件里最接近「官方原文」的证据**：它是游戏内帮助页的转述 + 截图，不是攻略站自己的总结。但它只给「小额（small）」这个量级，**没有给固定金额、比例或公式**。

## 二、三种钱分别怎么处理

GTA6 的钱分成三个池子：口袋现金（Pocket Cash）、BuckMe 支票账户（Checking）、家庭储蓄（Family Savings）。死亡/被捕对三者的处理完全不同。

| 钱在哪 | 死亡（Wasted） | 被捕（Busted） | 来源 |
| --- | --- | --- | --- |
| 口袋现金 | **全部丢失** | **全部丢失** | IGN、Tech4Gamers、Games.gg、AllThingsHow |
| BuckMe 支票账户 | 扣一笔「小额维护费」，余额其余部分保留 | 同样扣一笔小额维护费 | IGN、Tech4Gamers、Games.gg |
| 家庭储蓄 Family Savings | **永不扣除，100% 保留** | **永不扣除，100% 保留** | IGN、Tech4Gamers、AllThingsHow |
| 安全屋藏的钱（safehouse stash） | 不会丢 | 不会丢 | Tech4Gamers、AllThingsHow |

IGN 的原文（死亡与被捕写在同一段）：

> “If you're Busted (arrested) or Wasted (killed) in GTAVI, the following happens: You lose all of your Pocket Cash, which is the money your character is carrying on his person. You lose a small amount of money out of your BuckMe checking account. Note that while you lose some cash from BuckMe, this does not affect your Family Savings account - you keep 100% of what you've saved in there, no matter what.”

来源：IGN《What Happens If You Get Arrested》https://www.ign.com/wikis/gta-6/What_Happens_If_You_Get_Arrested （2026-11-24 更新，正文实读）

Tech4Gamers 的对照表（正文实读）：

| 项目 | Wasted / Busted 之后 |
| --- | --- |
| Pocket cash | All lost |
| BuckMe checking balance | A small maintenance fee is taken |
| Family Savings | Safe, it can never be lost |
| Owned weapons（在 Ammu-Nation 买的） | Recoverable |
| Unowned weapons（地上捡的/临时的） | Lost for good |
| Stash bags of stolen goods | Usually lost |
| Unregistered stolen car | Lost, and its trunk is emptied |
| Registered personal vehicle | Can always be recovered |

来源：Tech4Gamers《GTA 6 What You Lose When Wasted or Busted》https://gta.tech4gamers.com/gta-6/guides/money-lost-wasted-busted/ （正文实读）

### 2.1 口袋现金：上限 $20,000/角色

游戏内 `帮助 → MONEY → Pocket Cash` 页写明：

> “Jason and Lucia can each carry up to $20,000 in pocket cash and it's accepted by most businesses for smaller purchases.”
> “Tip: You can lose all your pocket cash if you're wasted or busted, so it's a good idea to not carry too much.”

来源：同上 AllThingsHow（转引游戏内帮助页 + 截图）

补充机制（Tech4Gamers）：**$1,000 以下的消费才用口袋现金，超过 $1,000 的消费直接走 BuckMe**。所以把钱存银行几乎没有代价，反而是防死亡损失的主要手段。

### 2.2 BuckMe 支票账户：扣多少？

**官方只写「small BuckMe maintenance fee」，没有给固定金额、比例或公式。** 这是本文件最重要的一条「没有答案」的结论。

能拿到的是玩家实机记录的**观测值**（AllThingsHow 正文里的截图数字，我按它给的「扣费」与「扣后余额」算出了隐含比例）：

| 场景 | 口袋现金 | BuckMe 扣费 | 扣后余额 | 隐含扣费比例（我按扣费 ÷ 扣前余额算） |
| --- | --- | --- | --- | --- |
| 早期死亡 | $57 | -$57（这是口袋现金） | — | — |
| 早期死亡 | $253 | -$253（口袋现金） | — | — |
| 早期死亡 | $64 → $59 | 只扣了 $5 | — | 游戏未解释 |
| $0 现金，$14,054 BuckMe | $0 | -$105 | $13,949 | ≈ 0.74% |
| $0 现金（另一例） | $0 | -$242 | $48,164 | ≈ 0.50% |
| $558 现金 + $54,927 BuckMe | -$558（口袋现金） | -$415 | $54,927 | ≈ 0.75% |
| 第 4 章，约 $185,000 BuckMe | $0 | -$931 | $185,303 | ≈ 0.50% |

来源：AllThingsHow（同上，逐张截图转述）。

独立第三方也记录了**不固定**这一事实：

> “The amount varies; $25, $65 and $78 have all been recorded. Your Family Savings account is never charged.”

来源：ViceCityHustle《GTA 6 Wasted and Busted: What You Lose When You Die》https://www.vicecityhustle.com/guides/gta-6-wasted-busted-what-you-lose （2026-11-29 更新，正文实读）

**能说的**：
- 扣费**不是固定值**，至少观测到 $5、$25、$65、$78、$105、$242、$415、$931；
- 扣费随 BuckMe 余额变大而变大，观测到的隐含比例落在 **0.5%–0.75%** 区间（这是我的算术，不是官方公式）；
- **没有任何来源给出计算公式**，也没有来源解释 $64 → $59 那次为什么只扣 $5。

**不能说的**：不能写「固定扣 $X」，也不能写「按 0.5% 扣」。后者只是观测值的反推，且有两组数据对不上。

### 2.3 家庭储蓄：永久安全

三家正文口径一致：Family Savings 永不因死亡/被捕扣款。IGN 的原文是「you keep 100% of what you've saved in there, no matter what」。Tech4Gamers 的表格写「Safe, it can never be lost」。

注意：家庭储蓄**只能存不能取**（项目《02-核心玩法-深度证据》§5.2 已收录 IGN 的「once you deposit money into Family Savings, it cannot be recovered」），所以它不是「保险箱」，而是「不可逆的存钱目标」。

## 三、死亡与被捕的区别

| 维度 | 死亡（Wasted） | 被捕（Busted） | 来源 |
| --- | --- | --- | --- |
| 屏幕 | 红色 Wasted | 蓝色 Busted | Games.gg |
| 口袋现金 | 全失 | 全失 | IGN / Tech4 / Games.gg |
| BuckMe 维护费 | 扣 | 扣 | IGN / Tech4 / Games.gg |
| 家庭储蓄 | 不动 | 不动 | IGN |
| 武器 | 未拥有的丢失，已拥有的可取回 | 同左；**若开自己的车被抓，后备箱里未拥有的武器可能被没收** | Tech4Gamers |
| 载具 | 未登记的赃车丢失、后备箱清空；已登记个人载具可找回 | **被驾驶的车会被拖去扣押场**（impound），车里赃物袋要尽快取回 | Tech4Gamers / Games.gg |
| 投降（R1/RB） | — | 投降不改变结果，照样被捕、照样扣钱 | IGN / Tech4 |
| 犯罪档案 | 不影响 Criminal Profile | 主动投降不影响 Criminal Profile | Tech4Gamers / Games.gg |

Games.gg 的对照表（正文实读）：

| 身上有什么 | 死亡时 | 被捕时 |
| --- | --- | --- |
| Pocket cash | Lost | Lost |
| Temporary or unowned weapons | Lost | Lost |
| Stash bags in the vehicle you are driving | Bags and their contents are lost | Recover stored items by retrieving the impounded vehicle promptly |

来源：Games.gg《What Happens When You Die or Get Arrested in GTA 6?》https://games.gg/grand-theft-auto-vi/guides/what-happens-when-you-die-or-get-arrested-in-gta-6/ （正文实读）

### 3.1 被捕独有的额外损失

- **车被扣**：你被抓时开的车会被警察拖到扣押场；车里有赃物袋就要尽快去取（Tech4Gamers、Games.gg）。
- **后备箱武器可能被没收**：Tech4Gamers 原文「If you're caught while driving your own car, the police can take any unowned weapons stored in its trunk.」
- **取车要花钱**：剧情后期可用 Scooter Bros App 付费把被扣的个人载具取回（Tech4Gamers）。
- **挣扎可能保住东西**：Games.gg 称在戴上手铐前挣扎/挣脱成功可以保住钱与装备，但会提升通缉等级——**这是单一来源，未核实**，不建议当规则实现。

### 3.2 死亡独有的额外损失

- **车里的赃物袋**：死亡时如果赃物袋在车上，袋子和里面的东西会丢（Tech4Gamers 表格、Games.gg）。
- **未登记的赃车**：丢失，且后备箱被清空（Tech4Gamers）。

### 3.3 一个旧口径的冲突：被捕后回哪里

- 发售版多数攻略口径：**回到最近的安全地点/安全屋**（Tech4Gamers、Games.gg；项目旧文档《06-彩蛋细节》引游侠也是「最近的安全屋」）。
- 预览期口径：ViceCityHustle 转引 Rob Nelson 对 IGN 的说法「Busted 是重开并在警局重生，和以前一样」——**这是发售前的采访转述，本轮没找到原始 IGN 采访页，低置信**。

**建议**：复刻按「最近安全屋/安全点」实现，把「警局」留作可配置项。

## 四、武器与载具

### 4.1 武器

| 类型 | 死亡/被捕后 | 怎么拿回来 |
| --- | --- | --- |
| 已拥有（在 Ammu-Nation 买的） | 保留所有权，从装备栏消失 | 打开个人载具后备箱，或到任意 Ammu-Nation 的武器柜免费取回 |
| 未拥有（地上捡的、敌人掉的、临时武器） | **永久丢失** | 拿不回来，只能重新捡/买 |
| 弹药 | 未找到「死亡后弹药如何处理」的一手说明 | **待补充** |

来源：Tech4Gamers（同上）；IGN 在 2.1 引用的帮助页原文「Recover owned weapons from the trunk of your personal vehicle or from an Ammu-Nation weapon locker」；Game8 的说法（“Any temporary or unowned weapons currently held are lost upon death”）本轮页面被 403 挡住，只见于搜索结果摘要与项目《02-核心玩法-深度证据》§3.5 的转引。

### 4.2 载具

| 类型 | 死亡 | 被捕 |
| --- | --- | --- |
| 已登记的个人载具 | 可找回 | 被拖到扣押场，可付费取回 |
| 未登记的赃车 | 丢失，后备箱清空 | 被拖到扣押场（车本身还在） |

来源：Tech4Gamers（同上）。

## 五、和第 1 章结尾的「强制清空」不是一回事

第 1 章结束时剧情会强制清掉一批资产，**这跟死亡惩罚无关，但很容易被玩家混为一谈**：

> “At the end of Chapter 1 the story takes away the safehouse, your pocket money, the stash and your personal vehicle. Family Savings, unique weapons and your relationship level with Lucia carry over”

来源：The Games Wiki《Economy and Properties》https://thegameswiki.com/gta6/wiki/economy-and-properties （转引自项目《02-核心玩法-深度证据》§5.1；本轮未重新打开该页）

Tech4Gamers 也单独提醒：

> “The end of Chapter 1 wipes your pocket cash and checking balance whether you die or not.”

来源：Tech4Gamers（同上，正文实读）

**结论**：第 1 章结尾是剧情脚本清空（口袋现金 + 支票余额 + 安全屋 + 个人载具），家庭储蓄与独特武器保留。写实现时不要把它并入死亡惩罚逻辑。

## 六、把「小额」落到实现上的建议

因为官方只给「小额维护费」，本项目只能做成**可配置**，并明确标注「可玩参数、非原游戏数值」：

1. **口袋现金**：死亡/被捕清零（这条有官方帮助页与三家正文支撑，可以照做）。
2. **BuckMe 支票**：扣一笔费用，建议暴露成配置项：
   - 方案 A：固定小额（例如 $25）；
   - 方案 B：余额百分比（例如 0.5%，上限可设）；
   - 方案 C：分段阶梯（小额固定，大额按比例）。
   三个方案都**不是**原游戏公式，必须在文档/UI 里标注。
3. **家庭储蓄**：任何情况下不扣（这条可以硬编码）。
4. **武器**：只丢未拥有的；已拥有的从载具后备箱/武器店柜子取回。
5. **载具**：被捕时把当前载具标记为「扣押」，死亡时按是否登记区分处理。
6. **赃物袋**：死亡时若在载具上则清空；被捕时保留在扣押车里，取车可取回。

项目现状（供接手的线程参考）：`docs/D19-证据缺口.md` 第 4 条记录「死亡手续费金额」为待补充，代码侧 `世界房间.死亡()` 只做状态与通缉清理，未含扣费。本文件不改变这个结论，只把「能确认的部分」与「观测值」补齐。

## 七、来源与核验记录

### 7.1 本轮实际打开并读到正文的页面

| 来源 | URL | 状态 |
| --- | --- | --- |
| IGN《What Happens If You Get Arrested》 | https://www.ign.com/wikis/gta-6/What_Happens_If_You_Get_Arrested | 200，正文实读 |
| Tech4Gamers《What You Lose When Wasted or Busted》 | https://gta.tech4gamers.com/gta-6/guides/money-lost-wasted-busted/ | 200，正文实读 |
| AllThingsHow《How Much Money Do You Lose When You Die in GTA 6?》 | https://allthings.how/gta-6-how-much-money-do-you-lose-when-you-die/ | 200（curl 403，web_fetch 成功），正文实读，含游戏内截图 |
| Games.gg《What Happens When You Die or Get Arrested in GTA 6?》 | https://games.gg/grand-theft-auto-vi/guides/what-happens-when-you-die-or-get-arrested-in-gta-6/ | 200，正文实读 |
| ViceCityHustle《GTA 6 Wasted and Busted: What You Lose When You Die》 | https://www.vicecityhustle.com/guides/gta-6-wasted-busted-what-you-lose | 200，正文实读 |

### 7.2 本轮没打开、只作转引的来源

| 来源 | URL | 情况 |
| --- | --- | --- |
| Game8《Death Penalty: What Happens When You Die?》 | https://game8.co/games/GTA-6/archives/638541 | curl 403；正文只见于搜索结果摘要与项目《02》§3.5 转引 |
| Game8《What Happens When You Get Arrested? (Busted)》 | https://game8.co/games/GTA-6/archives/638328 | 未打开；只在搜索摘要里见到表格片段 |
| GTABase《How To Make Money In GTA 6》 | https://www.gtabase.com/articles/gta-6/how-to-make-money-in-gta-6-full-money-making-guide | curl 403（Cloudflare）；口径来自项目《02》§5.1 |
| GTA BOOM BuckMe 指南 | https://www.gtaboom.com/gta-6-buckme-guide-how-the-family-savings-milestones-work-2990 | 未打开；口径来自项目《02》§5.4 |
| The Games Wiki《Economy and Properties》 | https://thegameswiki.com/gta6/wiki/economy-and-properties | 未打开；口径来自项目《02》§5.1 |
| 游侠《GTA6 死亡机制》 | https://gl.ali213.net/html/2026-11/1827831.html | 未打开；口径来自项目《06-彩蛋细节》§5 |

### 7.3 冲突清单（并列保留，不合并）

1. **「口袋现金全失」vs「只失 $1,000 以下的部分」**
   - 全失：IGN、Tech4Gamers、Games.gg、AllThingsHow、游戏内帮助页。
   - 部分失：GTA BOOM 的「Pocket cash under $1,000 is the part you lose on death」（转引自项目《02》§5.4）。
   - 采信：**全失**（5 比 1，且有游戏内帮助页原文）。GTA BOOM 那句很可能是把「$1,000 以下用现金消费」的规则写串了。
2. **BuckMe 扣费金额**：无任何来源给公式；观测值 $5–$931 不等。见 §2.2。
3. **被捕后重生点**：最近安全屋 vs 警局。见 §3.3。
4. **弹药是否随死亡损失**：没有任何一手说明。**待补充**。

## 八、待补充清单

| 项 | 现状 | 下一步 |
| --- | --- | --- |
| BuckMe 维护费的官方公式/上限 | 官方只写「small」，玩家观测 $5–$931 不等 | 需要 Rockstar 官方说明或更大样本的实机记录 |
| 弹药损失规则 | 无一手来源 | 待实机验证或攻略站专页 |
| 被捕后重生点 | 两套口径 | 以发售版实机为准 |
| 未被捕但车被拖走（弃车逃跑）的取回费用 | Tech4Gamers 只说「付费」，无数字 | 待补充 |
| 「挣扎脱捕可保钱」 | 仅 Games.gg 一家 | 未核实，不建议实现 |
