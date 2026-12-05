# 共享账号与联机契约

## 共享认证

共享登录、注册、验证码仍由“和我恋爱吧”提供，GTA6 不复制账号密码逻辑。

- `POST /api/认证/登录`，正文：`shou_ji_hao`、`mi_ma`。
- `POST /api/认证/注册`，正文：`shou_ji_hao`、`yong_hu_ming`、`mi_ma`、`yan_zheng_ma`、`tong_yi_xie_yi`、`chu_sheng_ri_qi`，可选 `jing_wai`、`shi_qu`。
- `POST /api/认证/发送码`，正文：`shou_ji_hao`、`yong_tu`。
- 成功响应：`{ cheng_gong: true, shu_ju: { 令牌, 刷新令牌, 刷新令牌ID, 用户 } }`。
- 受保护接口使用 `Authorization: Bearer <令牌>`。
- JWT 为 HS256，用户身份取 `sub`，兼容 `用户ID`；只接受 `tokenType=access`，拒绝刷新令牌和过期令牌。
- 开发环境的世界服务将 `/api/认证/*` 转发到 `GTA6_AUTH_ORIGIN`，默认 `http://127.0.0.1:3200`（统一账号服务）；浏览器侧地址是 `/GTA6/api/认证/*`，vite 开发代理与服务端反代都带同前缀，线上由 nginx 剥掉 `/GTA6`。
- 反代透传入站请求的 `x-forwarded-for` / `x-real-ip`（缺失时回落到直连对端地址），恋爱吧侧才能拿到真实 IP 做风控与协议留痕。

## GTA6 账号接口

