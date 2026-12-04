# 自动 B-roll 素材理解、分镜策划与混剪硬规范

当用户在口播包装剪辑中指定了 **B-roll 素材文件夹路径** 时，严格遵循本规范完成增量索引、语义选片、节奏策划、按需转码与分镜确认。

---

## 一、混合素材库增量索引与持久缓存

1. **兼容形态**：自动递归识别视频（`.mp4/.mov/.mkv/.webm/.avi/.m4v`）与静态图片（`.jpg/.jpeg/.png/.webp`），不要求文件提前按规范命名或统一横竖屏。
2. **增量扫描与抽帧**：
   ```powershell
   .venv\Scripts\python.exe scripts\index_broll.py --broll-dir "<B-roll文件夹路径>"
   ```
   - 索引持久化缓存在 `workspace/broll_indexes/<folder_hash>/broll-index.json`（不污染用户原素材文件夹）。
   - 未变更的已打标素材秒级直接复用，**仅对新增/修改的素材抽取代表帧并生成网格图**（`sheets/broll_sheet_*.jpg`）：图片 1 帧、短视频 1~2 帧、长视频（>10s）按 `15%/45%/75%` 抽 3 帧以便后续精准挑选子片段 `trimStartSec`。
3. **多模态视觉打标与回写缓存**：
   - 使用 `read_file` 浏览所有新增网格图 `broll_sheet_*.jpg`，为每个未打标素材撰写结构化语义标签 JSON（`summary`、`scene_tags`、`mood`、`best_subclips`），并通过 `--apply-tags` 永久写回索引：
     ```powershell
     .venv\Scripts\python.exe scripts\index_broll.py --broll-dir "<B-roll文件夹路径>" --apply-tags "<tags.json>"
     ```

---

## 二、自适应呈现形态（混合模式）

| B-roll 素材形态 | 推荐 `presentation` 呈现方式 | 视觉与安全区处理 |
| :--- | :--- | :--- |
| **竖屏 9:16 视频 / 特写图** | `fullscreen`（或按需 `floating_window`） | 满屏覆盖人物，保留口播人声 + 底部 9:16 安全区主字幕（`bottom: 25%`）+ 左上常驻进度书签；底部叠轻微渐变暗角保证字幕高可读 |
| **横屏 16:9 / 4:3 视频或图片** | 优先 `top_card_with_pip`（奶油板书流）或 `floating_window`（杂志实拍流） | 无损圆角插窗不裁切主体；`top_card_with_pip` 搭配高斯模糊口播底 + 右下虚线环圆形人物 PIP（右侧留白 `≥ 17%` 避开抖音/小红书点赞栏，底边高于字幕区） |
| **静态图片** | 同上（按横竖屏决定） | **必须自动启用 Ken Burns 缓动**（默认 `kenBurns: "zoom_in"` `1.0 → 1.10` 或 `pan_left/right`），杜绝画面死板静止 |

---

## 三、与包装模板的冲突仲裁（互斥优先 + 语义分工）

- **模板优先区（严禁叠加全屏 B-roll）**：大章节过场、核心多条口诀奶白板书、`❌/✅` 对比白板、开场痛点圆框、片尾关注 CTA。
- **B-roll 黄金切入区**：
  1. 具象场景描写（如提到“上台演讲、会议室汇报、台下观众、录音/拍摄现场”）；
  2. 具体案例佐证或过程动作演示；
  3. 超过 5~6 秒的纯实拍中段需要一次视觉刷新提神时。
- **层级铁律**：9:16 安全区主字幕与左上角常驻进度书签（如 `editorial-kinetic-serif`）**永远位于 B-roll 之上**；严禁同屏堆砌“厚重板书 + 全屏 B-roll”。

---

## 四、节奏、时长、防重与视听细节（标准档）

1. **单段时长**：**`1.5s ~ 4.0s`**（严禁 `< 1.0s` 闪瞎切镜；严禁连续 `> 5.0s` 不见口播真人）。
2. **全片占比上限**：**`20% ~ 35%`**；开场前 `1.5s`（建立真人信任）与片尾真诚转化引导段默认留给口播实拍。
3. **长素材择优截取**：长视频 B-roll 根据 `broll-index.json` 的多帧预览指定最佳 `trimStartSec`，跳过无意义起手空镜头。
4. **单条视频零重复**：同一 `assetId` 在单条口播成片内**最多使用 1 次**。
5. **音频与转场**：
   - B-roll 原声**一律完全静音**（`prepare_broll.py` 强制 `-an`，Remotion 层强制 `muted`），绝不干扰口播人声；
   - 切入切出精准卡在 `Qwen3-ForcedAligner` 词/句边界，使用干脆硬切（`cut`）或 `0.15s` 极轻淡入/微缩（`fade` / `zoom_pop`）。

---

## 五、宁缺毋滥、缺口清单与分镜审批流

1. **宁缺毋滥**：若某句口播适合插画面，但素材库中无语义强相关素材，**绝不硬塞不搭界的空镜**，退回纯净实拍或模板动效，并在 `storyboard.md` 末尾输出**「建议补充的 B-roll 素材缺口清单」**（列出时间点、口播句、建议拍摄/搜集的画面描述）。
2. **默认先审批分镜再渲染**：
   - 策划完成后，先向用户展示含 B-roll 选片方案的 `storyboard.md`（写明每个 B-roll 的时间区间、素材 ID/文件名、呈现方式、截取起点、选片理由、以及对应缩略图路径）+ 缺口清单；
   - 待用户确认或提出换片/微调后，再执行 `prepare_broll.py` 按需裁剪转码与全量 Remotion 渲染；
   - 若用户在指令中明确要求**“直接出片”**，则跳过分镜等待，直接完成按需预处理 → Preflight 预检 → 全量渲染 → QA 巡检交付。
3. **按需轻量预处理（不转码全库）**：
   ```powershell
   .venv\Scripts\python.exe scripts\prepare_broll.py --props workspace\projects\<proj>\props.json --project-slug <proj>
   ```
   仅对最终选中的几段 B-roll 自动截取 `[trimStartSec, trimStartSec + dur + 0.6s]`、静音并转为 CFR 30fps H.264 `yuv420p`（最大边 ≤ 1920），自动回写 `props.json`。
