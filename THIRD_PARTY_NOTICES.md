# 第三方资源与许可声明

本文件列出本项目使用的第三方资产、代码与数据，以及各自的许可与署名要求。许可全文在 `docs/licenses/`，可直接放进游戏内“关于 / 许可”页的文案见 §8。

最后核对：2026-12-02。资产明细、来源 URL、是否修改、风险等级见 `docs/资产许可台账.md`。

## 1. 开源软件（MIT）

| 组件 | 版权 | 用途 | 备注 |
|---|---|---|---|
| three.js（0.187.0，CDN 固定 commit `8b92052…`） | © 2010-2026 three.js authors | 渲染引擎 | MIT；通过 jsDelivr 加载，需在关于页保留声明 |
| Slop New York | © 2026 Mr.doob | 城市渲染底座 | MIT；`client/world/js` 下 51 个文件为其衍生作品 |
| express | © OpenJS Foundation 及贡献者 | HTTP 服务端 | MIT；仅服务端运行 |
| ws | © Einar Otto Stangvik 及贡献者 | WebSocket | MIT；仅服务端运行 |
| pg | © Brian Carlson 及贡献者 | PostgreSQL 客户端 | MIT；仅服务端运行 |
| jsonwebtoken | © Auth0 及贡献者 | 令牌签发 | MIT；仅服务端运行 |
| libphonenumber-js | © Catamphetamine 及贡献者 | 手机号校验 | MIT；仅服务端运行 |
| eslint、vite、vitest、typescript-eslint、tsx、@types/* | 各自作者 | 构建与测试 | MIT；仅开发时使用 |

MIT 许可全文：`docs/licenses/MIT-three.js.txt`、`docs/licenses/MIT-SlopNewYork.txt`。

## 2. 开源软件（Apache-2.0 / BSD-2-Clause）

| 组件 | 版权 | 用途 | 许可 |
|---|---|---|---|
| Rapier（@dimforge/rapier3d-compat 0.21.0） | © Dimforge | 物理引擎 | Apache-2.0 |
| Draco（`public/models/decoders/`） | © Google | 网格压缩解码 | Apache-2.0 |
| dotenv | © Scott Motte 及贡献者 | 环境变量加载（仅服务端） | BSD-2-Clause |
| typescript、playwright | © Microsoft | 类型检查、浏览器验收（仅开发） | Apache-2.0 |

Apache-2.0 全文：`docs/licenses/Apache-2.0.txt`。

## 3. 人物模型

| 文件 | 名称 | 作者 | 许可 | 修改情况 | 署名要求 |
|---|---|---|---|---|---|
| `public/models/CasualMan.glb` | Casual Man | vinish.dev | CC BY 4.0 | 未修改 | 署名 vinish.dev + 许可链接 |
| `public/models/CasualWoman.glb` | Casual Woman | vinish.dev | CC BY 4.0 | 未修改 | 同上 |
| `public/models/Lucia.glb` | gta 6 Lucia | Uususykoolaid | CC BY 4.0 | 减面、贴图压缩 | 署名作者 + 许可链接 + 注明修改 |
| `public/models/source/lucia/textures/22_Bandana…jpeg` | Lucia 分件贴图 | Uususykoolaid | CC BY 4.0 | 未修改 | 同上 |
| `public/models/Jason.glb` | Jason (GTA VI) | mukaloko73 | **CC BY-NC 4.0** | 减面、贴图压缩 | **仅内测版使用；公开版必须移除** |

CC BY 4.0 全文：`docs/licenses/CC-BY-4.0.txt`；CC BY-NC 4.0 全文：`docs/licenses/CC-BY-NC-4.0.txt`。

说明：Jason 与 Lucia 是 GTA VI 角色的粉丝二创，上传者的 CC 许可只覆盖其本人制作的网格与贴图，不覆盖 Rockstar 的角色形象权。公开版必须替换为原创角色，详见 `docs/免费人物模型选型.md`。

## 4. 载具

| 文件 | 名称 | 版权 | 许可 | 商标说明 |
|---|---|---|---|---|
| `public/models/CarConcept.glb` | Car Concept | © 2024 Darmstadt Graphics Group GmbH；模型与贴图：Eric Chadwick | CC BY 4.0 | 车身含 Khronos 标志（© 2015 Khronos Group）与 3D Commerce 标志（© 2017 Khronos Group），为商标，仅在本模型内按 Khronos 使用指南展示 |

署名文本：`Car Concept — CC BY 4.0，© 2024 Darmstadt Graphics Group GmbH，模型与贴图：Eric Chadwick，https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept`

商标限制原文：“The model license does not confer any usage rights on the Mark beyond that specified in the Guidelines. In particular, there is no right to use the Mark in any other context based on the usage here.”（`LICENSES/LicenseRef-LegalMark-Khronos.txt`）

## 5. 地图与城市数据

| 数据 | 文件 | 来源 | 许可 |
|---|---|---|---|
| 建筑轮廓与高度 | `client/world/js/building-geodata.bin.gz`、`SlopNewYork/js/building-geodata.bin.gz` | NYC Open Data（BUILDING，数据集 5zhs-2jue）+ OpenStreetMap | NYC Open Data 条款 + ODbL 1.0 |
| 行道树 | `client/world/js/tree-geodata.bin.gz`、`SlopNewYork/js/tree-geodata.bin.gz` | NYC Open Data（Forestry Tree Points，hn5i-inap） | NYC Open Data 条款 |
| 街道中心线、行政区界、公园、码头、地标轮廓、新泽西岸线 | `client/world/js/nyc-geodata.js`、`SlopNewYork/js/nyc-geodata.js`、`landmarks.js`、`city-config.js` | NYC DCP Borough Boundaries、NYC Street Centerline（CSCL）、NYC Parks Properties（NYC Open Data）+ OpenStreetMap | NYC Open Data 条款 + ODbL 1.0 |
| 地铁站与出入口 | `client/world/js/subway-geodata.js` | MTA Subway Entrances and Exits（data.ny.gov，i9wp-a4ja） | 纽约州开放数据平台条款（本轮未取到正文） |

ODbL 的两条义务：**署名**（© OpenStreetMap contributors）与 **相同方式共享**（基于 OSM 数据生成的数据库，分发时同样以 ODbL 提供）。本项目的 `building-geodata.bin.gz`、`nyc-geodata.js`、`tree-geodata.bin.gz`、`subway-geodata.js` 及 `landmarks.js`/`city-config.js` 中的地标数据属于上述衍生数据库。

ODbL 1.0 全文：`docs/licenses/ODbL-1.0.txt`（原文取自 https://opendatacommons.org/licenses/odbl/odbl-10.txt）。

## 6. 字体（OFL 1.1）

| 字体 | 设计者 | 版权 | 许可 | 使用方式 |
|---|---|---|---|---|
| Barlow Condensed | Jeremy Tribby | © 2017 The Barlow Project Authors | SIL OFL 1.1 | `index.html` 从 Google Fonts CDN 加载（500/600/700/800/900） |
| Overpass | Delve Withrington、Dave Bailey、Thomas Jockin | © 2021 The Overpass Project Authors | SIL OFL 1.1（双许可 OFL/LGPL） | 同上（600/700） |

OFL 全文：`docs/licenses/OFL-1.1-Barlow-Condensed.txt`、`docs/licenses/OFL-1.1-Overpass.txt`。

说明：当前没有自托管字体文件；若改为自托管，必须随附上述 OFL 文本并保留版权行，且不得单独售卖字体。

## 7. 音频

- 环境音、脚步、枪声等由 WebAudio 实时合成（`client/world/js/audio-synthesis.js` 等），不含第三方采样，无署名要求。
- 三首音乐曲目（Terran Up the Night、Wings of Liberty、A Siege of Worlds）**没有取得再分发许可，仓库内没有音频文件**，目录状态为 `missing`。取得书面许可前不得补入音频文件。详见 `docs/MUSIC_SOURCES.md`。

## 8. 可直接使用的关于页文案

```text
【开源软件】
本作使用以下开源软件：
· three.js — MIT License，© 2010-2026 three.js authors，https://threejs.org
· Rapier（@dimforge/rapier3d-compat）— Apache License 2.0，© Dimforge，https://rapier.rs
· Slop New York — MIT License，© 2026 Mr.doob，https://github.com/mrdoob/slop-newyork
· Draco — Apache License 2.0，© Google，https://github.com/google/draco
· Express、ws、pg、dotenv、jsonwebtoken、libphonenumber-js — MIT / BSD-2-Clause，仅服务端运行

【人物模型】
· Casual Man / Casual Woman — CC BY 4.0，作者 vinish.dev，https://vinish.dev/free-3d-models/people（未修改）
· gta 6 Lucia — CC BY 4.0，作者 Uususykoolaid，Sketchfab（已修改：减面、贴图压缩）

【载具】
· Car Concept — CC BY 4.0，© 2024 Darmstadt Graphics Group GmbH；模型与贴图：Eric Chadwick；
  https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept
  模型中的 Khronos 标志（© 2015 Khronos Group）与 3D Commerce 标志（© 2017 Khronos Group）
  为商标，仅在本模型内按 Khronos 使用指南展示。

【地图与城市数据】
· 建筑轮廓与高度、行道树：NYC Open Data（BUILDING、Forestry Tree Points），https://data.cityofnewyork.us
· 地铁出入口：MTA Subway Entrances and Exits，https://data.ny.gov
· 街道中心线、公园、码头、地标轮廓、新泽西岸线等：© OpenStreetMap contributors，
  Open Database License (ODbL) 1.0，https://www.openstreetmap.org/copyright
· 本作包含基于上述数据生成的衍生数据库（building-geodata、nyc-geodata、tree-geodata、
  subway-geodata、landmarks），该部分同样以 ODbL 1.0 提供。

【字体】
· Barlow Condensed — SIL Open Font License 1.1，© 2017 The Barlow Project Authors
· Overpass — SIL Open Font License 1.1，© 2021 The Overpass Project Authors

【音频】
· 环境音与音效由 WebAudio 实时合成，不含第三方采样
· 音乐曲目：暂无（未取得再分发许可）
```

公开版还需删掉文案中不存在的行（当前文案已不含 Jason；若内测版要显示，请单独加“仅内测使用”并注明公开版移除）。

## 9. 按许可归档的文件

| 许可 | 文件 | 覆盖对象 |
|---|---|---|
| ODbL 1.0 | `docs/licenses/ODbL-1.0.txt` | OSM 派生数据库 |
| CC BY 4.0 | `docs/licenses/CC-BY-4.0.txt` | Lucia、CasualMan/Woman、CarConcept |
| CC BY-NC 4.0 | `docs/licenses/CC-BY-NC-4.0.txt` | Jason（仅内测） |
| SIL OFL 1.1 | `docs/licenses/OFL-1.1-Barlow-Condensed.txt`、`docs/licenses/OFL-1.1-Overpass.txt` | 两支字体 |
| MIT | `docs/licenses/MIT-three.js.txt`、`docs/licenses/MIT-SlopNewYork.txt` | three.js、Slop New York |
| Apache-2.0 | `docs/licenses/Apache-2.0.txt` | Rapier、Draco |

## 10. 尚未登记来源、公开版前必须替换的资产

| 文件 | 状态 |
|---|---|
| `public/textures/asphalt-diffuse.jpg` | 来源不明；未经证实不得按 CC0 使用 |
| `public/textures/bark-diffuse.jpg` | 同上 |
| `public/textures/pavement-diffuse.jpg` | 同上 |
| `public/textures/plaster-diffuse.jpg` | 同上 |
| `public/images/login-cover.jpg` | GTA VI 品牌主视觉，无授权 |
| `public/images/login-wechat-button.png`、`login-qq-button.png` | 腾讯商标，无授权 |

处置工单见 `docs/资产替换清单.md`。
