# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

由用户指定以 Slop New York 和 Leonida 为起点，其余工程细节由主代理决定：浏览器原生 ES 模块、Vite、Node 服务端、TypeScript 权威领域层、PostgreSQL 用户数据。技术选型以复用已确认底座和真实账号契约为准。

## Users

使用电脑、手机和 iPad 的 GTA6 玩家。通过登录/注册进入开放世界，探索、驾驶、战斗、完成任务，并与同一世界中的其他玩家互动。

## Product Purpose

在网页中提供尽可能接近 GTA6 的罪恶都市体验；复用 Slop New York 的画面、流式城市、相机和触屏，将 Leonida 的玩法移植为可独立验证、服务端权威的多人领域层。

## Positioning

账号、昵称、签名、好友与“和我恋爱吧”共用；玩家在同一开放世界中互动。原版单机全局暂停改为不暂停世界；玩家状态、经济、伤害和任务进度由服务端确认。

## Operating Context

SlopNewYork、Leonida 为源码基础。运行时必须提供桌面与触屏可用入口，复用“和我恋爱吧”的认证/资料/好友API。原版实机资料用于核验，不凭空声称完整复刻。

## Capabilities and Constraints

- 玩家界面不显示原作没有的“联机版/复刻版/仅供娱乐”等说明。
- 不依赖原版可执行文件、模型或地图数据；使用网页实时渲染和可生成城市内容。
- 支持WebGPU；移动设备需有回退路径或明确能力检查。
- 认证沿用现有手机号、密码、验证码等流程；资料与好友继续从原服务读取。
- 联机服务端负责权威状态和敏感操作，不能信任客户端上报。

## Brand Commitments

GTA6、Leonida、Vice City、Jason、Lucia。所有画面与交互以真实原版实机资料为参照，不将纽约标签或额外声明冒充原作内容。

## Evidence on Hand

- SlopNewYork/README.md、PORTING.md、js/、tests/、LICENSE。
- Leonida/src/、tests/、LICENSE。
- GTA6研究资料/：官方素材包及来源索引（下载完成后核验）。
- 和我恋爱吧/HouDuan/src/routes/认证.ts、资料.ts、好友.ts、middleware/认证.ts。

## Product Principles

- 先打通真实游玩闭环，再扩大内容与地图。
- 复用成熟底座，但隔离上游纽约与单机硬编码。
- 每个玩法域有独立行为测试与独立三轴审查。
- 对外暴露的信息以玩家可见必要内容为限，其余状态留在服务端。

## Accessibility & Inclusion

触屏控件不能遮挡主视野，支持不同屏幕比例、键盘鼠标、手柄；状态文字不能只靠颜色传达。
