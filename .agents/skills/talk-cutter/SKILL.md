---
name: talk-cutter
description: >-
  Use this skill when the user wants to (1) dissect a new reference talking-head
  video into a reusable visual packaging template (text animations, camera/motion
  effects, transitions, portrait effects, visual layouts, and content-driven
  When & Why rules), or (2) package and edit a raw talking-head video by
  replicating a chosen packaging template using Remotion, Hyperframes,
  Qwen3-ForcedAligner, FFmpeg, and yt-dlp.
---

# TalkCutter — AI 口播风格拆解与模板化包装剪辑 Skill

本 Skill 固化了一套经过端到端验收的双阶段 AI 口播剪辑工作流，支持**持续新增参考视频包装模板**与**按指定模板一键复刻包装剪辑**。

> **必读参考文档（按需加载）**：
> - 9:16 抖音/小红书安全区与单/双行字幕规范：[references/safe-zone-spec.md](./references/safe-zone-spec.md)
> - 参考视频五大维度拆解与模板验收标准：[references/template-extraction-guide.md](./references/template-extraction-guide.md)
> - 自动 B-roll 素材理解、分镜策划与混剪规范：[references/broll-planning-guide.md](./references/broll-planning-guide.md)
> - 自动口播音效编排、选声与混音规范：[references/sfx-planning-guide.md](./references/sfx-planning-guide.md)
> - 工具链避坑与工程硬约束：[references/production-constraints.md](./references/production-constraints.md)

---

## 环境与入口速查

