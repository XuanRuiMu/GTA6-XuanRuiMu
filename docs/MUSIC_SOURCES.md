# 音乐资源核验

核验日期：2026-11-27

## 目标曲目

| 项目名称 | 曲目 | 类型 | 本地文件 | 核验结果 |
|---|---|---|---|---|
| terra up the night | Terran Up the Night | 人声重金属 | 未获取 | 正式名称为 Terran Up the Night，Level 800 Elite Tauren Chieftain 演唱；未找到允许本项目再分发的源文件 |
| Wings of Liberty | Wings of Liberty / Main Title | 纯音乐 | 未获取 | 公开专辑版本时长约 7:15–7:19；找到官方专辑与流媒体页面，但购买/订阅授权不等于随游戏再分发 |
| A Siege of Worlds - Warlords of Draenor | A Siege of Worlds | 纯音乐 | 未获取 | 官方 Bandcamp 单曲标价 $1.50，时长 12:05，页面明确为 all rights reserved；未取得随游戏分发许可 |

## 本轮补充证据

- [Terran Up the Night — StarCraft Wiki](https://starcraft.fandom.com/wiki/Terran_Up_the_Night)：确认歌曲作者、首次演出、游戏内彩蛋与解锁方式；页面没有提供可再分发音频。
- [Terran Up the Night 搜索结果](https://www.youtube.com/watch?v=-8YyzGTidug)：存在现场演唱、游戏剪辑和第三方下载链接；这些页面未给出本项目可再分发的授权。
- [Wings of Liberty 官方专辑时长记录](https://game.ali213.net/forum.php?filter=author&mod=viewthread&orderby=dateline&orderby=dateline&tid=3300940&typeid=239&typeid=239)：曲目 01 为 07:15，与需求约 7:16 接近；页面没有开放再分发许可。
- [Wings of Liberty 流媒体记录](https://www.youtube.com/watch?v=FTrIeJjz0YE)：由 Republic of Music 提供，页面只支持收听，没有文件分发许可。
- [A Siege of Worlds 官方 Bandcamp](https://worldofwarcraft.bandcamp.com/track/warlords-of-draenor-a-siege-of-worlds)：官方单曲，24-bit/44.1kHz 下载，明确标注 all rights reserved。
- [A Siege of Worlds Apple Music](https://music.apple.com/us/song/a-siege-of-worlds/1810430532)：确认 12:05 时长与创作者名单；订阅页面不授予项目再分发权。

## 接入约定

三首曲目继续显示真实名称和播放器入口，`available` 保持 false，状态为“曲目未获取”。不生成替代音频、不把近似曲目标成目标曲目。后续取得权利方明确允许随本项目分发的源文件后，放入 `public/audio/`，在本表补充来源、许可、时长与 SHA-256，再将对应曲目启用。
