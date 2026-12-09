# 工程实现与视觉质检硬约束（实战避坑清单）

以下约束均来自真实素材全流程实战踩坑沉淀，在执行模式 A 与模式 B 时必须无条件遵守：

---

## 一、素材采集与视频编码红线
1. **大文件不走聊天上传**：超过 20MB 的视频直接读取本机绝对路径，或让用户放入 `workspace/projects/` / `workspace/refs/`；在线链接通过 `yt-dlp` 下载最佳 `mp4`。
2. **HEVC / VFR 必须转码再进 Remotion**：
   - 手机直出或剪映导出的 `.mp4` 常为 `hevc (H.265)` 或含残缺 VPS/SPS 帧，在 Remotion / Chromium Headless Shell 中随机寻帧极易报黑屏或帧错位。
   - **硬约束**：`ingest_video.py` 探测 `video_codec != "h264"` 或帧率非标准整数 CFR（如 `26.824fps` VFR 手机录屏），或本片启用 `freezeIntro` 跨段 `startFrom` 续播时，必须先执行（注意 FFmpeg 9+ 使用 `-fps_mode cfr`，勿用已废弃的 `-vsync cfr`；加 `-g 30 -keyint_min 30 -sc_threshold 0` 保证每 1 秒 1 个 I 帧，彻底杜绝 Remotion 跨段并发 seek 报 `No frame found at position`）：
     ```powershell
     ffmpeg -y -i "<原片>" -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -r 30 -fps_mode cfr -g 30 -keyint_min 30 -sc_threshold 0 -c:a aac -b:a 192k -ar 44100 -movflags +faststart "remotion-studio/public/media/<name>.mp4"
     ```

3. **头尾录制空段智能精剪（`scripts/trim_bookends.py`，默认启用）**：
   - **双信号防误切**：优先用用户提供的 `.srt` 或 `alignment.json` 首尾说话时间，无文稿时自动回退至 16kHz 音频自适应噪声门限 VAD；同时检测待裁区间是否存在显著环境声（峰值 `≥ -22 dBFS` 且持续 `≥ 0.40s`，如现场掌声/欢呼/入场 BGM），触发氛围保护自动保留该侧并提醒复检。
   - **触发阈值与自然气口**：仅当开头可裁空段 `≥ 0.80s` 或结尾可裁空段 `≥ 1.00s` 时裁剪，默认保留开头 `0.25s` 气口、结尾 `0.45s` 收声余韵；若需精确自定义，可传 `--force-trim-start` / `--force-trim-end`。
   - **帧级裁剪 + SRT 联动平移 + 视觉复检**：`-ss` 置于 `-i` 后精确解码裁剪并一步输出 `-fps_mode cfr -r 30 -g 30 -keyint_min 30 -sc_threshold 0`；传入 `--out-srt` 时自动将全部字幕时间减去实际 `trimStartSec`；执行后必须用 `read_file` 过目生成的 `trim_check.jpg`（2×2 裁切前后首尾帧对比图），确认已去掉录制空段且未误切有效动作。

---

## 二、Qwen3-ASR 与 Qwen3-ForcedAligner 约束
1. **国内环境默认走 ModelScope**：`align_audio.py` 默认 `--model-source modelscope`（模型缓存至本机后秒级加载），严禁在无代理环境下直连 HuggingFace Xet 导致下载卡死或 308 报错。
2. **零错别字策略**：
   - 若用户提供 `字幕.srt` 或逐字稿 `.txt`，**必须**通过 `--text-file` 跳过 ASR 直接运行 `Qwen3-ForcedAligner-0.6B`（无独显 CPU 约 20~30 秒即可完成 1 分钟音频的字级精准对齐，且文案零误差）。
   - 若无现成文稿，跑完 `Qwen3-ASR-0.6B` 后，**必须复核专业术语与同音字**（如领域专词易误识别），修正后再用于正式渲染字幕。

---

## 三、Remotion 渲染架构硬约束
1. **唯一全局主音轨（防回声与爆音）**：
   - 在多层 `<OffthreadVideo>` 同时挂载的场景（例如模糊背景层 + 圆形人物画中画层），**所有 `<OffthreadVideo>` 必须显式加 `muted`**，仅在顶层挂载**唯一一个 `<Audio src={staticFile(plan.video.src)} />`**。
2. **片尾定格延长时长的流隔离**：
   - 若为片尾头像关注卡将总时长延长超过原视频时长（例如原片 48.1s → 成片 50.2s），必须用 `<Sequence from={0} durationInFrames={mediaFrames}>` 包裹主 `<Audio>` 与 `<OffthreadVideo>`，确保原流在片尾切入点平滑截止、无尾帧报错。