- **Python 工具环境**：工作区 `.venv\Scripts\python.exe`（已含 `torch(cpu)`、`qwen-asr`、`modelscope`、`opencv-python`、`pillow`、`scenedetect`）。首次执行前可用 `.venv\Scripts\python.exe scripts\check_env.py` 体检。
- **主渲染引擎**：`remotion-studio/`（Remotion 4 + React 参数化组件）。
- **轻量动效原型辅助**：`hyperframes-lab/`（需要快速验证纯 HTML/CSS/GSAP 局部动效草图时，可用 `npx hyperframes` 原型验证后再沉淀为 Remotion 组件）。
- **大视频素材接收原则**：聊天附件有 20MB 限制；超过 20MB 的原视频或参考视频，请引导用户直接提供**本机文件路径**或放入 `workspace/projects/` / `workspace/refs/`，或直接提供视频链接由 `yt-dlp` 下载。
- **已有正式模板库目录**：`templates/<template-id>/`（每次执行前先列出该目录确认当前可用模板），目前已验收正式模板：
  1. `cream-knowledge-host`（参考视频5）：奶油知性“小黑板课件流”——细宋体/粗金陵底条字幕 + 高斯模糊奶白板书（支持胶囊要点、对错对比、**四字拼音跟读卡 `phoneticWord`** 与**多词打卡存图卡 `recapGrid`**）+ 圆形/虚线人物 PIP + 拟物 UI + 黑底头像片尾卡，适合结构化笔记、普通话/口播跟读课件与避坑清单。
  2. `editorial-kinetic-serif`（参考视频3）：高定杂志“动态排版流”——95% 保留实拍手势 + 左上角常驻荧光黄笔刷书签 + 超大斜体衬线序号 + 无底条鹅黄高亮动效字幕 + 双肩 `*标签` + 右侧柔雾大数字 + 反义词字形变形 + 无黑屏互动轻收尾，适合多招数快节奏教学口播。
  3. `warm-dialogue-serif`（参考视频7）：暖调知性“情景对话流”——华文中宋粗宋体 + 香槟奶金体系 + 无底条细描边主字幕 + 右上双行常驻主题栏（`top: 7.4%`）+ 发光星芒细线打字机章节卡 + 模糊底左上奶油笔触圆形 PIP 情景对话气泡对比（普通回答红线划除下沉 ↔ 高情商回答鎏金展开）+ 胸前大宋体金句/珊瑚橙概念不等式 + 温情自然收尾，适合高情商沟通、职场话术、人际心理与认知口播。
  4. `landscape-morandi-studio`（参考视频8，**统一用于横屏及近方形 `16:9 / 3:2 / 4:3 / 5:4 / 1:1` 口播原片**）：莫兰迪高级灰“横屏竖装演播室”——自动按原片宽高比 `sourceAspectRatio` 适配中窗构图（16:9 满宽 / 4:3 高窗 / 1:1 居中圆角画框，零暴裁）+ 内置 3 套莫兰迪高级灰渐变配色（`slate_blush` 灰蓝暖杏 / `mist_blue_mint` 雾霾蓝薄荷 / `sage_cream` 青灰松绿奶油）并通过 `scripts/select_adaptive_palette.py` 根据原片画面色温与主色自动匹配 + 动态章节标题 + 视窗夹框大字/浮动气泡/`● REC` 取景框 + B-roll 左标右圆框 + 全画布内心独白圆框 + 磨砂虚线清单卡与底部圆角浮窗 + 上下双虚线对比视窗，无个人水印。
  5. `live-cinema-breakdown`（**统一用于横屏及近方形 `2.39:1 / 16:9 / 3:2 / 4:3 / 5:4 / 1:1`、非口播、现场实拍原片**）：影院宽银幕“现场实拍通用装裱与导览/拆解流”——专为活动主持、品牌发布会、峰会演讲、圆桌访谈、路演演示、户外活动、幕后纪实等非对镜口播素材打造；内置 5 套自适应现场影院色板（`sapphire_gold` 深宝石蓝金 / `obsidian_gold` 曜石黑金 / `champagne_ivory` 暖咖绒金 / `emerald_slate` 青松黛绿 / `titanium_ice` 冷钛银灰）并通过 `scripts/select_live_theme.py` 根据原片色温与亮暗场自动匹配 + 全宽高比零暴裁视窗 + 可切换顶部多视角实时导览卡（`拆解`/`现场`/`看点`/`观点` 或 `steps=[]` 纯享无卡模式）+ 5 种极克制视窗点睛动效（嘉宾/地点名片 `speaker_lower_third`、互动倒数脉冲 `countdown_pulse`、侧翼轻金句 `quote_whisper`、现场核心数据徽标 `stat_callout`、可巧遮机位水印的要点胶囊 `key_pillar_tags`）+ 严格单行粗宋体字幕（`maxLines: 1`）+ 低音量现场克制混音（`0.18~0.32`）。
  6. `matcha-motion-deck`（参考视频9，**同时原生自适应 4:3 / 16:9 横屏与 9:16 竖屏**）：森系抹茶“动态科普画报流”——浅抹茶网格纸（`#ECEDDB`）与深森绿黑板（`#133429`）双主题交替 + 墨绿圆角底条荧光嫩芽绿（`#BDE94E`）高亮字幕 + 实拍微倾便利贴/红叉/划除胶囊 + 滚动数据指标与双环圆章 + 暗纹词墙私信证言叠卡 + 刻度尺价格类比双卡 + 阶梯编号要点 + 折线成长时间线 + 翻页日历 + 思维导图 + 2×2 机会矩阵 + 发光抹茶星芒定论横幅 + 右下圆框人物画中画及随全片进度生长的小嫩芽进度标，适合 AI/科技趋势、商业洞察、复盘战报与深度干货口播。

---

## 模式 A：新增参考视频包装模板（持续扩展模板库）

每当用户上传或指定一条**新的参考视频**要求学习其包装风格时，严格执行以下 6 步：

1. **采集音视频与元数据**
   ```powershell
   .venv\Scripts\python.exe scripts\ingest_video.py --source "<本地路径或URL>" --out-dir workspace\refs\<ref-id> --copy-local
   ```
2. **镜头突变检测 + 分层抽帧与时间码网格图**
   ```powershell
   .venv\Scripts\python.exe scripts\extract_frames.py --video workspace\refs\<ref-id>\media\source.mp4 --out-dir workspace\refs\<ref-id> --interval 1.0 --scene-threshold 20.0 --min-gap 0.25 --max-frames 120
   ```
