# GTA6 内测版（Leonida 世界）

以《Grand Theft Auto VI》为题材的浏览器 3D 开放世界内测项目：Three.js（WebGPU / TSL）渲染、Vue 3 界面层、Node 服务端（WebSocket 联机 + SQLite / PostgreSQL 存档）。本项目仅为学习与交流用。

## 运行

- Node.js `^20.19.0 || >=22.12.0`
- `npm install`
- `npm run dev`：启动 Vite 开发服务器（127.0.0.1）
- `npm run dev:all`：同时启动客户端与服务端
- `npm run build`：协议校验 + 类型检查 + 生产构建
- `npm start`：启动世界服务端（`server/网络/世界服务.ts`）
- `npm run 桌面壳`：打包 Electron 桌面壳

## 测试与门禁

- `npm test`：全量测试（node:test）
- `npm run lint`：ESLint
- `npm run 门禁`：九道门禁（1 类型检查、2 单元测试、3 代码风格、4 浏览器验收、5 联机验收、6 数据库联调、7 前端构建、8 Vue 类型检查、9 穿模）
- `npm run 门禁:穿模` / `npm run 门禁:穿模:截图`：零穿模门禁与 L3 穿模取证

## 目录

- `client/`：客户端（`world/js` 世界与渲染、`gameplay` 玩法、`ui` Vue 界面层、`phone` 手机、`audio` 音频、`locales` 中英文案）
- `shared/`：前后端共享领域（世界骨架、路网、任务与玩法规则）
- `server/`：世界服务端（房间、网络、持久化）
- `desktop/`：Electron 桌面壳
- `public/`：模型、贴图、字体、图标
- `scripts/`：构建、门禁与取证脚本
- `tests/`：测试
- `docs/`：契约文档与第三方许可全文

## 许可与声明

第三方资产与开源软件许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)，许可全文在 `docs/licenses/`。
