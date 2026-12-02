# 共享账号与联机契约

## 共享认证

共享登录、注册、验证码仍由“和我恋爱吧”提供，GTA6 不复制账号密码逻辑。

- `POST /api/认证/登录`，正文：`shou_ji_hao`、`mi_ma`。
- `POST /api/认证/注册`，正文：`shou_ji_hao`、`yong_hu_ming`、`mi_ma`、`yan_zheng_ma`、`tong_yi_xie_yi`、`chu_sheng_ri_qi`，可选 `jing_wai`、`shi_qu`。
- `POST /api/认证/发送码`，正文：`shou_ji_hao`、`yong_tu`。
- 成功响应：`{ cheng_gong: true, shu_ju: { 令牌, 刷新令牌, 刷新令牌ID, 用户 } }`。
- 受保护接口使用 `Authorization: Bearer <令牌>`。
- JWT 为 HS256，用户身份取 `sub`，兼容 `用户ID`；只接受 `tokenType=access`，拒绝刷新令牌和过期令牌。
- 开发环境的世界服务将 `/api/认证/*` 转发到 `GTA6_AUTH_ORIGIN`，默认 `http://127.0.0.1:3000`。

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

动作错误通过快照中的 `room:error` 或保持状态不变体现；非法协议返回 `{ type: "error", code, messageKey }`。房间最多 32 人，邀请 30 秒过期。车辆只能由一人占用，玩家离开房间后释放。

## 部署与遗留边界

- 本地 SQLite 已通过文件重建后存档与签名仍存在的行为测试。
- PostgreSQL 桥与建表语句已实现，并已对真实共享库（Docker 容器 `lianaiba-postgres`）完成联调：注册登录、好友、签名、未授权 401、双账号联机、服务端移动、断线存档、重复迁移、列名/索引/未引号查询全部通过，脚本 `node --env-file=.env scripts/数据库实库联调.mjs` 可复跑。
- `casino:play` 当前使用简化服务端随机规则，并非 Leonida 完整牌桌交互；幸运转盘返回不支持结果。
- 共享认证生产模式需要同时运行“和我恋爱吧”认证服务，或由主代理完成同服务反向代理。