3. **本地音文对齐（ModelScope 优先）**
   ```powershell
   .venv\Scripts\python.exe scripts\align_audio.py --audio workspace\refs\<ref-id>\media\audio_16k.wav --out-dir workspace\refs\<ref-id> --language Chinese --model-source modelscope
   ```
   > 若参考视频已有逐字稿，追加 `--text-file <txt>` 跳过 ASR 直接走 `Qwen3-ForcedAligner`。
4. **画面 × 文案时间轴联合拆解**
   - 逐张阅读 `workspace/refs/<ref-id>/contact_sheets/sheet_*.jpg` 宏观把握全片节奏，并对代表性特效单帧（`frames/*.jpg`）做高清特写查看。
   - 结合 `subtitles.srt` / `alignment.json` 按 [references/template-extraction-guide.md](./references/template-extraction-guide.md) 拆解 **5 大特征**（文字动画、画面动效、转场特效、人物特效、图文排版）与每处效果的 **`When`（触发时机）和 `Why`（视听目的）**，以及**节奏留白规律**。
5. **沉淀候选模板与组件**
   - 在 `templates/<template-id>/` 下生成：
     - `template.md`（人类与 Agent 可读的风格拆解书 + When & Why 映射表）
     - `style-spec.json`（严格符合 `schemas/packaging-template.schema.json`，并套用 [references/safe-zone-spec.md](./references/safe-zone-spec.md) 的双平台安全区）
   - 若该模板包含新的标志性视觉形态，在 `remotion-studio/src/components/` 中沉淀对应的参数化 React 组件，并通过 `npm run typecheck`。
6. **测试与验收门禁（必须通过才算正式入库）**
   - 用至少一条口播素材（或测试片段）走模式 B 渲染关键帧/测试片并交由用户验收；
   - 依据用户反馈修订 `template.md` / `style-spec.json` / Remotion 组件，**确认验收通过后**即成为后续可直接指定的正式包装模板。

---

## 模式 B：指定模板复刻口播包装剪辑

每当用户提供**原始口播素材**并指定 `templates/<template-id>/` 时，严格执行以下 7 步：

1. **读取目标模板与原片诊断**
   - 先完整阅读 `templates/<template-id>/template.md` 与 `style-spec.json`。
   - **横屏/近方形口播原片**选用 `landscape-morandi-studio` 时，运行 `.venv\Scripts\python.exe scripts\select_adaptive_palette.py --video "<原片路径>"` 自动探测宽高比与莫兰迪渐变配色，写入 `plan.landscapeConfig`。
   - **横屏/近方形、非口播、现场实拍原片**（主持/演讲/发布会/访谈/活动/纪实）选用 `live-cinema-breakdown` 时，运行 `.venv\Scripts\python.exe scripts\select_live_theme.py --video "<原片路径>"` 自动探测宽高比、最契合的 5 套影院主题色板与字幕配色写入 `plan.liveCinemaConfig`；同时按 `templates/live-cinema-breakdown/template.md` 执行非口播专项规范（决策全片保留或精华串剪 → 选择拆解/现场/看点/观点/纯享视角 → **严格单行字幕 `<= 12~13` 字无换行** → 视窗克制动效与机位水印巧遮 → 现场低音量克制混音 `0.18~0.32`）。
   - 运行 `ingest_video.py` 探测原片分辨率、帧率、编码（`video_codec`）并抽取 16kHz WAV。
   - 抽取 6~16 张原片构图检查图（`extract_frames.py --interval 8.0`）并**目视测量人物面部坐标 `faceFocusY` 及手部/主体活动区（及机位角标水印位置）**，确保后续排版零遮脸。
   - **跨模板通用「人物定格出场介绍」主动询问门禁（横竖屏全适用，必检！）**：
     - 凡遇到**访谈类、对话类、问答类、主持/教学示范类、嘉宾分享类**等需要介绍主讲者或嘉宾的视频，**无论原片是竖屏 9:16 还是横屏/近方形、无论选用哪套模板**，只要用户未提前说明，Agent **必须在正式策划分镜前主动询问用户**：
       1. 是否需要添加「**人物真定格抠图白描边出场介绍动画**（`freezeIntro`：画面瞬间定格 + 发丝级抠图纯白外描边平滑左移 + 右侧阶梯头衔与资历徽章 + 动画结束后音画无缝续播）」，并给出建议的最佳静音定格时间点；
       2. 如需要，请用户提供右侧展示的人物姓名、头衔列表与核心资历文案。
     - 若用户确认添加：先围绕目标节点以 `0.10s` 步长高密度抽帧并用 `read_file` **目视精选双眸睁开不闭眼、表情自然微笑的黄金帧**，再运行 `.venv\Scripts\python.exe scripts\cutout_portrait.py --video "<CFR视频>" --frame <帧号> --outline-px 12 --out-dir "remotion-studio/public/media/<proj>-freeze"` 生成透明白描边抠图与定格底图，并在 `plan.freezeIntro` 中配置（同时将定格点之后所有字幕、步骤、动效与 SFX 时间顺延 `+durationSec`）。
