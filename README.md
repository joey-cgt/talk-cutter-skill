# TalkCutter Skill — AI 口播视觉风格拆解与模板化剪辑工作流

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Remotion 4](https://img.shields.io/badge/Renderer-Remotion%204-0B84F3.svg)](https://www.remotion.dev/)
[![Qwen3-ForcedAligner](https://img.shields.io/badge/Alignment-Qwen3--ForcedAligner-7C3AED.svg)](https://github.com/QwenLM/Qwen3-ASR)
[![Agent Skill](https://img.shields.io/badge/Agent-Skill%20Ready-10B981.svg)](./.agents/skills/talk-cutter/SKILL.md)

**TalkCutter Skill** 是一套面向 AI Coding Agent（支持 **Antigravity / Claude Code / Cursor / Codex**）的开源口播视频包装技能包与完整执行工具链。

它解决的核心痛点是：**如何把优秀参考视频的视觉包装和编排心法沉淀成可复用模板，下次只需上传一条新口播素材并指定模板，就能稳定复刻同款包装风格？**

```mermaid
flowchart LR
    A["参考视频 / URL<br/>(yt-dlp + FFmpeg)"] --> B["镜头切分 + 分层抽帧<br/>Qwen3-ASR + ForcedAligner"]
    B --> C["画面 × 文案联合拆解<br/>五大特征 + When & Why"]
    C --> D["包装参考模板库<br/>template.md + style-spec.json<br/>+ Remotion 组件"]
    E["新口播原片<br/>(+可选逐字稿/SRT)"] --> F["对齐 + 构图测距<br/>生成分镜表 & props.json"]
    D --> F
    F --> G["分镜表 + 6~8张分镜效果图审批<br/>→ Remotion 1080p 渲染<br/>→ 全片自动 QA 巡检"]
```

---

## 核心特性

- **双阶段闭环工作流（持续可扩展模板库）**
  - **模式 A（新增参考视频模板）**：传入任意参考视频（本地大文件或在线链接），自动抽帧生成时间码网格图 + `Qwen3-ForcedAligner` 字词级对齐，拆解 **文字动画、画面动效、转场特效、人物特效、图文排版** 五大维度与每处效果的 **`When & Why`** 语义触发规则，测试验收后沉淀为正式模板。
  - **模式 B（指定模板一键复刻）**：传入新口播素材并指定模板，自动完成**头尾录制空段智能精剪**（`scripts/trim_bookends.py`：SRT/VAD 双信号判定 + 现场掌声/氛围声保护 + 保留自然气口 + 同步平移字幕 + 2×2 裁切前后帧目检）与编码归一化（HEVC/VFR → CFR H.264）、字词对齐、人脸避让排版、**分镜文本 + 6~8 张核心分镜效果图用户审核门禁**、Remotion 全量渲染与全片视觉 QA 巡检。
- **开箱即用内置 6 套已验收实战模板（覆盖竖屏口播、横屏口播、动态科普画报与非口播现场实拍全场景）**
  | 模板 ID | 风格定位 | 标志性视觉特征 | 适用场景 |
  | :--- | :--- | :--- | :--- |
  | [`cream-knowledge-host`](./templates/cream-knowledge-host/template.md) | 奶油知性“小黑板课件流” | 粗金陵暖灰底条字幕、高斯模糊超大圆角奶白板书（支持胶囊要点、`❌/✅` 对比、**四字拼音跟读卡 `phoneticWord` 含多遍扫光进度**与**多词打卡存图卡 `recapGrid`**）、虚线环圆形人物 PIP、拟物音量条/REC 框、黑底头像片尾卡（自动隐藏底字幕） | 结构化干货笔记、普通话/播音跟读课件、避坑清单、坐姿知识口播 |
  | [`editorial-kinetic-serif`](./templates/editorial-kinetic-serif/template.md) | 高定杂志“动态排版流” | 95% 保留实拍手势、左上角常驻荧光黄笔刷书签、超大斜体衬线序号入场、无底条鹅黄高亮动效字幕、双肩 `*标签`、右侧柔雾大数字、反义词字形变形、无黑屏互动轻收尾 | 多招数快节奏教学（3~6 招）、手势丰富、时尚知性口播 |
  | [`warm-dialogue-serif`](./templates/warm-dialogue-serif/template.md) | 暖调知性“情景对话流” | 华文中宋粗宋体 + 香槟奶金体系、无底条细描边主字幕、右上双行常驻主题栏、发光星芒细线打字机章节卡、模糊底左上奶油笔触圆框情景对话对比（普通回答红线划除下沉 ↔ 高情商回答鎏金展开）、胸前大宋体金句与珊瑚橙概念不等式 | 高情商沟通、职场话术、人际心理、情感与深度认知口播 |
  | [`landscape-morandi-studio`](./templates/landscape-morandi-studio/template.md) | 莫兰迪高级灰“横屏竖装演播室” | 专为**横屏及近方形（`16:9 / 3:2 / 4:3 / 5:4 / 1:1`）**口播原片打造的统一竖屏装裱流；内置 3 套莫兰迪高级灰渐变配色并基于 CIELAB 自动匹配画面色温；支持动态 `Part` 标题、视窗夹框大字/`● REC` 取景框、B-roll 左标右圆框、内心独白交错圆框、磨砂虚线清单卡与上下双虚线对比视窗 | 横屏/4:3/1:1 拍摄的知识教学、演播室表达、职场干货口播 |
  | [`live-cinema-breakdown`](./templates/live-cinema-breakdown/template.md) | 影院宽银幕“横屏非口播现场实拍流” | 专为**横屏/近方形（`2.39:1 ~ 1:1`）、非口播、现场实拍**打造的影院级装裱与导览/拆解流程；内置 5 套自适应现场影院色板（深蓝金/曜石黑金/暖咖绒金/青松黛绿/冷钛银灰）自动匹配现场色温与明暗；支持多视角导览卡（`拆解`/`现场`/`看点`/`观点` 或无卡纯享模式）、嘉宾名片、倒数脉冲、侧翼金句、数据徽标、可遮水印要点胶囊与**严格单行粗宋体字幕** | 盛典主持、品牌发布会、峰会演讲、圆桌访谈、路演演示、户外活动、幕后纪实实拍 |
  | [`matcha-motion-deck`](./templates/matcha-motion-deck/template.md) | 森系抹茶“动态科普画报流”（横竖屏原生自适应） | 浅抹茶网格纸（`#ECEDDB`）与深森绿黑板（`#133429`）双主题零闪回直切 + 墨绿圆角底条荧光嫩芽绿（`#BDE94E`）高亮字幕 + 实拍胸前大浮贴/红线划除 + 滚动数据大字与双环圆章 + 暗纹词墙金句叠卡 + 刻度尺价格类比 + 阶梯编号要点 + 折线成长时间线 + 翻页日历 + 2×2 矩阵 + 拼音跟读卡 + 发光星芒定论横幅 + **按画面留白动态评估尺寸位置的全头圆框 PIP & 随全片进度生长的小嫩芽微标** | AI/科技趋势、职场商业洞察、个人复盘战报、话术合集与深度知识科普口播 |
- **自动 B-roll 素材理解、分镜策划与自适应混剪（NEW）**
  - **增量缓存索引**：支持视频 + 图片、横竖屏混杂、杂乱文件名的 B-roll 素材目录；首次自动抽代表帧+多模态打标持久化至 `broll-index.json`，后续复用秒级选片。
  - **混合自适应呈现**：竖屏 B-roll 自动全屏切镜（保留人声 + 9:16 安全区字幕 + 左上常驻书签）；横屏 16:9 与静态图片自动转为无损圆角插窗（`top_card_with_pip` / `floating_window`）+ Ken Burns 缓动。
  - **专业节奏与审批流**：与模板包装互斥仲裁（大结构锚点走模板，具象场景/案例走 B-roll）、单段 `1.5~4s`、全片 `20%~35%`、单片防重、静音卡词边界、宁缺毋滥+自动输出素材缺口清单、默认先出分镜表审批再按需预裁转码出片。
- **开箱即用内置 41 条默认音效库 + 多轨自动配音（NEW）**
  - **内置 41 条标准化口播音效**：[remotion-studio/public/sfx](./remotion-studio/public/sfx/sfx-catalog.md) 随仓附带 41 条已完成静音裁剪、活跃 RMS 归一化（`-16 dBFS` / 峰值 `-1.5 dBFS`）与 `5ms` 防爆音淡入淡出的 44.1kHz 16-bit WAV 音效，涵盖转场、UI 弹出、重点强调、悬疑痛点、疑问、正反反馈、综艺梗音、镜头快门 9 大类，克隆仓库后无需另找素材即可自动配声。
  - **支持随时增量添加个人新音效**：`scripts/build_sfx_library.py` 支持单条增量入库（`add`）、散装文件夹批量导入（`import-dir`）及合集按波形自动切分（`split`），自动归一化并同步更新 `sfx-index.json` 与 `sfx-catalog.md`。
  - **Remotion 精准卡点 + 标准克制档**：`SfxTrack` 支持 `start` / `peak`（按 `peakOffsetSec` 自动前移起播）双卡点模式与 `80ms` 防截断淡出；默认遵循 [sfx-planning-guide.md](./.agents/skills/talk-cutter/references/sfx-planning-guide.md)（视觉事件优先 + 情绪点缀、间距 `≥ 2s`、**相邻音效严禁重复**、**无知识卡片的纯文字弹出禁用翻页声**、按模板气质选声，并在 `storyboard.md` 输出音效时间表）。
- **跨模板通用「人物真定格抠图白描边出场介绍动画」（横竖屏全支持 · NEW）**
  - 遇到访谈、对话、问答、嘉宾分享等需要介绍主讲者/嘉宾的视频（无论 9:16 竖屏还是横屏），Agent 会主动询问是否添加人物定格出场动画并收集文案。
  - 通过 `scripts/cutout_portrait.py`（本地 `RMBG-1.4` 发丝级抠图 + 欧几里得距离变换抗锯齿纯白描边，自动避让底边白线，支持 `--roi-x-min`/`--roi-x-max` 多人同框单人隔离），在静音不闭眼黄金帧处冻结音画、背景柔焦暗化、人物白描边平滑左移、右侧阶梯展示姓名/头衔/高亮资历徽章，尾声最后 12 帧配「唰」转场音效丝滑归位无缝续播原声与画面。
- **内置抖音 / 小红书 9:16（1080×1920）双平台安全区、全面屏防裁切与统一金陵体字幕**
  - 详见 [safe-zone-spec.md](./.agents/skills/talk-cutter/references/safe-zone-spec.md)：针对小红书全面屏 9:16 放大裁切左右 5%～8%（55～85px）的实机特性，所有标题、拆解卡、人物定格介绍、视窗叠层与字幕左右统一保留 **≥ 96px 安全边距（核心区宽 ≤ 888px）**；普通主字幕全局内置**方正粗金陵简体**（`remotion-studio/public/fonts/FZCuJinLJW.TTF`，通过 `FontFace + delayRender` 阻塞加载防回退）与双层立体暗影，采用**底边锚定向上生长（`bottom: 25%`，距底 `480px`）**、`maxWidth ≤ 680px`（右侧留白 `≥ 200px` 避让点赞收藏栏）。
- **纯本地 CPU 即可运行**：无 NVIDIA 独显环境下也可本地运行 `Qwen3-ASR-0.6B` + `Qwen3-ForcedAligner-0.6B`（默认走 ModelScope 国内高速源并自动缓存，提供逐字稿/SRT 时约 25 秒完成 1 分钟音频精准对齐）。
- **双层视觉 QA + 分镜效果图先审后渲**：定稿分镜后强制同时交付文本分镜表与 6~8 张带小红书 96px 防裁线/底部 25% 安全线的真实分镜效果图供用户审核确认，满意后再全量渲染，渲染完毕自动抽取全片特效触发点拼装 QA 网格图目视巡检。

---

## 环境依赖

| 工具 | 最低版本建议 | 用途 |
| :--- | :--- | :--- |
| **Node.js & npm** | `>= 20.x` | 运行 Remotion 4 主渲染引擎与可选 Hyperframes 原型 |
| **Python** | `>= 3.11` | 运行视频采集、对齐、抽帧与 QA 脚本（推荐使用 [`uv`](https://docs.astral.sh/uv/)） |
| **FFmpeg / ffprobe** | 任意最新完整版（需加入 `PATH`） | 音轨抽取、HEVC/VFR 转 CFR H.264、混流封装 |
| **yt-dlp** | 最新版（需加入 `PATH`） | 可选，用于直接下载在线参考视频链接 |

---

## 快速安装

### 1. 克隆仓库
```bash
git clone https://github.com/joey-cgt/talk-cutter-skill.git
cd talk-cutter-skill
```

### 2. 安装 Python 工具链（推荐 `uv`）
```bash
# 创建虚拟环境
uv venv .venv --python 3.11

# 安装 PyTorch（无独显 CPU 用户推荐使用 CPU wheel，体积小且安装快）
# Windows:
uv pip install --python .venv/Scripts/python.exe --index-url https://download.pytorch.org/whl/cpu torch torchaudio
uv pip install --python .venv/Scripts/python.exe qwen-asr modelscope opencv-python pillow scenedetect soundfile librosa

# macOS / Linux:
# uv pip install --python .venv/bin/python torch torchaudio
# uv pip install --python .venv/bin/python qwen-asr modelscope opencv-python pillow scenedetect soundfile librosa
```

> 有 NVIDIA GPU 的用户可去掉 `--index-url .../cpu`，安装对应 CUDA 版 PyTorch 以获得更快对齐速度。

### 3. 安装 Remotion 4 渲染底座
```bash
cd remotion-studio
npm install
npx remotion versions   # 确认所有 Remotion 包版本完全对齐
cd ..
```

### 4. 一键环境体检
```bash
# Windows
.venv\Scripts\python.exe scripts/check_env.py

# macOS / Linux
.venv/bin/python scripts/check_env.py
```

---

## 如何在 AI Agent 中使用本 Skill

### 方式一：直接使用本仓库作为工作区（推荐）
直接在 **Antigravity / Claude Code / Cursor** 中打开本仓库目录。Agent 会自动发现 [.agents/skills/talk-cutter/SKILL.md](./.agents/skills/talk-cutter/SKILL.md) 并在你提出口播拆解或剪辑需求时按需激活。

### 方式二：将 Skill 复用到你的其他项目
将 `.agents/skills/talk-cutter/` 目录复制到目标项目的 `.agents/skills/`（或全局配置目录），同时保持 `scripts/`、`schemas/`、`templates/`、`remotion-studio/` 与之同工作区即可。

---

## 对话使用示例

### 示例 1：新增一条参考视频包装模板（模式 A）
> 直接把本地参考视频路径（超过 20MB 建议直传本地路径）或视频链接发给 Agent：
```text
"D:\Videos\reference_style.mp4"
新增参考视频模板
```
Agent 会自动执行：采集音视频 → 镜头切分与智能抽帧 → `Qwen3-ASR + Qwen3-ForcedAligner` 字词对齐 → 逐帧分析五大包装特征与 `When & Why` 规则 → 生成 `templates/<new-id>/template.md` + `style-spec.json` + Remotion 组件 → 用测试片渲染并由你验收后正式入库。

### 示例 2：指定模板 + B-roll 素材库自动策划并复刻包装（模式 B）
```text
原片路径："D:\Videos\my_talk.mp4"
字幕文件："D:\Videos\my_talk.srt"（可选，有逐字稿可做到零错别字）
B-roll 素材文件夹："D:\Videos\B-Roll"（可选，不传则仅做模板包装）
请套用 editorial-kinetic-serif 模板进行口播包装剪辑
```
Agent 会自动执行：HEVC/VFR 自动转 CFR H.264 → 原片人物构图人脸测距 → `Qwen3-ForcedAligner` 毫秒级对齐 → B-roll 增量索引打标与语义选片 → 输出含 B-roll 选片理由、缩略图与素材缺口清单的分镜表供你确认 → 按需轻量裁剪选中 B-roll → **Preflight 静帧预检** → 全量 1080p 渲染 → 全片自动 QA 网格图巡检 → 交付最终 MP4（如希望跳过分镜确认，可在指令中加“直接出片”）。

### 示例 3：向内置音效库新增自定义音效
仓库已内置 41 条常用口播音效（详见 [sfx-catalog.md](./remotion-studio/public/sfx/sfx-catalog.md)），模式 B 剪辑时默认自动选用。如需追加自己的音效，可直接发给 Agent：
```text
把 "D:\SFX\whoosh_soft.mp3" 加入音效库，叫「轻柔风声」，用于画面转场和 B-roll 切入
```
或直接运行命令行增量入库（支持单条 `add` 或整个文件夹 `import-dir`）：
```powershell
# 新增单条音效
.venv\Scripts\python.exe scripts/build_sfx_library.py add --file "D:\SFX\whoosh_soft.mp3" --name "轻柔风声" --slug "whoosh_soft" --use-case "转场、B-roll切入" --category "transition" --align-mode "peak" --volume 0.38

# 批量导入散装音效文件夹
.venv\Scripts\python.exe scripts/build_sfx_library.py import-dir --dir "D:\SFX\my_pack" --category "ui_pop"
```

---

## 命令行脚本一览（也可脱离 Agent 独立运行）

| 脚本 | 作用 | 示例命令 |
| :--- | :--- | :--- |
| [scripts/check_env.py](./scripts/check_env.py) | 一键检查 Python、FFmpeg、yt-dlp、Node、Remotion 状态 | `python scripts/check_env.py` |
| [scripts/ingest_video.py](./scripts/ingest_video.py) | 采集本地视频或 URL（`yt-dlp`），输出 `meta.json` 与 16kHz WAV | `python scripts/ingest_video.py --source "<path-or-url>" --out-dir workspace/refs/demo --copy-local` |
| [scripts/extract_frames.py](./scripts/extract_frames.py) | 镜头突变检测 + 分层抽帧 + 自动拼装带时间码 Contact Sheet | `python scripts/extract_frames.py --video workspace/refs/demo/media/source.mp4 --out-dir workspace/refs/demo` |
| [scripts/align_audio.py](./scripts/align_audio.py) | `Qwen3-ASR` + `Qwen3-ForcedAligner` 本地字词对齐（支持 `--text-file` 跳过 ASR） | `python scripts/align_audio.py --audio workspace/refs/demo/media/audio_16k.wav --out-dir workspace/refs/demo --model-source modelscope` |
| [scripts/plan_builder.py](./scripts/plan_builder.py) | 合并 `meta.json`、`alignment.json` 与指定模板生成初始 Remotion `props.json` | `python scripts/plan_builder.py --meta ... --alignment ... --template templates/cream-knowledge-host/style-spec.json --video-src media/input.mp4 --out props.json` |
| [scripts/index_broll.py](./scripts/index_broll.py) | 混合 B-roll 文件夹增量扫描、代表帧网格图生成与语义标签持久化缓存 | `python scripts/index_broll.py --broll-dir "<B-roll路径>"` |
| [scripts/prepare_broll.py](./scripts/prepare_broll.py) | 仅对分镜选中的 B-roll 按需裁剪、静音并转为 CFR H.264，自动回写 `props.json` | `python scripts/prepare_broll.py --props props.json --project-slug demo` |
| [scripts/build_sfx_library.py](./scripts/build_sfx_library.py) | 音效合集波形切分（`split`）、单条新增（`add`）、目录批量导入（`import-dir`）与检索（`search`） | `python scripts/build_sfx_library.py add --file "pop.mp3" --name "气泡音" --category "ui_pop"` |
| [scripts/select_adaptive_palette.py](./scripts/select_adaptive_palette.py) | 采样原片色彩与宽高比，为 `landscape-morandi-studio` 自动匹配 3 套莫兰迪渐变配色与 `sourceAspectRatio` | `python scripts/select_adaptive_palette.py --video input.mp4` |
| [scripts/select_live_theme.py](./scripts/select_live_theme.py) | 采样横屏/非口播/现场实拍原片光色与宽高比，为 `live-cinema-breakdown` 自动匹配 5 套影院色板与字幕配色 | `python scripts/select_live_theme.py --video live_footage.mp4` |
| [scripts/cutout_portrait.py](./scripts/cutout_portrait.py) | 本地 `RMBG-1.4` 发丝级人像抠图 + 抗锯齿纯白外描边生成，用于横竖屏通用人物定格出场介绍动画 | `python scripts/cutout_portrait.py --video input.mp4 --frame 103 --out-dir out` |
| [scripts/verify_render.py](./scripts/verify_render.py) | 按 `props.json` 所有包装与 B-roll 触发点自动抽取成片 QA 网格图 | `python scripts/verify_render.py --video out/final.mp4 --plan props.json --out-dir qa` |

---

## 项目目录结构

```text
talk-cutter-skill/
├── .agents/skills/talk-cutter/         # Agent Skill 规范目录
│   ├── SKILL.md                        # 主运行手册（模式 A 新增模板 / 模式 B 复刻剪辑）
│   └── references/
│       ├── safe-zone-spec.md           # 9:16 抖音/小红书安全区与单/双行字幕规范
│       ├── template-extraction-guide.md# 五大视觉维度拆解与模板验收门禁
│       ├── broll-planning-guide.md     # 自动 B-roll 索引、选片、节奏与审批规范
│       ├── sfx-planning-guide.md       # 自动音效编排、模板选声、卡点对齐与混音规范
│       └── production-constraints.md   # 编码、对齐、音轨、双层 QA 硬约束
├── scripts/                            # Python 音视频采集、对齐、抽帧与质检脚本
├── schemas/                            # packaging-template & timeline-plan JSON Schema
├── templates/                          # 可持续扩展的包装参考模板库
│   ├── _template-example/              # 模板结构示例
│   ├── cream-knowledge-host/           # 内置正式模板 1：奶油知性干货板书流
│   ├── editorial-kinetic-serif/        # 内置正式模板 2：高定杂志动态排版流
│   ├── warm-dialogue-serif/            # 内置正式模板 3：暖调知性情景对话流
│   ├── landscape-morandi-studio/       # 内置正式模板 4：莫兰迪高级灰·横屏/4:3/1:1 口播演播室
│   └── live-cinema-breakdown/          # 内置正式模板 5：影院宽银幕·横屏/非口播/现场实拍通用流
├── remotion-studio/                    # Remotion 4 主渲染工程与参数化组件库
├── hyperframes-lab/                    # 可选 Hyperframes (HTML/GSAP) 局部动效原型区
├── workspace/                          # 运行时产物目录（默认 gitignore 媒体大文件）
├── pyproject.toml
├── LICENSE
└── README.md
```

---

## 贡献新模板

欢迎通过 PR 分享你拆解并验收通过的口播包装模板！新增模板只需包含：
1. `templates/<your-template-id>/template.md`（视觉规范、五大特征与 `When & Why` 触发规则）
2. `templates/<your-template-id>/style-spec.json`（通过 `schemas/packaging-template.schema.json` 校验并遵循 9:16 安全区）
3. 若含新视觉组件，附带 `remotion-studio/src/components/` 下的参数化 React 组件并确保 `npm run typecheck` 通过。
4. **请勿提交任何包含他人肖像、原片视频或个人隐私路径的媒体文件**。

---

## License

本项目基于 [MIT License](./LICENSE) 开源。
