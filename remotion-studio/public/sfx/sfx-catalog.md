# TalkCutter AI 音效库速查表 (`sfx-catalog.md`)

- **音频规格**：`44100Hz` / `16-bit` / `2ch WAV`（去头尾静音 + 活跃 RMS 归一化至 `-16 dBFS` / 峰值上限 `-1.5 dBFS` + `5ms` 防爆音淡入淡出）
- **总条数**：`41` 条（最后更新：`2026-12-05T03:17:05+08:00`）
- **卡点模式说明**：`start` = 音效起点对齐目标时间 `atSec`；`peak` = 音效能量峰值 `peakOffsetSec` 对齐目标时间 `atSec`（Remotion `SfxTrack` 自动前移起播，适合转场“唰/呼/闪光”类音效）。

## 按场景分类速查

### `transition` — 转场/切镜/闪回（高音闪光、唰、呼、翻页、闪回）

| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sfx_01_shimmer_flash_transition` | **高音闪光转场**（闪光转场/开场钩子） | 钩子｜`钩子、开场、转场、闪光、亮眼` | `1.05s` / pk `0.29s` / `peak` | `0.36` | `cream-knowledge-host`, `editorial-kinetic-serif` | `transition:flash_white`, `editorial:opening_promise`, `cream:hero_title_bar` |
| `sfx_11_flashback_whoosh` | **闪回**（闪回转场/回溯） | 强调问题｜`强调问题、闪回、回忆、复盘、案例切入` | `1.02s` / pk `0.24s` / `peak` | `0.38` | `cream-knowledge-host`, `editorial-kinetic-serif` | `transition:flash_white`, `transition:dim_focus`, `broll:cut` |
| `sfx_18_book_page_flip` | **书本翻页声**（翻页声/翻书） | 出现知识卡片、画面切换｜`知识卡片、画面切换、翻页、板书、章节切换` | `0.65s` / pk `0.38s` / `start` | `0.42` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:cream_board_pip`, `visualCard:bullet_list_card`, `editorial:chapter_intro` |
| `sfx_19_quick_whoosh_shua` | **唰**（快唰转场/轻划转场） | 转场｜`转场、切换、快切、B-roll切入、滑入` | `0.38s` / pk `0.07s` / `peak` | `0.40` | `cream-knowledge-host`, `editorial-kinetic-serif` | `transition:wipe_slide`, `transition:zoom_pulse`, `broll:fullscreen` |
| `sfx_28_deep_whoosh_hu` | **“呼”的转场音效**（呼转场音效/呼） | 转场｜`转场、大章节切换、景别切换、B-roll转场、推进` | `1.34s` / pk `0.31s` / `peak` | `0.38` | `cream-knowledge-host`, `editorial-kinetic-serif` | `transition:wipe_slide`, `transition:zoom_pulse`, `broll:fullscreen` |

### `ui_pop` — UI 提示/知识点/文字弹出（Ding、叮叮叮、啵、鼠标单击、嘟咚、打响指、UI滑动）

| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sfx_13_cute_ding` | **Ding，可爱提示音**（Ding可爱提示音/叮） | 出现知识点｜`知识点、提示、灵感、干货、方法` | `1.02s` / pk `0.09s` / `start` | `0.38` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:cream_board_pip`, `editorial:bookmark`, `callout:badge_pill` |
| `sfx_16_triple_ding` | **叮叮叮**（三连叮/连续提示音） | 出现知识点｜`知识点、多条要点、清单、干货爆发、步骤` | `1.01s` / pk `0.18s` / `start` | `0.36` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:cream_board_pip`, `editorial:vertical_numerals`, `visualCard:bullet_list_card` |
| `sfx_20_bubble_pop_bo` | **啵**（气泡音/弹出啵） | 知识点、要点｜`知识点、要点、标签弹出、气泡、小贴士` | `0.26s` / pk `0.02s` / `start` | `0.40` | `cream-knowledge-host`, `editorial-kinetic-serif` | `editorial:shoulder_tags`, `callout:badge_pill`, `editorial:vertical_numerals` |
| `sfx_23_mouse_click` | **鼠标单击**（点击声/轻点） | 文字、要点、知识点出现｜`文字出现、要点、知识点、列表勾选、点击` | `0.22s` / pk `0.15s` / `start` | `0.42` | `cream-knowledge-host`, `editorial-kinetic-serif` | `editorial:bookmark`, `editorial:vertical_numerals`, `cream:cream_board_pip` |
| `sfx_27_dudong_prompt` | **嘟咚，提示音1**（嘟咚提示音1/嘟咚） | 文字出现｜`文字出现、弹幕、标题出现、新提示、卡片出现` | `0.49s` / pk `0.10s` / `start` | `0.38` | `cream-knowledge-host`, `editorial-kinetic-serif` | `callout:hook_banner`, `callout:badge_pill`, `editorial:shoulder_tags` |
| `sfx_29_finger_snap` | **打响指的声音**（打响指/响指声） | 提出观点、出现知识点、表示确认｜`提出观点、知识点、确认、就是这样、点破` | `0.14s` / pk `0.02s` / `start` | `0.42` | `cream-knowledge-host`, `editorial-kinetic-serif` | `editorial:contrast_morph`, `editorial:pink_quote`, `editorial:shoulder_tags` |
| `sfx_39_ui_line_slide` | **UI滑动线条按钮音效素材**（UI滑动线条按钮/滑动线条） | 文字滑入、知识点出现｜`文字滑入、知识点出现、书签滑出、侧边栏、线条展开` | `0.40s` / pk `0.25s` / `start` | `0.40` | `cream-knowledge-host`, `editorial-kinetic-serif` | `editorial:bookmark`, `editorial:opening_promise`, `editorial:backdrop_serif` |

### `emphasis_impact` — 重点强调/撞击/定音（系统音、悬疑咚、碰撞、拳击砰、匕首）

| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sfx_05_variety_system_chime` | **综艺开始 系统音**（综艺开始系统音/系统音） | 重点词｜`重点词、关键词、系统音、提醒、要点` | `0.51s` / pk `0.08s` / `start` | `0.38` | `cream-knowledge-host`, `editorial-kinetic-serif` | `callout:badge_pill`, `callout:impact_center`, `editorial:shoulder_tags` |
| `sfx_14_dagger_slash` | **匕首**（刀光/利刃划过） | 惊讶、错误知识点｜`惊讶、错误知识点、误区、一针见血、戳破` | `0.91s` / pk `0.08s` / `start` | `0.35` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:doDont:wrong`, `editorial:contrast_morph`, `callout:impact_center` |
| `sfx_17_suspense_boom_hit` | **悬疑咚声**（重音咚/强调咚） | 重点强调｜`重点强调、核心观点、震撼事实、章节大标题、重磅结论` | `1.14s` / pk `0.02s` / `start` | `0.34` | `cream-knowledge-host`, `editorial-kinetic-serif` | `editorial:chapter_intro`, `cream:chapter_blur`, `callout:impact_center` |
| `sfx_30_text_impact_thud` | **碰撞**（文字撞击/短促闷击） | 出现文字｜`文字出现、大字砸出、标题定格、强调节奏、对比词` | `0.14s` / pk `0.06s` / `start` | `0.38` | `cream-knowledge-host`, `editorial-kinetic-serif` | `editorial:chapter_intro`, `editorial:backdrop_serif`, `callout:impact_center` |
| `sfx_33_punch_hit_peng` | **砰，拳击声**（砰拳击声/拳击声） | 错误、失败、反面例子｜`错误、失败、反面例子、痛击、打脸` | `0.33s` / pk `0.12s` / `start` | `0.35` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:doDont:wrong`, `camera:punch_in`, `callout:impact_center` |

### `suspense_tension` — 悬疑/紧张/痛点铺垫（滴水、轻敲、紧张叮咚、沉重心跳、空旷咚、颤抖）

| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sfx_02_eerie_water_drop` | **诡异的滴水声**（诡异滴水声/滴水声） | 强调重点｜`强调重点、痛点、警示、诡异、滴水` | `0.94s` / pk `0.03s` / `start` | `0.38` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:pain_circle_dark`, `editorial:pain_blur_circle`, `callout:impact_center` |
| `sfx_03_suspense_soft_knock` | **综艺 悬疑 轻敲**（综艺悬疑轻敲/悬疑轻敲） | 疑问｜`疑问、悬疑、轻敲、反问、思考` | `1.08s` / pk `0.19s` / `start` | `0.36` | `cream-knowledge-host` | `callout:impact_center`, `editorial:shoulder_tags` |
| `sfx_04_tense_ding_dong` | **叮咚（紧张）**（叮咚紧张/紧张提示音） | 困难出现｜`困难出现、问题、警告、避坑、痛点` | `0.77s` / pk `0.03s` / `start` | `0.34` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:diegetic_ui:warning_tilt`, `cream:pain_circle_dark`, `editorial:pain_blur_circle` |
| `sfx_07_heavy_heartbeat` | **沉重心跳**（心跳声/紧张心跳） | 心跳、紧张｜`心跳、紧张、害怕、慌张、怯场` | `1.10s` / pk `0.34s` / `start` | `0.32` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:pain_circle_dark`, `editorial:pain_blur_circle`, `camera:punch_in` |
| `sfx_12_hollow_suspense_boom` | **综艺开头-咚（空旷）**（综艺开头咚空旷/空旷咚） | 悬疑｜`悬疑、大问题、揭晓、震撼、反常识` | `1.02s` / pk `0.02s` / `start` | `0.35` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:chapter_blur`, `editorial:chapter_intro`, `transition:dim_focus` |
| `sfx_31_shiver_tremble` | **颤抖**（发抖/害怕颤抖） | 紧张、害怕｜`紧张、害怕、发抖、怯场、心虚` | `1.59s` / pk `0.13s` / `start` | `0.32` | `cream-knowledge-host` | `camera:micro_shake`, `cream:pain_circle_dark` |

### `question_doubt` — 疑问/困惑/设问（低声滴水、疑问啊、疑惑）

| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sfx_15_low_water_drop` | **一滴水低声**（低声滴水/疑惑滴水） | 疑惑｜`疑惑、思考、发问、停顿、为什么` | `0.93s` / pk `0.02s` / `start` | `0.38` | `cream-knowledge-host`, `editorial-kinetic-serif` | `callout:quote_card`, `editorial:pink_quote` |
| `sfx_24_question_ah` | **疑问-啊？**（疑问啊/啊？） | 疑问、提问｜`疑问、提问、反问、怎么回事、啊` | `0.68s` / pk `0.10s` / `start` | `0.34` | `cream-knowledge-host` | `callout:quote_card` |
| `sfx_25_curious_doubt` | **疑惑**（困惑音/问号音效） | 疑惑｜`疑惑、不解、迷茫、问号、困惑` | `0.53s` / pk `0.27s` / `start` | `0.35` | `cream-knowledge-host` | `editorial:pain_blur_circle`, `callout:badge_pill` |

### `positive_reward` — 肯定/正确/干货/喝彩（金币、哇呜、仙尘、喝彩、正确）

| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sfx_06_coins_scatter` | **金币散落音效**（金币散落/金币音效） | 金钱｜`金钱、赚钱、变现、收益、价格` | `1.01s` / pk `0.27s` / `start` | `0.34` | `cream-knowledge-host`, `editorial-kinetic-serif` | `visualCard:center_stat_card`, `callout:impact_center` |
| `sfx_21_wow_praise` | **哇呜**（赞美/惊艳哇呜） | 表扬、肯定、鼓励、赞美｜`表扬、肯定、鼓励、赞美、厉害` | `0.87s` / pk `0.29s` / `start` | `0.34` | `cream-knowledge-host` | `callout:quote_card`, `editorial:interactive_outro` |
| `sfx_22_fairy_dust_sparkle` | **仙尘音效**（星光闪耀/魔法微光） | 分享干货｜`分享干货、方法论、升华、秘籍、秘诀` | `1.12s` / pk `0.23s` / `start` | `0.34` | `cream-knowledge-host`, `editorial-kinetic-serif` | `editorial:pink_quote`, `editorial:opening_promise`, `cream:outro_follow_cta` |
| `sfx_32_crowd_cheer_applause` | **喝彩**（鼓掌欢呼/掌声） | 鼓掌、欢呼、喝彩、欢迎｜`鼓掌、欢呼、喝彩、欢迎、成功` | `2.25s` / pk `1.58s` / `start` | `0.28` | `cream-knowledge-host` | `editorial:interactive_outro`, `cream:outro_follow_cta` |
| `sfx_37_correct_ding` | **正确**（正确提示音/对勾叮） | 正确知识点｜`正确知识点、正确做法、对的、正解、通过` | `0.94s` / pk `0.17s` / `start` | `0.38` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:doDont:right`, `editorial:contrast_morph`, `visualCard:highlight_box` |

