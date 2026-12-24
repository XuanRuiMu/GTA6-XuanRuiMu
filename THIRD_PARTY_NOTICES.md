# 第三方资源与许可声明

本文件列出本项目使用的第三方资产、代码与数据，以及各自的许可与署名要求。许可全文在 `docs/licenses/`，可直接放进游戏内“关于 / 许可”页的文案见 §8。

最后核对：2026-12-24。

## 1. 开源软件（MIT）

| 组件 | 版权 | 用途 | 备注 |
|---|---|---|---|
| three.js（0.187.0，CDN 固定 commit `8b92052…`） | © 2010-2026 three.js authors | 渲染引擎 | MIT；通过 jsDelivr 加载，需在关于页保留声明 |
| Slop New York | © 2026 Mr.doob | 城市渲染底座 | MIT；`client/world/js` 下 51 个文件为其衍生作品，`client/ui/基础样式.css` 为其样式表 |
| express | © OpenJS Foundation 及贡献者 | HTTP 服务端 | MIT；仅服务端运行 |
| ws | © Einar Otto Stangvik 及贡献者 | WebSocket | MIT；仅服务端运行 |
| pg | © Brian Carlson 及贡献者 | PostgreSQL 客户端 | MIT；仅服务端运行 |
| jsonwebtoken | © Auth0 及贡献者 | 令牌签发 | MIT；仅服务端运行 |
| libphonenumber-js | © Catamphetamine 及贡献者 | 手机号校验 | MIT；仅服务端运行 |
| vue（3.5.48） | © 2018-present Yuxi (Evan) You | 客户端 UI 框架（Vue 3） | MIT；仅随客户端打包，服务器不装 |
| reka-ui（2.12.0） | © 2023 UnoVue | 无样式 UI 原语底座（Tabs/Select/Switch/Slider/Dialog/Checkbox 等） | MIT；仅随客户端打包 |
| motion-v（2.15.0） | © 2024 Rick Huang | Vue 动效引擎（Motion/AnimatePresence/MotionConfig） | MIT；仅随客户端打包 |
| @vueuse/core（14.4.0） | © 2019-present Anthony Fu | Vue 组合式工具集（显式钉单份） | MIT；仅随客户端打包 |
| @animate-ui/vue（2.4.7） | © 2025 Elliot Sutton | Reka 原语的动效壳（headless，无 Tailwind） | MIT + Commons Clause：仅作为应用组成部分随包使用，不单独转售/再分发组件本体；仅随客户端打包 |
| @vitejs/plugin-vue（6.1.2）、vue-tsc（3.4.4）、eslint-plugin-vue（10.14.0）、vue-eslint-parser（10.5.1） | 各自作者 | 构建、类型检查与代码风格 | MIT；仅开发/构建时使用 |
| eslint、vite、vitest、typescript-eslint、tsx、@types/* | 各自作者 | 构建与测试 | MIT；仅开发时使用 |

MIT 许可全文：`docs/licenses/MIT-three.js.txt`、`docs/licenses/MIT-SlopNewYork.txt`、`docs/licenses/MIT-vue.txt`、`docs/licenses/MIT-reka-ui.txt`、`docs/licenses/MIT-motion-v.txt`、`docs/licenses/MIT-vueuse.txt`；`@animate-ui/vue` 的 MIT + Commons Clause 全文：`docs/licenses/MIT-CommonsClause-animate-ui.txt`。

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
| `public/models/Jason.glb` | Jason (GTA VI) | mukaloko73 | **CC BY-NC 4.0** | 减面、贴图压缩 | **仅内测版使用；公开版必须移除** |

CC BY 4.0 全文：`docs/licenses/CC-BY-4.0.txt`；CC BY-NC 4.0 全文：`docs/licenses/CC-BY-NC-4.0.txt`。

说明：Jason 与 Lucia 是 GTA VI 角色的粉丝二创，上传者的 CC 许可只覆盖其本人制作的网格与贴图，不覆盖 Rockstar 的角色形象权。公开版必须替换为原创角色。

## 4. 载具

| 文件 | 名称 | 版权 | 许可 | 商标说明 |
|---|---|---|---|---|
| `public/models/CarConcept.glb` | Car Concept | © 2024 Darmstadt Graphics Group GmbH；模型与贴图：Eric Chadwick | CC BY 4.0 | 车身含 Khronos 标志（© 2015 Khronos Group）与 3D Commerce 标志（© 2017 Khronos Group），为商标，仅在本模型内按 Khronos 使用指南展示 |

署名文本：`Car Concept — CC BY 4.0，© 2024 Darmstadt Graphics Group GmbH，模型与贴图：Eric Chadwick，https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept`

商标限制原文：“The model license does not confer any usage rights on the Mark beyond that specified in the Guidelines. In particular, there is no right to use the Mark in any other context based on the usage here.”

## 5. 地图与城市数据

| 数据 | 文件 | 来源 | 许可 |
|---|---|---|---|
| 世界骨架、六区陆地轮廓、水域孔洞、路网、地标、地名 | `shared/domain/世界骨架.ts`、`世界骨架数据.ts`、`世界路网.ts`、`世界地名.ts`、`海岸线段.json` | 本项目程序化生成（Leonida 六区虚构世界，无第三方数据） | 项目自有 |
旧 NYC 数据（NYC Open Data + OpenStreetMap 派生）已在 L1.1 删除，不再随仓库分发：`client/world/js/建筑地理数据.js`、`building-geodata.bin.gz`、`树木地理数据.js`、`tree-geodata.bin.gz`、`地铁地理数据.js`、`地铁入口.js`、`纽约地图.js`、`罪恶都市地名.js`、`纽约地理数据.js`。

`docs/licenses/ODbL-1.0.txt` 仅作已删除数据的许可存档（原文取自 https://opendatacommons.org/licenses/odbl/odbl-10.txt）。

## 6. 字体（OFL 1.1）

| 字体 | 设计者 | 版权 | 许可 | 使用方式 |
|---|---|---|---|---|
| Barlow Condensed | Jeremy Tribby | © 2017 The Barlow Project Authors | SIL OFL 1.1 | 自托管 `public/fonts/barlow-condensed-{500,600,700,800,900}.woff2`，`@font-face` 在 `client/styles/字体.css` |
| Overpass | Delve Withrington、Dave Bailey、Thomas Jockin | © 2021 The Overpass Project Authors | SIL OFL 1.1（双许可 OFL/LGPL） | 自托管 `public/fonts/overpass-variable.woff2`（400–700），同上 |

OFL 全文：`docs/licenses/OFL-1.1-Barlow-Condensed.txt`、`docs/licenses/OFL-1.1-Overpass.txt`。

说明：字体自托管，必须随附上述 OFL 文本并保留版权行，且不得单独售卖字体。

## 7. 音频

- 环境音、脚步、枪声等由 WebAudio 实时合成（`client/world/js/音频合成.js` 等），不含第三方采样，无署名要求。
- 三首音乐曲目（Terran Up the Night、Wings of Liberty、A Siege of Worlds）**没有取得再分发许可，仓库内没有音频文件**。取得书面许可前不得补入音频文件。

## 8. 可直接使用的关于页文案

```text
【开源软件】
本作使用以下开源软件：
· three.js — MIT License，© 2010-2026 three.js authors，https://threejs.org
· Rapier（@dimforge/rapier3d-compat）— Apache License 2.0，© Dimforge，https://rapier.rs
· Slop New York — MIT License，© 2026 Mr.doob，https://github.com/mrdoob/slop-newyork
· Draco — Apache License 2.0，© Google，https://github.com/google/draco
· Vue、Reka UI、motion-v、@vueuse/core、@animate-ui/vue — MIT（@animate-ui/vue 为 MIT + Commons Clause），仅随客户端打包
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
· 世界骨架、六区陆地轮廓、水域孔洞、路网、地标与地名由本项目程序化生成（虚构世界，无第三方数据）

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
| ODbL 1.0 | `docs/licenses/ODbL-1.0.txt` | 已删除的 OSM 派生数据（L1.1 起不再分发，仅存档） |
| CC BY 4.0 | `docs/licenses/CC-BY-4.0.txt` | Lucia、CasualMan/Woman、CarConcept |
| CC BY-NC 4.0 | `docs/licenses/CC-BY-NC-4.0.txt` | Jason（仅内测） |
| SIL OFL 1.1 | `docs/licenses/OFL-1.1-Barlow-Condensed.txt`、`docs/licenses/OFL-1.1-Overpass.txt` | 两支字体 |
| MIT | `docs/licenses/MIT-three.js.txt`、`docs/licenses/MIT-SlopNewYork.txt`、`docs/licenses/MIT-vue.txt`、`docs/licenses/MIT-reka-ui.txt`、`docs/licenses/MIT-motion-v.txt`、`docs/licenses/MIT-vueuse.txt` | three.js、Slop New York、vue、reka-ui、motion-v、@vueuse/core |
| MIT + Commons Clause | `docs/licenses/MIT-CommonsClause-animate-ui.txt` | @animate-ui/vue |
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


## 11. 手机外壳与液态玻璃（MIT）

| 组件 | 版权 | 用途 | 备注 |
|---|---|---|---|
| MechtaFork/iOSDemo（`ios26/src`） | Copyright (c) 2026 Alex | 手机外壳、锁屏、主屏、控制中心、通知中心、切换器、壁纸与图标视觉移植 | MIT；已改写为 TypeScript 模块并接入本项目手机系统 |
| MechtaFork/LiquidGlass | Copyright (c) 2026 Alex | 液态玻璃折射滤镜（SDF 距离场、位移/高光/阴影贴图与 SVG 滤镜链） | MIT；已移植为 `client/phone/玻璃.ts`，低画质与减少动效时降级为轻玻璃 |

MIT License

Copyright (c) 2026 Alex

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