2. **头尾录制空段智能精剪 + 编码归一化（默认启用，硬约束）**
   - 包装任意原片时，**默认先检测并裁剪开头与结尾的无效录制空段**（如按录制键走位、清嗓前长时间沉默、说完后伸手关镜头等），一步输出 Remotion 友好的 CFR H.264（`-fps_mode cfr -g 30`）：
     ```powershell
     .venv\Scripts\python.exe scripts\trim_bookends.py --video "<原片>" [--srt "<字幕.srt>"] --out-video "remotion-studio/public/media/<project>.mp4" [--out-srt "workspace/projects/<proj>/source/trimmed.srt"] --preview-jpg "workspace/projects/<proj>/qa/trim_check.jpg"
     ```
   - **安全规则**：仅当开头空段 `≥ 0.80s` 或结尾空段 `≥ 1.00s` 时触发裁剪，默认保留开头 `0.25s` 进场气口与结尾 `0.45s` 收声余韵；内置环境声保护（若空段含现场掌声/欢呼/入场音乐，自动跳过该侧裁剪并输出提醒）；裁剪后务必 `read_file` 过目 `trim_check.jpg` 确认未误切有效动作，后续字幕对齐与分镜均基于裁剪后的视频与同步平移后的 `trimmed.srt` 进行。
   - 若本片未触发裁剪且 `meta.json` 中 `video_codec` 非 `h264`（如 `hevc` / `prores`）或帧率非整数 CFR，仍由上述命令直接完成 CFR `h264 + yuv420p + -g 30 + faststart` 归一化。详见 [references/production-constraints.md](./references/production-constraints.md)。
3. **高精度字词级对齐**
   - 若用户提供 `字幕.srt` 或逐字稿：先提取纯净文本，再运行 `align_audio.py --text-file ... --model-source modelscope`，实现**零错别字 + 毫秒级对齐**。
   - 若无文稿：先跑 `Qwen3-ASR + Qwen3-ForcedAligner`，**务必人工或语义复核一遍专业名词同音字**后再锁死字幕文本。
4. **（可选）B-roll 素材库增量索引与语义选片**
   - 当用户同时指定了 B-roll 素材文件夹路径时，按 [references/broll-planning-guide.md](./references/broll-planning-guide.md) 执行：
     - 运行 `index_broll.py --broll-dir "<路径>"` 增量扫描并复用持久化缓存；对未打标素材浏览网格图并用 `--apply-tags` 写入语义标签。
     - 结合口播文稿与模板规则策划 `brollClips`（遵循互斥优先、混合自适应呈现、单段 `1.5~4s` / 全片 `20%~35%` / 单片防重 / 静音卡词边界 / 宁缺毋滥+缺口清单）。