### `negative_fail` — 错误/失落/反面案例（笛子、失落、综艺咚）

| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sfx_26_flute_fail` | **笛子声**（失败笛子/错漏滑音） | 错误、失败｜`错误、失败、踩坑、反面、不行` | `0.53s` / pk `0.29s` / `start` | `0.34` | `cream-knowledge-host` | `cream:doDont:wrong`, `cream:diegetic_ui:warning_tilt` |
| `sfx_35_disappointed_sigh` | **失落**（无奈失落/沮丧） | 无奈、失落、沮丧｜`无奈、失落、沮丧、遗憾、可惜` | `0.89s` / pk `0.02s` / `start` | `0.34` | `cream-knowledge-host` | `cream:pain_circle_dark`, `editorial:pain_blur_circle` |
| `sfx_41_variety_dong_fail` | **综艺 咚**（综艺咚/吃瘪咚） | 出错、吃瘪、出丑、碰壁｜`出错、吃瘪、出丑、碰壁、扎心` | `0.31s` / pk `0.05s` / `start` | `0.35` | `cream-knowledge-host` | `cream:doDont:wrong`, `cream:pain_circle_dark` |

### `comic_variety` — 综艺/卡通/尴尬/转折（弹簧拉伸、布谷鸟/不顾、卡通挤压、惊讶嚯、转晕）

| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sfx_08_cartoon_spring_stretch` | **卡通弹簧拉伸**（弹簧音/话锋一转） | 文字放大、话锋一转｜`文字放大、话锋一转、反转、弹跳、俏皮` | `1.27s` / pk `0.91s` / `start` | `0.34` | `cream-knowledge-host` | `callout:impact_center`, `editorial:contrast_morph` |
| `sfx_09_cuckoo_awkward` | **不顾**（布谷/布谷鸟） | 尴尬｜`尴尬、冷场、无语、社死、吐槽` | `0.53s` / pk `0.29s` / `start` | `0.34` | `cream-knowledge-host` | `cream:diegetic_ui:danmaku_rain`, `callout:quote_card` |
| `sfx_10_cartoon_squeeze` | **综艺卡通挤压**（卡通挤压/窘迫音效） | 出丑、窘迫、失误｜`出丑、窘迫、失误、翻车、搞笑` | `0.49s` / pk `0.30s` / `start` | `0.34` | `cream-knowledge-host` | `cream:diegetic_ui:danmaku_rain` |
| `sfx_34_surprise_huo` | **嚯！**（嚯/惊讶嚯） | 惊讶｜`惊讶、竟然、没想到、哇塞、反转` | `0.29s` / pk `0.08s` / `start` | `0.34` | `cream-knowledge-host` | `callout:impact_center` |
| `sfx_36_dizzy_spin` | **转晕声**（晕头转向/手足无措） | 晕头转向、手足无措、没有头绪｜`晕头转向、手足无措、没有头绪、混乱、听不懂` | `1.06s` / pk `0.11s` / `start` | `0.33` | `cream-knowledge-host` | `cream:diegetic_ui:danmaku_rain`, `cream:pain_circle_dark` |

### `camera_foley` — 镜头/拟物交互（收线放大、拍照快门）

| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sfx_38_reel_zoom_in` | **收线**（画面放大音/拉近收线） | 画面慢慢放大｜`画面慢慢放大、推镜头、聚焦、蓄力、拉近` | `1.24s` / pk `1.19s` / `start` | `0.36` | `cream-knowledge-host`, `editorial-kinetic-serif` | `camera:zoom_in`, `camera:punch_in` |
| `sfx_40_camera_shutter` | **拍照**（快门声/照相） | 拍照、照相｜`拍照、照相、截图保存、定格、记录` | `0.40s` / pk `0.09s` / `start` | `0.40` | `cream-knowledge-host`, `editorial-kinetic-serif` | `cream:diegetic_ui:camera_rec`, `visualCard:center_stat_card`, `broll:image` |

## 增量扩展方式

日后新增单条音效无需重切全库，直接运行：
```powershell
.venv\Scripts\python.exe scripts\build_sfx_library.py add --file "新音效.mp3" --name "清脆翻页" --slug "clean_page_turn" --use-case "出现卡片" --category "transition" --keywords "翻页,卡片,切换" --align-mode "start" --volume 0.40
```
