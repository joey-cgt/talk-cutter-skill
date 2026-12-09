# 自动口播音效编排、选声与混音硬规范

在 TalkCutter 口播包装剪辑流程（模式 B）中，**自动配音效默认启用**（除非用户明确说“关掉音效”或“不要音效”）。仓库内置 **41 条开箱即用的标准口播音效**（位于 `remotion-studio/public/sfx/`），同时支持用户随时增量追加自定义音效；由 Remotion `SfxTrack` 与口播主音轨无损多轨混音。若目标工程中不存在 `remotion-studio/public/sfx/sfx-index.json`，则自动跳过音效轨（`sfxCues: []`）并提醒用户建库，不阻塞正常出片。

---

## 一、音效库入口与 AI 检索方式

- **人类与 AI 速查表**：`remotion-studio/public/sfx/sfx-catalog.md`（按 9 大场景分类，一眼查阅 ID、关键词、峰值偏移、建议音量与模板适配）。
- **机器精确索引**：`remotion-studio/public/sfx/sfx-index.json`（含 `file`、`durationSec`、`peakOffsetSec`、`alignMode`、`suggestedVolume`、`visualBindings`、`templateFit`）。
- **命令行快速检索**：
  ```powershell
  .venv\Scripts\python.exe scripts\build_sfx_library.py search --query "转场" --template "editorial-kinetic-serif"
  ```
- **严禁臆造音效路径**：填入 `props.json -> plan.sfxCues` 的 `sfxId`、`src`、`peakOffsetSec` 必须直接来自 `sfx-index.json`。

---

## 二、编排风格与密度控制（标准克制档：视觉优先 + 情绪点缀）

1. **视觉事件优先（第一优先级）**：
   - 优先为**转场**（`flash_white` / `wipe_slide` / `zoom_pulse`）、**章节过场**（`chapter_intro` / `chapter_blur`）、**知识板书/卡片**（`cream_board_pip` / `visualCard`）、**重点花字/书签/双肩标签/反义词对比**、以及 **B-roll 切入点** 配声。
2. **情绪与语义点缀（第二优先级）**：
   - 在强反转、痛点共鸣、关键数据或金句定音处适度补 1 条氛围/情绪音；**避免每句都加声音导致吵杂**。
3. **硬间距与节奏留白**：
   - 相邻两条音效的 `atSec` 间隔原则上 **`≥ 2.0s`**（仅 `❌/✅` 连续对比这类成对视觉事件允许缩短至 `≥ 1.2s`）。
   - **禁止同时叠加 2 条及以上响亮音效**；保留纯净口播对话呼吸区，全片平均密度建议 **每 3~5 秒 1 条**。
   - **相邻音效严禁重复（红线）**：按时间顺序排列的相邻两条音效，**严禁使用同一个 `sfxId`**（仅 `3-2-1` 这类连续同拍倒数序列允许音量递进复用）；同类事件（如多次切入知识点、金句卡或 B-roll）必须在候选池内错开轮换，并在输出 `props.json` 时自检确认零相邻重复。
   - **翻页音效严控边界（红线）**：`sfx_18_book_page_flip`（书本翻页声）**仅限实体知识卡片、奶白板书或大画页切换时使用**；当画面没有知识卡片、只是简单文字/序号/标题/标签弹出（如 `editorial-kinetic-serif` 纯文字章节序号）时，**严禁使用翻页声**，应改用干脆的文字/镜切类音效（如 `sfx_30_text_impact_thud`、`sfx_39_ui_line_slide`、`sfx_19_quick_whoosh_shua`、`sfx_29_finger_snap`、`sfx_20_bubble_pop_bo`、`sfx_13_cute_ding`、`sfx_27_dudong_prompt`）。
   - **人物定格出场（`freezeIntro`）标准三段配音**：入场定格瞬间配 `sfx_40_camera_shutter`（快门） → `+0.18s` 文字展开配 `sfx_22_fairy_dust_sparkle`（轻星光） → 结束前最后 12 帧（`freezeAtSec + durationSec - 0.40s`）收回归位瞬间配 `sfx_19_quick_whoosh_shua`（`0.384s`「唰」转场，与收回动画 1:1 严丝合缝）。