5. **生成分镜导演表、渲染分镜效果图并交付用户审核（默认硬门禁，未审批不渲全片）**
   - 严格遵循模板的 `semanticRules`（When & Why）与 `rhythmProfile`（高密包装与纯净实拍留白交替），并强制执行 [references/safe-zone-spec.md](./references/safe-zone-spec.md) 的**抖音/小红书安全区与单/双行字幕规范**（小红书全面屏左右各留 `≥ 96px`）。
   - **自动配音效（默认启用，内置 41 条默认音效 + 支持增量扩充）**：除非用户明确要求关闭音效，查阅 `remotion-studio/public/sfx/sfx-catalog.md` 与 `sfx-index.json`（若不存在则置空 `sfxCues` 跳过），严格按 [references/sfx-planning-guide.md](./references/sfx-planning-guide.md) 的“标准克制档（视觉优先 + 情绪点缀、间距 ≥ 2s、**相邻音效严禁重复**、**无知识卡片纯文字禁用翻页声**、按模板气质选声、`peak`/`start` 精准卡点；`freezeIntro` 收回最后 12 帧默认配「唰」音效 `sfx_19_quick_whoosh_shua`）”编排 `plan.sfxCues`。若用户提供了新音效文件或文件夹，先用 `scripts/build_sfx_library.py add` / `import-dir` 增量入库后再选声。
   - 输出人类可读的 `workspace/projects/<proj>/storyboard.md`（含**音效编排时间表**；若含 B-roll 则一并列出选片理由、缩略图路径与缺口清单）与 `workspace/projects/<proj>/props.json`。
   - 若含 B-roll，运行 `prepare_broll.py --props ... --project-slug <proj>` 仅对最终选中的几段素材按需裁剪静音并转为 CFR H.264；若模板含片尾头像关注卡且用户未单独给头像，可自动从原片微笑正脸帧裁切 `512×512` 头像至 `remotion-studio/public/media/` 并目视核验。
6. **Preflight 分镜效果图渲染与用户审核门禁（全量渲染前必做）**
   - 先在 `remotion-studio/` 运行 `npm run typecheck` 与单次 `npx remotion bundle src/index.ts --out-dir=build`，再使用 `npx remotion still build` 渲染 **6~8 张覆盖全片所有核心视觉状态的分镜效果图**（开场、主标题/总纲、代表性板书/课件/B-roll、总结/打卡卡、片尾卡），合成带小红书左右 `96px` 绿线与底部 `25%` 黄线的 `storyboard_preview_grid.jpg` 并保留关键状态高清特写。
   - Agent 先用 `read_file` 逐张目视自检：人脸是否居中、文字是否遮脸/越过 96px 绿线、B-roll 横竖屏是否无损裁切且不挡字幕、单/双行字幕是否守住底部 25% 安全区；**凡画面包含圆形人物画中画（PIP）时，必须结合该帧实际内容与留白面积逐一评估圆框大小与水平位置（未必一定居中，亦不可在上方卡片下方留出大片空白时仍把小圆框硬塞在角落），同时严检圆框内必须包含完整头部与头顶发际线、禁止裁切头顶**。发现问题立即修复并复检。
   - **用户可视化分镜审批门禁（永久强制）**：除非用户明确指令“免审分镜直接出片”，否则必须将**文本分镜表 + 渲染好的分镜效果图（总览网格 + 关键高清特写，通过可视化 Artifact 呈现）**一并交由用户审核；**待用户确认满意后再启动第 7 步全量渲染**。
7. **全量渲染成片与全片自动视觉 QA 终检**
   ```powershell
   Set-Location remotion-studio
   npx remotion render build TalkingHeadVideo "../workspace/projects/<proj>/out/<name>.mp4" --props="../workspace/projects/<proj>/props.json" --codec=h264 --crf=18 --pixel-format=yuv420p
   Set-Location ..
   .venv\Scripts\python.exe scripts\verify_render.py --video "workspace/projects/<proj>/out/<name>.mp4" --plan "workspace/projects/<proj>/props.json" --out-dir "workspace/projects/<proj>/qa"
   ```
   - 逐张阅读生成的 `qa/qa_sheets/sheet_*.jpg` 巡检全部包装与 B-roll 触发点；若发现任何文字触碰、越界或遮挡，修复后重新渲染并复检，**全部达标后再交付成片路径、分镜表与 QA 网格图请用户验收**。