所有接口都要求 Bearer 访问令牌，成功响应为 `{ cheng_gong: true, shu_ju }`，失败响应为 `{ cheng_gong: false, shu_ju: null, code, message, messageKey }`。

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/账号/资料` | 当前玩家资料 |
| GET | `/api/资料/名片/:uuid` | 他人资料及按可见性过滤后的签名 |
| GET | `/api/好友/列表` | 当前好友，`shu_ju.lie_biao` |
| GET | `/api/好友` | 旧路径兼容，返回同上 |
| PUT | `/api/账号/签名` | 正文 `signature`，兼容 `qianMing`、`qian_ming`；最多 500 个字符 |
| GET | `/api/账号/存档` | 当前玩家最近持久化存档 |

好友项字段：`id`、`name`、`yong_hu_ming`、`signature`、`online`、`isFriend`。共享 PostgreSQL 桥直接读取“用户”和“好友申请”表，签名遵循 `gong_kai`、`jin_hao_you`、`jin_bu_fen_ren`。

## 切库（三库同实例）

- `GTA6_DATABASE_URL` 指向 `GTA6` 库，不再指 `HeWoLianAiBa`。账号表 `用户`、`好友申请`、`账号封禁` 在该库里是同名外部表（`postgres_fdw` 映射自 `RanShaoZhiYun`），桥对它们的读写就是普通 SQL。
- 三张 GTA6 表（`GTA6玩家存档`、`GTA6在线状态`、`GTA6玩家反馈`）的外键一律指向 `用户编号`(uuid) 镜像表，不指向 `用户`（外部表不能当外键目标，PG 报 42809）。`docs/数据库迁移.sql` 与 `server/persistence/数据库迁移.ts` 已同步。
- `docs/数据库迁移.sql` 会先建 `用户编号`，再用 `to_regclass` 判定 `用户` 存在时从 `用户` 回填镜像；注册时账号库插 `用户`、项目库插 `用户编号` 各一行，注销时删 `用户编号` 一行由外键级联清 GTA6 数据。
- 封禁校验：验证令牌时查 `账号封禁`，`解封时间` 为空或晚于当前时间即拒绝，返回 401（HTTP）或 `AUTH_FAILED`（WebSocket）。

## 已登记缺口

- 恋爱吧吊销的令牌在 GTA6 侧仍可用到过期：GTA6 没有 Redis 黑名单，只校验签名与 `exp`，两边登录态各存各的。
- `/GTA6/world` 在浏览器侧带前缀，服务端 `WebSocketServer` 的 path 仍是 `/world`，由 nginx 剥前缀；直连 8787 时地址是 `/world`。

## 存档

- 本地默认使用 `data/leonida.sqlite`，可用 `GTA6_SQLITE_PATH` 指定文件；`:memory:` 只用于测试。
- 共享 PostgreSQL 使用 `GTA6_DATABASE_URL`，与共享 JWT 密钥 `GTA6_JWT_SECRET` 配合。
- 首次部署共享数据库前执行 `docs/数据库迁移.sql`，新增“GTA6玩家存档”和“GTA6在线状态”两张表，不改共享业务表数据。
- 世界服务每 1 秒保存在线玩家，最后一个连接断开时立即排队保存。
- 玩家位置和车辆占用只保留在房间进程内；重连使用服务端签发的 `sessionToken`。进程重启后恢复经济、武器、任务、角色、通缉热度等持久字段。

## WebSocket `/world`

首个消息：`{ type: "hello", token, resumeToken? }`。

服务端欢迎消息：`{ type: "welcome", playerId, sessionToken, expiresAt, tickRate: 20, snapshot }`。客户端保存 `sessionToken`，断线重连时放入下一次 `hello.resumeToken`。

快照每 50 ms 广播：`tick`、`serverTime`、`self`、`players`、`entities`、`room`、`missions`、`casino`、`events`。`self` 包含现金、银行、生命、护甲、武器、角色、通缉、任务进度；权威动作结果只在后续快照生效。

| 客户端消息 | 附加字段 |
|---|---|
| `input` | `sequence`、`clientTime`、`moveX`、`moveY`、`lookX`、`lookY`、`actions`、可选 `character` |
| `weapon:equip` | `weaponId` |
| `weapon:reload` | 无 |
| `weapon:fire` | `held: boolean` |
| `vehicle:enter` | `vehicleId` |
| `vehicle:exit` | 无 |
| `mission:accept` | 可选 `missionId`，默认 `welcome-vice-city` |
| `mission:abort` | 无 |
| `casino:buy` | `amount`，现金换筹码 |
| `casino:cashout` | `amount`，筹码换现金 |
| `casino:play` | `gameId: blackjack\|roulette\|slots\|wheel`，`bet` 可选；当前服务端牌桌下注为 100 |
| `shop:buy` | `itemId` |
| `animal:interact` | `animalId`、`interaction: pet\|feed\|praise` |
| `room:invite` | `targetId` |
| `room:accept` | `inviteId` |
| `ping` | `clientTime` |
| `反馈:提交` | `类别`、`正文`、可选 `联系`/`画面`、`客户端时间` |
| `反馈:列表` | 无；只返回当前登录账号的记录，最多 50 条，按服务器时间倒序 |
| `反馈:撤回` | `编号`；只能撤回本人且未回复的反馈，重复撤回幂等 |
| `反馈:已读` | `编号们`（最多 50 个）；只清本人有回复且未读的记录 |

反馈由服务端下发四种结果：`反馈:已收`（提交回执）、`反馈:列表结果`（`记录`、`未读`、`时间`）、`反馈:撤回结果`（`编号`、`状态`）、`反馈:已读结果`（`已读` 条数）。列表/撤回/已读都要求已认证连接；列表与撤回每账号 800ms 内只放行一次，提交另有 60 秒间隔与每日 20 条上限。

动作错误通过快照中的 `room:error` 或保持状态不变体现；非法协议返回 `{ type: "error", code, messageKey }`。房间最多 32 人，邀请 30 秒过期。车辆只能由一人占用，玩家离开房间后释放。

## 玩家反馈（GTA6 玩家端与管理员回复的契约）

`GTA6玩家反馈` 在基础 9 列之外有 5 列，`docs/数据库迁移.sql` 里是 `ADD COLUMN IF NOT EXISTS`，可重复执行：

| 列 | 类型 | 写入方 | 含义 |
|---|---|---|---|
| `管理员回复` | TEXT | 管理端 | 管理员回复正文；NULL 或空串表示还没回复 |
| `回复时间` | TIMESTAMPTZ | 管理端 | 回复时间 |
| `回复管理员` | UUID | 管理端 | 回复人；玩家端不读取、不下发 |
| `玩家已读时间` | BIGINT | 玩家端 | 玩家打开列表看到回复后写入毫秒时间戳；NULL 表示未读 |
| `玩家撤回时间` | BIGINT | 玩家端 | 玩家撤回时写入毫秒时间戳；NULL 表示未撤回 |

状态口径（玩家端展示时**按列推导**，不依赖 `状态` 字符串）：

1. `玩家撤回时间` 非空 → 已撤回
2. `管理员回复` 非空 → 已回复（`玩家已读时间` 为空即未读）
3. `状态 = '处理中'` → 处理中
4. 其余 → 已收到

**管理端写回复只写 `管理员回复`、`回复时间`、`回复管理员`，并把 `状态` 改成 `已回复`。** 不要动 `玩家已读时间` 与 `玩家撤回时间`。管理端现有状态词表 `待处理 / 处理中 / 已回复 / 已关闭` 与本表兼容：`已收到` 视同 `待处理`。

撤回规则：只有 `管理员回复` 为空且 `状态 NOT IN ('处理中','已回复','已关闭')` 的记录可撤回；撤回会写 `玩家撤回时间` 并把 `状态` 改成 `已关闭`，管理端因此把撤回项显示为「已关闭」且不再允许回复。撤回完成后重复撤回仍返回成功（幂等）；已回复/处理中/已关闭的记录撤回返回 `反馈已处理`；别人的记录与不存在的编号一律返回 `反馈不存在`。SQL 用 `UPDATE ... WHERE "编号" = $1 AND "用户id" = $2 AND "管理员回复" IS NULL AND ...`，按编号与登录账号双条件过滤，`玩家撤回时间 = COALESCE("玩家撤回时间", $3)` 保留首次撤回时间。

服务端日志只记录编号、类别、正文长度、条数与未读数，不写正文、联系方式和管理员回复。

## 部署与遗留边界

- 本地 SQLite 已通过文件重建后存档与签名仍存在的行为测试。
- PostgreSQL 桥与建表语句已实现，并已对真实共享库（Docker 容器 `lianaiba-postgres`）完成联调：注册登录、好友、签名、未授权 401、双账号联机、服务端移动、断线存档、重复迁移、列名/索引/未引号查询全部通过，脚本 `node --env-file=.env scripts/数据库实库联调.mjs` 可复跑。
- `casino:play` 当前使用简化服务端随机规则，并非 Leonida 完整牌桌交互；幸运转盘返回不支持结果。
- 共享认证生产模式需要同时运行“和我恋爱吧”认证服务，或由主代理完成同服务反向代理。