---

## 三、按包装模板自动适配音效气质

| 模板 ID | 推荐优先分类 / 典型音效 | 禁用或慎用 |
| :--- | :--- | :--- |
| **`editorial-kinetic-serif`**（高定杂志动态排版流） | `transition`（高音闪光/唰/呼/翻页）、`ui_pop`（UI滑动/打响指/鼠标单击/啵/Ding）、`emphasis_impact`（碰撞/悬疑咚/系统音）、`camera_foley`（收线/拍照）、`sfx_22_fairy_dust_sparkle`、`sfx_37_correct_ding` | **禁用**卡通综艺搞怪类（`comic_variety`：弹簧/布谷/挤压/嚯/转晕、`question_ah`、`flute_fail`、`variety_dong_fail`），保持高级克制杂志质感 |
| **`cream-knowledge-host`**（奶油知性小黑板课件流） | 全部 9 类均按语境可用；板书弹出首选 `sfx_18_book_page_flip` / `sfx_13_cute_ding`，`❌/✅` 对比可用 `sfx_33_punch_hit_peng` 或 `sfx_41_variety_dong_fail` → `sfx_37_correct_ding`，痛点与弹幕雨可适度用 `comic_variety` / `suspense_tension` | 仍须遵守 `≥ 2.0s` 间距与音量上限，绝不喧宾夺主 |

---

## 四、卡点对齐与混音音量硬约束

1. **`alignMode` 卡点规则**：
   - `alignMode: "peak"`（如 `sfx_01_shimmer_flash_transition`、`sfx_11_flashback_whoosh`、`sfx_19_quick_whoosh_shua`、`sfx_28_deep_whoosh_hu`）：**必须同时写入 `sfx-index.json` 中的 `peakOffsetSec`**，`SfxTrack` 会自动前移起播，使能量峰值精准撞在画面转场/切镜帧 `atSec`。
   - `alignMode: "start"`（提示音、点击、翻页、重击等）：直接从 `atSec` 起播对齐视觉出现帧。
2. **不压人声音量铁律**：
   - 所有 WAV 已统一归一化至活跃 RMS `-16 dBFS` / 峰值 `-1.5 dBFS`；
   - `props.json` 中 `volume` 默认直接采用 `sfx-index.json` 的 `suggestedVolume`（范围 **`0.28 ~ 0.45`**），使音效自然落在口播人声下方约 `-8 ~ -12 dB`，听感清晰而不抢戏。
   - 若某音效（如 `sfx_32_crowd_cheer_applause`）尾音偏长会影响下句节奏，可设置 `maxDurationSec`（如 `1.4`），`SfxTrack` 会自动施加 `80ms` 平滑淡出，杜绝截断爆音。

---

## 五、分镜表输出与音效库增量维护

1. **`storyboard.md` 必列音效时间表**：
   - 在每次生成的 `workspace/projects/<proj>/storyboard.md` 中新增 **「音效编排时间表（默认启用，可随时删改或关闭）」** 表格，列明：`ID | 目标时间 atSec | 对齐模式 | 音效 ID & 名称 | 音量 | 绑定元素与设计理由`。
2. **新增用户自定义音效（增量入库，保留内置 41 条不动）**：
   - **单条音效增量入库**：
     ```powershell
     .venv\Scripts\python.exe scripts\build_sfx_library.py add --file "<新音效路径>" --name "<中文名>" --slug "<english_slug>" --use-case "<适用场景>" --category "<分类>" --keywords "词1,词2" --align-mode "start" --volume 0.38
     ```
   - **批量导入散装音效文件夹**：
     ```powershell
     .venv\Scripts\python.exe scripts\build_sfx_library.py import-dir --dir "<散装音效文件夹>" --category "ui_pop"
     ```
   两种方式均自动完成静音裁剪、响度归一化、5ms 淡入淡出、导出 44.1kHz 16-bit WAV 并同步更新 `sfx-index.json` 与 `sfx-catalog.md`（若尚无索引会自动初始化）。