3. **Remotion 4 依赖严格锁定版本**：
   - `remotion`、`@remotion/cli`、`@remotion/transitions`、`@remotion/shapes` 必须精确同版本（无 `^` / `~`），每次增减依赖后运行 `npx remotion versions` 确认零版本冲突。
4. **Hyperframes 辅助定位**：
   - Remotion 为主生产引擎；需要快速试验复杂纯 HTML/CSS/GSAP 动效草图或做 `check` 质检对比时，在 `hyperframes-lab/` 中使用 `npx hyperframes` 独立验证，不污染 Remotion 依赖树。

---

## 四、双层视觉 QA 门禁（杜绝“盲渲染”）
1. **前置构图采样**：动工排分镜前，先对原片抽样查看，实测人物面部 Y 区间与 `faceFocusY`（例如近景半身人物脸部偏上时 `faceFocusY = 18%~20%`），严禁盲套默认坐标导致圆形画中画切头或顶部卡片压脸。
2. **渲染前 Preflight 静帧预检**：全量渲染 MP4 前，先执行一次 `npx remotion bundle src/index.ts --out-dir=build` 复用静态 bundle（避免每张静帧重复拷贝 `public/` 大视频），再用 `npx remotion still build TalkingHeadVideo ...` 渲染 **3~5 张核心状态静帧**（痛点圆框、总纲、最满板书/书签+字幕、人物定格介绍、片尾卡），用 `read_file` 逐帧目视确认无遮脸、无重叠、双行字幕未掉出安全区，并重点核验**小红书全面屏左右各 `90~100px`（代码基准 `96px`）防裁红线**：顶部标题、拆解卡、人物定格介绍文字、视窗叠层与字幕全部落在 `X = 96px ~ 984px`（核心宽度 `≤ 888px`）内，再启动全量渲染。
3. **渲染后全片自动 QA 巡检**：成片渲染完毕后，必须运行 `scripts/verify_render.py` 生成全部包装触发点的 QA 网格图并用 `read_file` 逐张核验；凡发现间距触碰（如白板下缘靠近 PIP 弧形字、弹幕擦过发顶）、浅色/白色服装叠白字对比度不足（需补深炭黑描边与柔和暗雾背衬），必须微调重渲并二次核验通过后再交付。
4. **语义列举禁放“空数字”（导演排表硬规则）**：在 `editorial-kinetic-serif` 中调用 `vertical_numerals`（`VerticalNumeralColumn`）时，若口播是在列举排比短语、方法要点或维度（而非逐字念出“一、二、三、四”），每个 `numeralItems` **必须同时提供 `label`（如 `01`）与 2~4 字精炼 `text` 关键词（如 `汗水`、`收获`）**，通过逐拍鹅黄高亮强化语义承接，绝不能在非报数语境下只弹裸数字 `1 / 2 / 3 / 4`。
5. **人物真定格出场动画（`freezeIntro`）硬约束**：
   - **选帧铁律**：必须围绕目标定格区（如提问完准备开口的静音间隙）以 `0.10s` 步长高密度抽帧，并用 `read_file` **亲眼挑选眼神明亮不闭眼、嘴型自然、姿态端庄的黄金帧**，绝不盲选时间点导致闭眼或翻白眼定格。
   - **抠图与描边**：统一运行 `scripts/cutout_portrait.py`（基于 `RMBG-1.4` + 欧几里得距离变换抗锯齿纯白描边，底边自动 pad 防多余白线，模型默认缓存至工作区 `workspace/.cache/modelscope` 不占 C 盘），生成后必须 `read_file` 核验 `preview_check.jpg` 边缘无毛刺。
   - **时间轴零错位与收回音效**：启用 `freezeIntro` 后，总时长设为 `origDurationSec + freezeDurationSec`，定格点之后所有字幕、步骤、视窗动效与 SFX 时间戳统一顺延 `+freezeDurationSec`，并确保源视频使用 `-g 30` 1 秒关键帧编码；定格介绍结束前最后 12 帧（`freezeAtSec + durationSec - 0.40s`）默认配 `sfx_19_quick_whoosh_shua`（「唰」）完成丝滑收回。
6. **音效选声双红线（听感门禁）**：
   - **相邻音效严禁重复**：编排 `plan.sfxCues` 后必须按 `atSec` 排序自检，除 `3-2-1` 连续倒数节拍序列外，**任意相邻两条音效禁止使用相同 `sfxId`**，确保转场、金句与高潮点之间听感富有层次、绝不撞声。
   - **纯文字禁用翻页声**：`sfx_18_book_page_flip`（翻页声）仅用于知识卡片/奶白板书/画页切换；无实体卡片、仅简单文字/序号/标签出现时严禁使用翻页声。
